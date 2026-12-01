/**
 * 对话可调用的本地能力
 *
 * 不在界面上提供独立入口，由对话文本中的指令触发：
 *   /file list [路径]                 列出目录
 *   /file read <路径>                 读取文本文件
 *   /file write <路径> | <内容>        写入文本文件
 *   /terminal <命令>                  执行终端命令
 *
 * 也支持中文写法：/文件 列表、/文件 读取、/文件 写入、/终端、/执行。
 */

import { execCommand, getTerminalCwd, homePath, listFiles, readFile, writeFile } from '../api/local'

export interface LocalToolResult {
  handled: boolean
  text: string
}

export const LOCAL_TOOL_HELP = `本地工具调用语法：
/file list [路径]              列出目录（不填路径则为主目录）
/file read <路径>              读取文本文件
/file write <路径> | <内容>     写入文本文件
/terminal <命令>               执行终端命令
中文等价：/文件 列表、/文件 读取、/文件 写入、/终端、/执行`

function splitCommand(raw: string) {
  const match = raw.trim().match(/^\/(file|文件|terminal|终端|exec|执行)(?:\s+([\s\S]*))?$/i)
  if (!match) return null
  return { kind: match[1].toLowerCase(), rest: (match[2] || '').trim() }
}

function simpleFail(message: string): LocalToolResult {
  return { handled: true, text: `调用失败：${message}` }
}

export async function callLocalTool(input: string): Promise<LocalToolResult> {
  const parsed = splitCommand(input)
  if (!parsed) return { handled: false, text: '' }

  const { kind, rest } = parsed

  if (kind === 'file' || kind === '文件') {
    const [action = '', ...restParts] = rest.split(/\s+/)
    const normalized = action.toLowerCase()
    const target = restParts.join(' ').trim()

    if (!action || ['help', '帮助', '?'].includes(normalized)) {
      return { handled: true, text: LOCAL_TOOL_HELP }
    }

    if (['list', 'ls', '列表', '列出'].includes(normalized)) {
      const result = await listFiles(target || (await homePath()))
      if (!result.success || !result.data) return simpleFail(result.message || '无法读取目录')
      const lines = result.data.entries.map((entry) => {
        const type = entry.isDirectory ? '[目录]' : '[文件]'
        return `${type} ${entry.path}`
      })
      return {
        handled: true,
        text: `目录：${result.data.cwd}\n共 ${lines.length} 项\n${lines.join('\n') || '（空目录）'}`,
      }
    }

    if (['read', 'cat', '读取'].includes(normalized)) {
      if (!target) return simpleFail('缺少文件路径，例如：/file read /home/user/README.md')
      const result = await readFile(target)
      if (!result.success) return simpleFail(result.message || '无法读取文件')
      return { handled: true, text: `读取 ${target}：\n${result.data || '（空文件）'}` }
    }

    if (['write', 'save', '写入', '保存'].includes(normalized)) {
      const separator = rest.indexOf('|')
      if (separator < 0) return simpleFail('写入格式：/file write <路径> | <内容>')
      const filePath = rest.slice(0, separator).trim()
      const content = rest.slice(separator + 1).replace(/^\s*\n/, '')
      if (!filePath) return simpleFail('缺少文件路径')
      const result = await writeFile(filePath, content)
      if (!result.success) return simpleFail(result.message || '无法写入文件')
      return { handled: true, text: `已写入文件：${filePath}` }
    }

    return { handled: true, text: `未知的文件操作「${action}」。\n${LOCAL_TOOL_HELP}` }
  }

  if (['terminal', '终端', 'exec', '执行'].includes(kind)) {
    if (!rest || ['help', '帮助', '?'].includes(rest.toLowerCase())) {
      return { handled: true, text: `/terminal <命令>\n例如：/terminal dir\n${LOCAL_TOOL_HELP}` }
    }

    const result = await execCommand(rest, await getTerminalCwd())
    const output = [result.stdout, result.stderr].filter(Boolean).join('').trimEnd()
    return {
      handled: true,
      text: `工作目录：${result.cwd}\n命令：${rest}\n退出码：${result.code}\n${output ? `\n${output}` : '\n（无输出）'}`,
    }
  }

  return { handled: false, text: '' }
}
