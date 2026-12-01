<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { selectAttachments, type AttachmentFile } from '../api/local'
import AppTooltip from './AppTooltip.vue'

const props = withDefaults(
  defineProps<{
    placeholder?: string
    compact?: boolean
  }>(),
  {
    placeholder: '今天帮你做些什么？输入 / 调用技能',
    compact: false,
  },
)

// 设计稿原始文件类型图标（提取自 MasterGo 画布资源）
const iconMap: Record<string, string> = {
  docx: './icons/file-docx.svg',
  pdf: './icons/file-pdf.svg',
  pptx: './icons/file-pptx.svg',
  xlsx: './icons/file-xlsx.svg',
  jpg: './icons/file-jpg.svg',
  jpeg: './icons/file-jpg.svg',
  png: './icons/file-jpg.svg',
}

function fileIcon(type?: string) {
  return iconMap[(type || '').toLowerCase()] || './icons/file-docx.svg'
}

const emit = defineEmits<{
  (e: 'send', payload: { text: string; attachments: string[] }): void
  (e: 'toast', text: string): void
}>()

const text = ref('')
const editor = ref<HTMLElement | null>(null)
const composerWrap = ref<HTMLElement | null>(null)
// 只有真实上传的文件才进入附件列表（设计稿展示的是上传后的状态）
const attachments = ref<AttachmentFile[]>([])

/** 从可编辑区读取纯文字（跳过附件 chip，保留换行） */
function readText(): string {
  const el = editor.value
  if (!el) return ''
  const parts: string[] = []
  for (const node of Array.from(el.childNodes)) {
    if (node.nodeType === Node.TEXT_NODE) {
      parts.push(node.textContent || '')
    } else if (node.nodeType === Node.ELEMENT_NODE) {
      const e = node as HTMLElement
      if (e.classList.contains('attach-chip')) continue
      if (e.tagName === 'BR') parts.push('\n')
      else {
        parts.push(e.innerText || '')
        if (e.tagName === 'DIV') parts.push('\n')
      }
    }
  }
  return parts.join('').replace(/\n+$/, '')
}

/** 把附件 chip 同步到可编辑区开头（纯 DOM，避免与浏览器编辑冲突） */
function renderChips() {
  const el = editor.value
  if (!el) return
  el.querySelectorAll(':scope > .attach-chip').forEach((n) => n.remove())
  let anchor: ChildNode | null = el.firstChild
  // 继承 editor 上的 Vue scoped 属性，让动态创建的 chip 能命中 scoped 样式
  const scopeAttr = Array.from(el.attributes).find((a) => a.name.startsWith('data-v-'))
  attachments.value.forEach((file, index) => {
    const chip = document.createElement('span')
    chip.className = 'attach-chip'
    if (scopeAttr) chip.setAttribute(scopeAttr.name, scopeAttr.value)
    chip.contentEditable = 'false'
    if (isImage(file.name) && file.previewUrl) chip.classList.add('is-image')
    if (previewIndex.value === index) chip.classList.add('is-previewing')
    chip.title = isImage(file.name) && file.previewUrl ? '点击预览图片' : file.name
    const img = document.createElement('img')
    img.src = fileIcon(file.name.split('.').pop())
    img.width = 12
    img.height = 12
    img.alt = ''
    chip.appendChild(img)
    chip.appendChild(document.createTextNode(file.name))
    const btn = document.createElement('button')
    btn.title = '移除'
    btn.textContent = '×'
    btn.onclick = (e) => {
      e.stopPropagation()
      removeAttachment(index)
    }
    chip.appendChild(btn)
    chip.onclick = (e) => openPreview(index, e)
    el.insertBefore(chip, anchor)
  })
}

function onEditorInput() {
  text.value = readText()
}

/** 把光标移到可编辑区末尾（附件 chip 之后） */
function placeCaretAtEnd() {
  const el = editor.value
  if (!el) return
  el.focus()
  const range = document.createRange()
  range.selectNodeContents(el)
  range.collapse(false)
  const sel = window.getSelection()
  sel?.removeAllRanges()
  sel?.addRange(range)
}

// 图片预览弹窗（设计稿 1079:47250：点击图片附件 chip 弹出）
const previewIndex = ref<number | null>(null)
const previewLeft = ref(0)
const previewFile = ref<AttachmentFile | null>(null)

const IMAGE_EXT = /\.(jpe?g|png|gif|webp|bmp|svg)$/i
function isImage(name: string) {
  return IMAGE_EXT.test(name)
}

const quickOpen = ref(false)
// 设计稿 1020:29251 模型选择面板：第一项「快速」为选中态（绿色对勾），其余 8 个模型
const models = [
  { name: '快速', icon: './icons/model-flash.svg' },
  { name: '均衡', icon: './icons/model-balance.svg' },
  { name: 'Hy4', icon: './icons/model-hy4.svg' },
  { name: 'Hy4 flash', icon: './icons/model-hy4flash.svg' },
  { name: 'DeepSeek-V4.1-Flash', icon: './icons/model-deepseek-flash.svg' },
  { name: 'DeepSeek-V4-Pro', icon: './icons/model-deepseek-pro.svg' },
  { name: 'GLM-5.3', icon: './icons/model-glm53.svg' },
  { name: 'GLM-5.3-Flash', icon: './icons/model-glm53flash.svg' },
  { name: 'GLM-5.2', icon: './icons/model-glm52.svg' },
]
const selectedModel = ref('快速')

// 上传按钮 tooltip：用 fixed 定位跟随按钮，避开 welcome-page 的 overflow 裁切
const plusBtn = ref<HTMLElement | null>(null)
const tipVisible = ref(false)
const tipX = ref(0)
const tipY = ref(0)
function updateTipPos() {
  const el = plusBtn.value
  if (!el) return
  const r = el.getBoundingClientRect()
  // 箭头尖端对准按钮中心 X、顶部 Y；气泡定位由 AppTooltip 统一处理
  tipX.value = r.left + r.width / 2
  tipY.value = r.top
}
function showTip() {
  if (attachMenuOpen.value) return
  updateTipPos()
  tipVisible.value = true
}
function hideTip() {
  tipVisible.value = false
}

// 点击「+」弹出的上传菜单（设计稿节点 1020:29657 / 1020:29644）
const attachMenuOpen = ref(false)
const localSubOpen = ref(false)
const skillSubOpen = ref(false)
const skillQuery = ref('')
const menuPos = ref({ left: 0, top: 0 })
function updateMenuPos() {
  const el = plusBtn.value
  if (!el) return
  const r = el.getBoundingClientRect()
  const cx = r.left + r.width / 2
  const cy = r.top + r.height / 2
  // 由加号中心反推输入框左上角（设计稿：加号中心距框左边32、上边170），再套菜单相对坐标
  const boxLeft = cx - 32
  const boxTop = cy - 170
  menuPos.value = {
    left: boxLeft + 20, // 菜单 left = 输入框 left + 20
    top: boxTop - 4, // 菜单 top = 输入框 top - 4
  }
}
function toggleAttachMenu() {
  if (attachMenuOpen.value) {
    closeAttachMenu()
    return
  }
  hideTip()
  updateMenuPos()
  localSubOpen.value = false
  skillSubOpen.value = false
  attachMenuOpen.value = true
}
function closeAttachMenu() {
  attachMenuOpen.value = false
  localSubOpen.value = false
  skillSubOpen.value = false
}
function openLocalSub() {
  // 点击切换：再点一次收起；展开一个时收起另一个
  localSubOpen.value = !localSubOpen.value
  skillSubOpen.value = false
}
async function chooseLocalFile() {
  closeAttachMenu()
  await onAttachClick()
}
function openSkillSub() {
  // 点击切换：再点一次收起；展开一个时收起另一个
  skillSubOpen.value = !skillSubOpen.value
  localSubOpen.value = false
}
// 设计稿 1020:34711 技能二级面板内的技能列表
const skillItems = [
  { badge: '安', name: '安全隐患识别', desc: '上传现场照片或作业场景描述，自动…' },
  { badge: '隐', name: '隐患依据匹配', desc: '输入隐患问题描述或现场照片，自动…' },
  { badge: '应', name: '应急预案生成', desc: '输入企业类型、风险场景或现场照片…' },
  { badge: '责', name: '责任倒查推演', desc: '输入事故经过或现场信息，倒推责任…' },
]
function useSkill(item: typeof skillItems[number]) {
  closeAttachMenu()
  setPrompt(`帮我${item.name}`)
}
const router = useRouter()
function manageSkills() {
  closeAttachMenu()
  router.push('/skills')
}
function chooseConnect() {
  closeAttachMenu()
  setPrompt('连接 ')
}

function setPrompt(value: string) {
  const el = editor.value
  if (!el) return
  Array.from(el.childNodes).forEach((node) => {
    if (!(node as HTMLElement).classList?.contains('attach-chip')) el.removeChild(node)
  })
  if (value) el.appendChild(document.createTextNode(value))
  text.value = value
  nextTick(() => editor.value?.focus())
}

function focus() {
  editor.value?.focus()
}

defineExpose({ setPrompt, focus, attachments })

function submit() {
  const value = text.value.trim()
  if (!value && attachments.value.length === 0) return
  emit('send', { text: value, attachments: attachments.value.map((f) => f.name) })
  text.value = ''
  closePreview()
  attachments.value = []
  const el = editor.value
  if (el) {
    Array.from(el.childNodes).forEach((node) => {
      if (!(node as HTMLElement).classList?.contains('attach-chip')) el.removeChild(node)
    })
  }
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
    e.preventDefault()
    submit()
  }
}

function onPaste(e: ClipboardEvent) {
  // 只粘贴纯文本，避免带入外部 HTML 破坏结构
  e.preventDefault()
  const raw = e.clipboardData?.getData('text/plain') || ''
  document.execCommand('insertText', false, raw)
}

async function onAttachClick() {
  const result = await selectAttachments()
  if (!result.success) {
    if (result.message && result.message !== '已取消选择') emit('toast', result.message)
    return
  }
  const files = result.data || []
  files.forEach((file) => {
    if (!attachments.value.some((a) => a.name === file.name)) attachments.value.push(file)
  })
  if (files.length) {
    emit('toast', `已添加 ${files.length} 个本地文件`)
    // 上传后同步 chip 并聚焦，可直接紧跟着文件继续写文字
    nextTick(() => {
      renderChips()
      placeCaretAtEnd()
    })
  }
}

function removeAttachment(index: number) {
  if (previewIndex.value === index) closePreview()
  attachments.value.splice(index, 1)
  nextTick(renderChips)
}

/** 点击图片附件 chip：在其上方弹出预览窗 */
function openPreview(index: number, event: MouseEvent) {
  const file = attachments.value[index]
  if (!file || !isImage(file.name) || !file.previewUrl) return
  // 再次点击同一个已预览的图片则关闭
  if (previewIndex.value === index) {
    closePreview()
    return
  }
  const chip = (event.currentTarget as HTMLElement)?.closest('.attach-chip') as HTMLElement | null
  const wrap = composerWrap.value
  if (chip && wrap) {
    // 预览窗中心对齐被点击 chip 的中心（相对 composer-wrap 定位）
    const chipRect = chip.getBoundingClientRect()
    const wrapRect = wrap.getBoundingClientRect()
    previewLeft.value = chipRect.left + chipRect.width / 2 - wrapRect.left
  } else {
    previewLeft.value = 254 // 设计稿默认位置：弹窗中心 x≈1011，输入框 left=610 → 401；相对 composer 中心
  }
  previewIndex.value = index
  previewFile.value = file
  nextTick(renderChips)
}

function closePreview() {
  previewIndex.value = null
  previewFile.value = null
  nextTick(renderChips)
}

/** 点击预览窗以外区域关闭 */
function onBodyClick(event: MouseEvent) {
  if (previewIndex.value === null) return
  const target = event.target as HTMLElement
  if (target.closest('.image-preview') || target.closest('.attach-chip')) return
  closePreview()
}

onMounted(() => {
  document.addEventListener('click', onBodyClick)
})

onBeforeUnmount(() => {
  document.removeEventListener('click', onBodyClick)
  // 释放 blob URL，避免内存泄漏
  attachments.value.forEach((f) => {
    if (f.previewUrl?.startsWith('blob:')) URL.revokeObjectURL(f.previewUrl)
  })
})

function useModel(name: string) {
  selectedModel.value = name
  quickOpen.value = false
}

function closeMenus() {
  quickOpen.value = false
  closeAttachMenu()
}
</script>

<template>
  <div ref="composerWrap" class="composer-wrap" :class="{ 'is-compact': compact }">
    <div v-if="quickOpen || attachMenuOpen" class="menu-backdrop" @click="closeMenus" />

    <!-- 设计稿：hover「+」时上方浮现的深灰气泡提示（统一 Tooltip 组件） -->
    <AppTooltip
      :visible="tipVisible && !attachMenuOpen"
      text="可添加文件、技能、连接器"
      :x="tipX"
      :y="tipY"
      :width="184"
    />

    <!-- 设计稿：点击「+」弹出的上传菜单（1020:29657） -->
    <div
      v-if="attachMenuOpen"
      class="upload-menu"
      :style="{ left: menuPos.left + 'px', top: menuPos.top + 'px' }"
      @click.stop
    >
      <button
        class="um-row"
        :class="{ 'um-highlight': localSubOpen }"
        @click="openLocalSub"
      >
        <img :src="'./icons/menu-file.svg'" alt="" width="16" height="16" />
        <span>添加文件</span>
        <img class="um-arrow" :src="'./icons/menu-arrow.svg'" alt="" width="16" height="16" />
      </button>
      <div class="um-divider" />
      <button class="um-row" :class="{ 'um-highlight': skillSubOpen }" @click="openSkillSub">
        <img :src="'./icons/menu-skill.svg'" alt="" width="16" height="16" />
        <span>技能</span>
        <img class="um-arrow" :src="'./icons/menu-arrow.svg'" alt="" width="16" height="16" />
      </button>
      <button class="um-row" @click="chooseConnect">
        <img :src="'./icons/menu-connect.svg'" alt="" width="16" height="16" />
        <span>连接器</span>
        <img class="um-arrow" :src="'./icons/menu-arrow.svg'" alt="" width="16" height="16" />
      </button>
    </div>

    <!-- 设计稿：添加文件右侧展开的二级气泡「本地文件」（1020:29644） -->
    <div
      v-if="attachMenuOpen && localSubOpen"
      class="upload-submenu"
      :style="{ left: menuPos.left + 223 + 'px', top: menuPos.top + 12 + 'px' }"
      @click.stop
    >
      <button class="us-row" @click="chooseLocalFile">
        <img :src="'./icons/sub-localfile.svg'" alt="" width="16" height="16" />
        <span>本地文件</span>
      </button>
    </div>

    <!-- 设计稿 1020:34711：「技能」右侧展开的二级面板（搜索 + 技能列表 + 管理技能入口） -->
    <div
      v-if="attachMenuOpen && skillSubOpen"
      class="skill-panel"
      :style="{ left: menuPos.left + 223 + 'px', top: menuPos.top + 65 + 'px' }"
      @click.stop
    >
      <div class="sp-search">
        <img :src="'./icons/skill-search.svg'" alt="" width="16" height="16" />
        <input v-model="skillQuery" type="text" placeholder="搜索技能" />
      </div>
      <div class="sp-list">
        <button
          v-for="item in skillItems.filter(s => s.name.includes(skillQuery))"
          :key="item.name"
          class="sp-item"
          @click="useSkill(item)"
        >
          <span class="sp-badge">{{ item.badge }}</span>
          <span class="sp-text">
            <span class="sp-name">{{ item.name }}</span>
            <span class="sp-desc">{{ item.desc }}</span>
          </span>
        </button>
      </div>
      <div class="sp-divider" />
      <button class="sp-manage" @click="manageSkills">
        <img :src="'./icons/skill-manage.svg'" alt="" width="16" height="16" />
        <span>管理技能</span>
      </button>
    </div>

    <!-- 图片预览弹窗：点击图片附件 chip 弹出，位于输入框上方 -->
    <div
      v-if="previewFile && previewFile.previewUrl"
      class="image-preview"
      :style="{ left: previewLeft + 'px' }"
      @click.stop
    >
      <img :src="previewFile.previewUrl" :alt="previewFile.name" />
    </div>

    <div class="composer">
      <div class="composer-input">
        <!-- 可编辑区：附件 chip 与文字在同一内容流中，文字可紧跟文件并自然换行 -->
        <div
          ref="editor"
          class="editor"
          contenteditable="true"
          spellcheck="false"
          :data-placeholder="attachments.length ? '' : placeholder"
          :class="{ 'is-empty': !text }"
          @input="onEditorInput"
          @keydown="onKeydown"
          @paste="onPaste"
        />
      </div>

      <!-- 设计稿：底部工具栏 = 左侧 + / 右侧 快速 + 发送（全部为原生 SVG） -->
      <div class="composer-toolbar">
        <button
          ref="plusBtn"
          class="plus-btn"
          :class="{ 'is-open': attachMenuOpen }"
          @click="toggleAttachMenu"
          @mouseenter="showTip"
          @mouseleave="hideTip"
        >
          <!-- 默认态：纯黑无底加号；hover 态：灰圆底加号；菜单打开态：× 关闭 -->
          <img
            v-if="attachMenuOpen"
            :src="'./icons/menu-close.svg'"
            alt=""
            width="16"
            height="16"
          />
          <img
            v-else
            :src="tipVisible ? './icons/real-add-fill.svg' : './icons/real-plus.svg'"
            alt=""
            width="24"
            height="24"
          />
        </button>

        <div class="toolbar-right">
          <div class="menu-anchor model-anchor">
            <button class="quick-tag" :class="{ active: quickOpen }" title="选择模型" @click="quickOpen = !quickOpen">
              <img :src="'./icons/model-flash.svg'" alt="" width="16" height="16" />
              <span>{{ selectedModel }}</span>
              <img
                class="quick-chevron"
                :class="{ up: quickOpen }"
                :src="'./icons/real-chevron-down.svg'"
                alt=""
                width="16"
                height="16"
              />
            </button>
            <!-- 设计稿 1020:29251 模型选择面板 -->
            <div v-if="quickOpen" class="model-panel" @click.stop>
              <div class="model-list">
                <button
                  v-for="m in models"
                  :key="m.name"
                  class="model-row"
                  :class="{ selected: selectedModel === m.name }"
                  @click="useModel(m.name)"
                >
                  <img :src="m.icon" alt="" class="model-icon" />
                  <span>{{ m.name }}</span>
                  <img v-if="selectedModel === m.name" :src="'./icons/model-check.svg'" alt="" class="model-check" />
                </button>
              </div>
            </div>
          </div>
          <button
            class="send-btn"
            :class="{ ready: !!text.trim() || attachments.length > 0 }"
            :disabled="!text.trim() && attachments.length === 0"
            title="发送"
            @click="submit"
          >
            <img class="send-circle" :src="'./icons/real-send-circle.svg'" alt="" width="30" height="30" />
            <img class="send-arrow" :src="'./icons/real-send-arrow.svg'" alt="" width="16" height="16" />
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.composer-wrap {
  position: relative;
  width: 100%;
}

.menu-backdrop {
  position: fixed;
  inset: 0;
  z-index: 20;
}

/* 设计稿 1020:29657：点击「+」弹出的上传菜单 231×150，白底 #D8D8D8 边框圆角20，阴影。
   fixed 定位 + JS 跟随加号，脱离 overflow 裁切。 */
.upload-menu {
  position: fixed;
  box-sizing: border-box;
  width: 231px;
  height: 150px;
  padding: 12px 12px 0;
  background: #fff;
  border: 1px solid #d8d8d8;
  border-radius: 20px;
  box-shadow: 0 4px 18px 0 rgba(0, 0, 0, 0.1);
  overflow: hidden;
  z-index: 30;
  animation: menu-fade-in 0.14s ease;

  .um-row {
    display: flex;
    align-items: center;
    gap: 12px;
    box-sizing: border-box;
    width: 207px;
    height: 32px;
    padding: 0 15px;
    border: none;
    background: transparent;
    border-radius: 9px;
    color: rgba(0, 0, 0, 0.9);
    font-family: 'Source Han Sans', 'PingFang SC', 'Microsoft YaHei', sans-serif;
    font-size: 14px;
    line-height: 20px;
    text-align: left;
    cursor: pointer;

    img {
      flex-shrink: 0;
    }
    span {
      white-space: nowrap;
    }
    .um-arrow {
      margin-left: auto;
    }
    &.um-highlight {
      background: #f2f2f2;
    }
    &:hover {
      background: #f2f2f2;
    }
  }

  .um-divider {
    width: 207px;
    height: 0;
    margin: 12px 0;
    border-bottom: 1px solid #d8d8d8;
  }
}

/* 设计稿 1020:29644：二级气泡「本地文件」193×45，白底圆角12阴影 */
.upload-submenu {
  position: fixed;
  box-sizing: border-box;
  width: 193px;
  height: 45px;
  padding: 0 24px;
  display: flex;
  align-items: center;
  background: #fff;
  border: 1px solid #d8d8d8;
  border-radius: 12px;
  box-shadow: 0 4px 18px 0 rgba(0, 0, 0, 0.1);
  z-index: 31;
  animation: menu-fade-in 0.14s ease;

  .us-row {
    display: flex;
    align-items: center;
    gap: 12px;
    border: none;
    background: transparent;
    color: rgba(0, 0, 0, 0.9);
    font-family: 'Source Han Sans', 'PingFang SC', 'Microsoft YaHei', sans-serif;
    font-size: 14px;
    line-height: 24px;
    white-space: nowrap;
    cursor: pointer;
  }
}

/* 设计稿 1020:34711：「技能」二级面板 252×267 白底圆角12 #D8D8D8 边框 + 阴影 */
.skill-panel {
  position: fixed;
  box-sizing: border-box;
  width: 252px;
  height: 267px;
  background: #fff;
  border: 1px solid #d8d8d8;
  border-radius: 12px;
  box-shadow: 0 4px 18px 0 rgba(0, 0, 0, 0.1);
  z-index: 31;
  overflow: hidden;
  animation: menu-fade-in 0.14s ease;

  .sp-search {
    position: absolute;
    left: 9px;
    top: 9px;
    width: 234px;
    height: 32px;
    box-sizing: border-box;
    padding: 0 8px;
    display: flex;
    align-items: center;
    gap: 8px;
    background: #f7f7f7;
    border-radius: 5px;

    img { flex-shrink: 0; }
    input {
      flex: 1;
      min-width: 0;
      border: none;
      outline: none;
      background: transparent;
      font-family: 'Source Han Sans', sans-serif;
      font-size: 14px;
      color: rgba(0, 0, 0, 0.9);
      &::placeholder { color: rgba(61, 61, 61, 0.5); }
    }
  }

  .sp-list {
    position: absolute;
    left: 17px;
    top: 49px;
    width: 218px;

    .sp-item {
      display: flex;
      align-items: flex-start;
      gap: 8px;
      width: 100%;
      height: 42px;
      margin-bottom: 0;
      padding: 0;
      border: none;
      background: transparent;
      text-align: left;
      cursor: pointer;

      .sp-badge {
        width: 16px;
        height: 16px;
        flex-shrink: 0;
        margin-top: 2px;
        border-radius: 5px;
        background: #ffe3e3;
        color: #df3934;
        font-family: 'Source Han Sans', sans-serif;
        font-size: 8px;
        font-weight: 700;
        line-height: 16px;
        text-align: center;
      }
      .sp-text {
        display: flex;
        flex-direction: column;
        .sp-name {
          color: rgba(0, 0, 0, 0.9);
          font-family: 'Source Han Sans', sans-serif;
          font-size: 12px;
          line-height: 24px;
        }
        .sp-desc {
          color: rgba(0, 0, 0, 0.5);
          font-family: 'Source Han Sans', sans-serif;
          font-size: 8px;
          line-height: 16px;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
      }
      &:hover .sp-name { color: #df3934; }
    }
  }

  .sp-divider {
    position: absolute;
    left: 9px;
    top: 220px;
    width: 234px;
    height: 1px;
    background: #d8d8d8;
  }

  .sp-manage {
    position: absolute;
    left: 17px;
    top: 232px;
    display: flex;
    align-items: center;
    gap: 8px;
    height: 23px;
    padding: 0;
    border: none;
    background: transparent;
    color: rgba(0, 0, 0, 0.9);
    font-family: 'Source Han Sans', sans-serif;
    font-size: 12px;
    line-height: 23px;
    cursor: pointer;
    &:hover { color: #df3934; }
  }
}

@keyframes menu-fade-in {
  from {
    opacity: 0;
    transform: scale(0.98);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}

/* 设计稿 1079:47411：295×223 白底弹窗，#DFE5EE 边框，圆角 5px。
   位于输入框上方，弹窗中心对齐被点击的 chip 中心。 */
.image-preview {
  position: absolute;
  bottom: calc(100% - 9px);
  transform: translateX(-50%);
  z-index: 15;
  box-sizing: border-box;
  width: 295px;
  height: 223px;
  padding: 8px 12px;
  background: #fff;
  border: 1px solid #dfe5ee;
  border-radius: 5px;
  cursor: default;

  img {
    display: block;
    width: 271px;
    height: 207px;
    object-fit: cover;
    background: #f5f5f5;
  }
}

.composer {
  position: relative;
  width: 100%;
  /* 空态保持设计稿 200px；内容变多时由可编辑区撑高，容器自适应 */
  min-height: 200px;
  height: auto;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  background: #fff;
  border: 1px solid #dfe5ee;
  border-radius: 20px;
  padding: 20px 20px 16px;
  box-shadow: 0 10px 15px 4px rgba(223, 229, 238, 0.5);
  transition: border-color 0.15s;

  &:focus-within {
    border-color: #c7d2e4;
  }
}

.is-compact .composer {
  height: auto;
  min-height: 120px;
}

.composer-input {
  flex: 1;
  min-height: 0;
  display: flex;
  align-items: flex-start;

  .editor {
    flex: 1;
    min-width: 0;
    min-height: 34px;
    max-height: 200px;
    overflow-y: auto;
    outline: none;
    white-space: pre-wrap;
    word-break: break-word;
    background: transparent;
    font-size: calc(16px * var(--font-scale, 1));
    font-family: 'Source Han Sans', 'PingFang SC', sans-serif;
    line-height: 23px;
    color: #1f1f1f;

    /* 空态占位符：有附件时不显示（data-placeholder 为空），有文字时不显示 */
    &.is-empty::before {
      content: attr(data-placeholder);
      color: #9ca5b5;
      pointer-events: none;
    }

    /* 隐藏浏览器可能插入的杂项样式 */
    > div,
    > p {
      margin: 0;
    }
  }
}

.attach-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  flex-shrink: 0;
  height: 23px;
  padding: 0 8px;
  border-radius: 10px;
  background: #f2f2f2;
  color: rgba(0, 0, 0, 0.9);
  font-size: calc(13px * var(--font-scale, 1));
  white-space: nowrap;
  /* 内联元素融入文字流：垂直居中于文字行，与后写文字留一点间距 */
  vertical-align: middle;
  margin: 0 4px 2px 0;
  user-select: none;

  &.is-image {
    cursor: pointer;
    &:hover {
      background: #e9e9e9;
    }
  }

  /* 设计稿：被预览的图片 chip 背景加深为 #E6E6E6 */
  &.is-previewing {
    background: #e6e6e6;
  }

  img {
    width: 12px;
    height: 12px;
    flex-shrink: 0;
  }

  button {
    margin-left: 2px;
    color: #8a8a8e;
    font-size: calc(14px * var(--font-scale, 1));
    line-height: 1;
    &:hover {
      color: #e54545;
    }
  }
}

.composer-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-shrink: 0;
  height: 30px;
  margin-top: 6px;
}

.toolbar-right {
  display: flex;
  align-items: center;
  gap: 10px;
}

.menu-anchor {
  position: relative;
}

.plus-btn {
  position: relative;
  width: 24px;
  height: 24px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;

  /* 设计稿 1020:29687：菜单打开时 × 按钮带 24×24 #F0F0F0 圆底 */
  &.is-open {
    border-radius: 50%;
    background: #f0f0f0;
  }
}

/* 设计稿 1059:40891：快速按钮 #F5F5F5 底圆角15、16px 字 */
.quick-tag {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 30px;
  min-width: 90px;
  padding: 0 9px;
  box-sizing: border-box;
  border-radius: 15px;
  background: #f5f5f5;
  white-space: nowrap;
  color: #000000;
  font-family: 'Source Han Sans', sans-serif;
  font-size: calc(16px * var(--font-scale, 1));
  line-height: 23px;

  &:hover,
  &.active {
    background: #ececec;
  }

  /* 右侧下拉箭头：面板展开时旋转 180° 指向上方 */
  .quick-chevron {
    display: block;
    transition: transform 0.2s ease;
    &.up {
      transform: rotate(180deg);
    }
  }
}

/* 设计稿 1020:29251 模型选择面板：354×416 白底圆角20 #D8D8D8 边框 + 阴影 */
.model-anchor {
  position: relative;
}
.model-panel {
  position: absolute;
  /* 设计稿：面板底边距「快速」按钮顶边 21px，右缘与按钮右缘对齐 */
  bottom: calc(100% + 21px);
  right: 0;
  width: 354px;
  height: 416px;
  box-sizing: border-box;
  background: #ffffff;
  border: 1px solid #d8d8d8;
  border-radius: 20px;
  box-shadow: 0 4px 18px rgba(0, 0, 0, 0.1);
  z-index: 22;
  overflow: hidden;
  animation: model-fade-in 0.16s ease;

  .model-list {
    position: absolute;
    left: 23px;
    top: 20px;
    width: 307px;
    height: 324px;
    display: flex;
    flex-direction: column;
    gap: 20px;

    .model-row {
      display: flex;
      align-items: center;
      gap: 12px;
      width: 100%;
      height: 23px;
      flex-shrink: 0;
      padding: 0 12px;
      box-sizing: border-box;
      border-radius: 9px;
      text-align: left;
      font-family: 'Source Han Sans', sans-serif;
      font-size: calc(14px * var(--font-scale, 1));
      line-height: 23px;
      color: #000000;
      cursor: pointer;

      .model-icon {
        width: 16px;
        height: 16px;
        flex-shrink: 0;
      }
      .model-check {
        width: 11px;
        height: 10px;
        margin-left: auto;
        flex-shrink: 0;
      }

      /* 设计稿 1020:29314：选中项「快速」#F4F4F4 底、圆角9 */
      &.selected {
        background: #f4f4f4;
        padding: 0 12px;
        height: 32px;
        margin-top: -4px;
        margin-bottom: -4px;
      }
      &:hover:not(.selected) {
        background: #f8f8f8;
      }
    }
  }
}

@keyframes model-fade-in {
  from { opacity: 0; transform: translateY(6px); }
  to { opacity: 1; transform: translateY(0); }
}

.send-btn {
  width: 30px;
  height: 30px;
  display: block;
  position: relative;
  flex-shrink: 0;

  .send-circle,
  .send-arrow {
    position: absolute;
    display: block;
  }
  .send-circle {
    left: 0;
    top: 0;
  }
  .send-arrow {
    left: 7px;
    top: 7px;
  }

  /* 设计稿空状态：灰色圆 #CCCCCC（invert 0.8 = #CCC）；有内容后变黑 */
  &:not(.ready) .send-circle {
    filter: invert(0.8);
  }
  &:disabled {
    cursor: not-allowed;
  }
}
</style>
