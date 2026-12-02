"""生成独立的 Andol 卸载脚本，复制到发布目录。

NSIS 卸载器依赖安装时写入的注册表记录，无法生成脱离安装环境的独立 exe。
这里生成一个 PowerShell 脚本：读取注册表卸载信息，定位并调用真正的卸载程序。
"""
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VERSION_FILE = os.path.join(ROOT, 'package.json')

import json
with open(VERSION_FILE, encoding='utf-8') as f:
    version = json.load(f)['version']

UNINSTALL_PS1 = r'''# Andol 卸载助手
# 双击运行（右键 -> 使用 PowerShell 运行），或在 PowerShell 中执行：
#   powershell -ExecutionPolicy Bypass -File Uninstall-Andol.ps1

$ErrorActionPreference = 'Stop'
$appName = 'Andol'

Write-Host "======================================" -ForegroundColor Cyan
Write-Host "  Andol 卸载助手" -ForegroundColor Cyan
Write-Host "======================================" -ForegroundColor Cyan
Write-Host ""

# 查找注册表中的卸载信息（NSIS 写入的位置）
$uninstallKeys = @(
  "HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\*",
  "HKLM:\Software\Microsoft\Windows\CurrentVersion\Uninstall\*",
  "HKLM:\Software\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall\*"
)

$found = $null
foreach ($keyPath in $uninstallKeys) {
  $items = Get-ItemProperty $keyPath -ErrorAction SilentlyContinue |
    Where-Object { $_.DisplayName -like "$appName*" -or $_.DisplayName -like "Andol*" }
  if ($items) {
    if ($items -is [array]) { $found = $items[0] } else { $found = $items }
    break
  }
}

if (-not $found) {
  Write-Host "未在注册表中找到 Andol 的安装记录。" -ForegroundColor Yellow
  Write-Host "可能应用未安装，或安装记录已被清理。" -ForegroundColor Yellow
  Write-Host ""
  Read-Host "按回车退出"
  exit 0
}

Write-Host "找到安装记录:" -ForegroundColor Green
Write-Host "  名称: $($found.DisplayName)"
Write-Host "  版本: $($found.DisplayVersion)"
Write-Host "  位置: $($found.InstallLocation)"
Write-Host ""

$uninstaller = $found.UninstallString

# 解析卸载程序路径（NSIS 格式可能是 "C:\path\Uninstall Andol.exe" /S=xxx）
if ($uninstaller -match '"([^"]+)"') {
  $exePath = $Matches[1]
} else {
  $exePath = ($uninstaller -split '\s+')[0]
}

if (-not (Test-Path -LiteralPath $exePath)) {
  Write-Host "卸载程序不存在: $exePath" -ForegroundColor Red
  Write-Host "可能应用已被手动删除。" -ForegroundColor Red
  Write-Host ""
  Read-Host "按回车退出"
  exit 1
}

Write-Host "即将调用卸载程序:" -ForegroundColor Yellow
Write-Host "  $exePath"
Write-Host ""
$confirm = Read-Host "确认卸载? (Y/N)"
if ($confirm -notmatch '^[Yy]') {
  Write-Host "已取消。" -ForegroundColor Yellow
  exit 0
}

Write-Host "正在卸载..." -ForegroundColor Cyan
try {
  $proc = Start-Process -FilePath $exePath -ArgumentList '/S' -Wait -PassThru -ErrorAction Stop
  Write-Host "卸载程序已执行 (退出码: $($proc.ExitCode))" -ForegroundColor Green
} catch {
  Write-Host "调用失败: $($_.Exception.Message)" -ForegroundColor Red
  Write-Host "请尝试通过 设置 -> 应用 -> 已安装的应用 中卸载 Andol。" -ForegroundColor Yellow
}

Write-Host ""
Read-Host "按回车退出"
'''

README = f'''# Andol {version} 卸载说明

本目录提供独立的卸载程序，用于卸载已安装的 Andol。

## 使用方法（推荐）

1. 双击 `Uninstall-Andol.exe`
2. 在弹出的确认框点 "Yes"
3. 程序会自动查找 Andol 的安装记录并调用卸载程序完成卸载

注：卸载程序的提示为英文（ANSI 编译限制），但功能不受影响。

## 备用方式

如果 exe 无法运行，可用 `Uninstall-Andol.ps1`：
- 右键 -> "使用 PowerShell 运行"
- 或执行：`powershell -ExecutionPolicy Bypass -File Uninstall-Andol.ps1`

## 其他卸载方式

- Windows 设置 -> 应用 -> 已安装的应用 -> Andol -> 卸载
- 控制面板 -> 程序和功能 -> Andol -> 卸载
- 安装目录下的 `Uninstall Andol.exe`

## 说明

NSIS 卸载器依赖安装时写入的注册表记录，因此无法生成一个脱离安装环境、
可直接删除任意文件的独立 exe。本脚本通过读取系统卸载记录来调用真正的卸载程序，
是最接近"独立卸载程序"的可靠方案。

卸载后，对话记录和设置会保留在用户目录，如需彻底清理可手动删除：
`%APPDATA%\\Andol`
'''

release_dir = os.path.join(ROOT, 'release', version)
os.makedirs(release_dir, exist_ok=True)

ps1_path = os.path.join(release_dir, 'Uninstall-Andol.ps1')
with open(ps1_path, 'w', encoding='utf-8-sig') as f:
    f.write(UNINSTALL_PS1)
print(f'生成 {ps1_path}')

md_path = os.path.join(release_dir, '卸载说明.txt')
with open(md_path, 'w', encoding='utf-8-sig') as f:
    f.write(README)
print(f'生成 {md_path}')
