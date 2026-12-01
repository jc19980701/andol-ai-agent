<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useToast } from '../../composables/useToast'

const router = useRouter()
const toast = useToast()

// 设计稿 1020:42212 的 4 张技能卡片，数据逐项对应图层文字节点
interface Skill {
  icon: string
  title: string
  desc: string
  detail: string
  badgeBg: string
  badgeColor: string
}
const skills: Skill[] = [
  {
    icon: '安',
    title: '安全隐患识别',
    desc: '基于图像识别与安全隐患知识库，上传现场照片即可自动识别隐患类型并给出整改建议',
    detail: '基于图像识别与安全隐患知识库，上传现场照片或作业场景描述即可自动排查消防、用电、高处作业、特种设备等常见隐患，逐项标注位置、评定风险等级并给出整改建议。',
    badgeBg: '#ffe3e3',
    badgeColor: '#df3934',
  },
  {
    icon: '隐',
    title: '隐患依据匹配',
    desc: '内置《安全生产法》《消防法》及GB系列国家标准，智能匹配隐患对应的法规依据条款',
    detail: '内置《安全生产法》《消防法》及GB系列国家标准，智能匹配隐患对应的法规依据条款，自动定位到具体章节与条文编号，生成可直接引用的合规依据清单，帮助管理人员快速完成法规符合性核查与整改闭环。',
    badgeBg: '#ffe3e3',
    badgeColor: '#df3934',
  },
  {
    icon: '应',
    title: '应急预案生成',
    desc: '依据GB/T 29639应急预案编制导则，快速生成结构完整的专项应急预案文档',
    detail: '依据GB/T 29639应急预案编制导则，结合企业组织架构、危险源分布与历史事故案例，快速生成结构完整的专项应急预案文档，涵盖应急组织及职责、预警分级、响应程序、处置措施与后期处理等核心章节。',
    badgeBg: '#ffe0ec',
    badgeColor: '#d53a6d',
  },
  {
    icon: '责',
    title: '责任倒查推演',
    desc: '基于事故时间线还原与责任链条推演，自动分析事故责任并生成倒查分析报告',
    detail: '基于事故时间线还原与责任链条推演，自动梳理事故发生前的关键节点与相关人员操作，分析各岗位履职情况与因果关联，生成责任划分建议与倒查分析报告，为事故调查与管理改进提供依据。',
    badgeBg: '#dce4ff',
    badgeColor: '#4d61ea',
  },
]

const keyword = ref('')
const searchFocused = ref(false)
const addOpen = ref(false)

// 技能说明弹窗：点击卡片打开，居中显示，背景模糊；描述可展开/收起
const detailSkill = ref<Skill | null>(null)
const detailExpanded = ref(false)
function openDetail(skill: Skill) {
  detailSkill.value = skill
  detailExpanded.value = false
}
function closeDetail() {
  detailSkill.value = null
}

const filtered = () => {
  const q = keyword.value.trim()
  return q ? skills.filter((s) => s.title.includes(q) || s.desc.includes(q)) : skills
}

function onDocClick(e: MouseEvent) {
  const target = e.target as HTMLElement
  if (!target.closest('.add-anchor')) addOpen.value = false
}
onMounted(() => document.addEventListener('click', onDocClick))
onBeforeUnmount(() => document.removeEventListener('click', onDocClick))

// 上传技能弹窗（设计稿 1079:26704）
const uploadOpen = ref(false)
const uploadDragging = ref(false)
const uploadFileName = ref('')
const fileInput = ref<HTMLInputElement | null>(null)
function openUpload() {
  addOpen.value = false
  detailSkill.value = null
  uploadFileName.value = ''
  uploadDragging.value = false
  uploadOpen.value = true
}
function closeUpload() {
  uploadOpen.value = false
}
function pickUploadFile() {
  fileInput.value?.click()
}
function acceptUploadFile(file?: File) {
  if (!file) return
  uploadFileName.value = file.name
  toast.show(`已选择 ${file.name}`)
}
function onUploadFileChange(e: Event) {
  const input = e.target as HTMLInputElement
  acceptUploadFile(input.files?.[0])
  // 允许重复选择同一文件
  input.value = ''
}
function onUploadDrop(e: DragEvent) {
  e.preventDefault()
  uploadDragging.value = false
  acceptUploadFile(e.dataTransfer?.files?.[0])
}
function createSkill() {
  addOpen.value = false
  toast.show('创建技能')
}
function useSkill(skill: Skill) {
  router.push({ path: '/chat', query: { skill: skill.title } })
}
</script>

<template>
  <div class="skills-page">
    <!-- 标题：设计稿 left312 top28（主区起点 x=280 → 相对 32），18px/700/24px -->
    <div class="page-title">
      <img :src="'./icons/skills-title-icon.svg'" alt="" width="20" height="20" />
      <span>技能</span>
    </div>

    <!-- 右上角工具栏：搜索技能 / 已安装(4) / 添加技能 -->
    <div class="toolbar">
      <div
        class="tool-btn search-btn"
        :class="{ searching: searchFocused || keyword }"
      >
        <img :src="'./icons/skills-search-icon.svg'" alt="" width="16" height="16" />
        <input
          v-model="keyword"
          placeholder="搜索技能"
          @focus="searchFocused = true"
          @blur="searchFocused = false"
        />
      </div>
      <button class="tool-btn installed-btn">
        <img :src="'./icons/skills-installed-icon.svg'" alt="" width="16" height="16" />
        <span>已安装 (4)</span>
      </button>
      <div class="add-anchor">
        <button
          class="tool-btn add-btn"
          :class="{ open: addOpen }"
          @click.stop="addOpen = !addOpen"
        >
          <img :src="'./icons/skills-add-icon.svg'" alt="" width="16" height="16" />
          <span>添加技能</span>
          <!-- 收起/展开指示图标：默认向下，菜单展开时翻转向上；不裁切、完整显示 -->
          <img
            class="add-chevron"
            :src="'./icons/real-chevron-down.svg'"
            alt=""
            width="16"
            height="16"
          />
        </button>
        <!-- 添加技能下拉菜单：122×92 圆角20 #DFE5EE边框 阴影 -->
        <div v-if="addOpen" class="add-menu" @click.stop>
          <button @click="openUpload">上传技能</button>
          <button @click="createSkill">创建技能</button>
        </div>
      </div>
    </div>

    <!-- 技能卡片网格：379×120，横向间距 20 -->
    <div class="skill-grid">
      <div v-for="skill in filtered()" :key="skill.title" class="skill-card" @click="openDetail(skill)">
        <div class="card-badge" :style="{ background: skill.badgeBg, color: skill.badgeColor }">
          {{ skill.icon }}
        </div>
        <div class="card-text">
          <p class="card-title">{{ skill.title }}</p>
          <p class="card-desc">{{ skill.desc }}</p>
        </div>
        <!-- 使用技能按钮：阻止冒泡，避免触发卡片说明弹窗 -->
        <button class="card-add" title="使用技能" @click.stop="useSkill(skill)">
          <img :src="'./icons/skills-card-add.svg'" alt="" width="14" height="14" />
        </button>
      </div>
    </div>

    <!-- 上传技能弹窗（设计稿 1079:26704）：460×335，页面正中间，背景模糊 -->
    <div v-if="uploadOpen" class="detail-overlay" @click.self="closeUpload">
      <div class="upload-dialog">
        <!-- 标题 16px/700/23px rgba(.9) left24 top24 -->
        <p class="upload-title">导入技能</p>
        <!-- 拖拽区 412×116 #FDFDFD 虚线边框 圆角8 left24 top67；点击/拖拽选择文件 -->
        <div
          class="upload-drop"
          :class="{ dragging: uploadDragging }"
          @click="pickUploadFile"
          @dragover.prevent="uploadDragging = true"
          @dragleave="uploadDragging = false"
          @drop="onUploadDrop"
        >
          <img :src="'./icons/skills-upload-folder.svg'" alt="" width="24" height="24" />
          <span class="upload-drop-text">{{ uploadFileName || '拖拽文件夹或点击上传' }}</span>
        </div>
        <input
          ref="fileInput"
          class="upload-file-input"
          type="file"
          accept=".zip,.md"
          @change="onUploadFileChange"
        />
        <!-- 文件要求 14px/20px rgba(.9) left24 top199 -->
        <p class="upload-label">文件要求</p>
        <!-- 要求说明 14px/24px rgba(.7) left24 top227，两行 -->
        <p class="upload-rules">
          • 文件夹或者.zip需要包含SKILL.md文件<br />
          • .md 文件需包含 YAML 格式的技能名称和描述
        </p>
        <!-- 选择 ZIP 文件 14px/24px rgba(.9) left24 top287 -->
        <button class="upload-pick" @click="pickUploadFile">选择 ZIP 文件</button>
        <!-- 关闭 × left420 top28 -->
        <button class="detail-close upload-close" title="关闭" @click="closeUpload">
          <img :src="'./icons/skill-detail-close.svg'" alt="" width="16" height="16" />
        </button>
      </div>
    </div>

    <!-- 技能说明弹窗：页面正中间，背景模糊遮罩；描述文字可展开/收起 -->
    <div v-if="detailSkill" class="detail-overlay" @click.self="closeDetail">
      <div class="detail-dialog">
        <!-- 徽标 60×60 圆角10 + 汉字26px/700 -->
        <div
          class="detail-badge"
          :style="{ background: detailSkill.badgeBg, color: detailSkill.badgeColor }"
        >
          {{ detailSkill.icon }}
        </div>
        <!-- 标题 16px/700 + 安装按钮 68×30 黑底圆角10 -->
        <p class="detail-title">{{ detailSkill.title }}</p>
        <button class="detail-install" @click="toast.show('安装 ' + detailSkill!.title)">安装</button>
        <!-- 描述 + 展开收起放同一内容流，按钮紧贴描述，避免固定定位留下大块空白 -->
        <div class="detail-content">
          <!-- 描述 14px/23px 两端对齐；收起态 2 行截断，展开态全文 -->
          <p class="detail-desc" :class="{ collapsed: !detailExpanded }">{{ detailSkill.detail }}</p>
          <!-- 收起/展开：14px rgba(0,0,0,.7)，箭头翻转；展开态保留选中底色 -->
          <button class="detail-toggle" :class="{ expanded: detailExpanded }" @click="detailExpanded = !detailExpanded">
            <span>{{ detailExpanded ? '收起' : '展开' }}</span>
            <img
              class="detail-arrow"
              :class="{ up: detailExpanded }"
              :src="'./icons/skill-detail-arrow.svg'"
              alt=""
              width="16"
              height="16"
            />
          </button>
        </div>
        <!-- 右上角关闭 × -->
        <button class="detail-close" title="关闭" @click="closeDetail">
          <img :src="'./icons/skill-detail-close.svg'" alt="" width="16" height="16" />
        </button>
      </div>
    </div>
  </div>
</template>

<style lang="scss" scoped>
/* 设计稿 1020:42212：页面主区从侧边栏 x=280 之后开始，字体统一 Source Han Sans */
.skills-page {
  position: relative;
  width: 100%;
  height: 100%;
  min-width: 0;
  overflow-y: auto;
  background: #ffffff;
  font-family: 'Source Han Sans', 'PingFang SC', 'Microsoft YaHei', sans-serif;
}

/* 标题 left312 top28 → 主区相对 left32 top28；收起侧栏时右移避开左上角展开入口；
   图标20×20 + 文字18px/700/24px #000 */
.page-title {
  position: absolute;
  left: calc(32px + var(--page-title-offset, 0px));
  top: 28px;
  display: flex;
  align-items: center;
  gap: 8px;
  height: 24px;

  img {
    width: 20px;
    height: 20px;
    display: block;
  }
  span {
    color: #000000;
    font-family: 'Source Han Sans', sans-serif;
    font-size: calc(18px * var(--font-scale, 1));
    font-weight: 700;
    line-height: 24px;
  }
}

/* 工具栏：搜索技能 left1530 → 主区1250；已安装 left1651 → 1371；添加 left1780 → 1500，均 top24 */
.toolbar {
  position: absolute;
  top: 24px;
  right: 32px;
  display: flex;
  align-items: center;
  gap: 13px;
  z-index: 2;

  .tool-btn {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    height: 32px;
    box-sizing: border-box;
    border-radius: 5px;
    font-family: 'Source Han Sans', sans-serif;
    font-size: calc(14px * var(--font-scale, 1));
    line-height: 20px;
    white-space: nowrap;
    cursor: pointer;

    img {
      width: 16px;
      height: 16px;
      display: block;
      flex-shrink: 0;
    }
  }

  .search-btn {
    width: 108px;
    max-width: 108px;
    flex-shrink: 1;
    padding: 0 10px;
    border: 1px solid #d8d8d8;
    background: #ffffff;
    color: rgba(0, 0, 0, 0.5);
    /* 搜索时（聚焦或有内容）展开成更长的输入框，平滑过渡 */
    transition: width 0.2s ease, max-width 0.2s ease, border-color 0.2s ease;
    &.searching {
      width: 220px;
      max-width: 220px;
      border-color: rgba(0, 0, 0, 0.5);
    }

    input {
      width: 100%;
      min-width: 0;
      border: none;
      outline: none;
      background: transparent;
      color: rgba(0, 0, 0, 0.9);
      font-family: 'Source Han Sans', sans-serif;
      font-size: calc(14px * var(--font-scale, 1));
      line-height: 20px;
      &::placeholder {
        color: rgba(0, 0, 0, 0.5);
      }
    }
  }

  .installed-btn {
    width: 115px;
    padding: 0 14px;
    border: 1px solid #d8d8d8;
    background: #ffffff;
    color: rgba(0, 0, 0, 0.9);
    &:hover {
      background: #f7f7f7;
    }
  }

  .add-anchor {
    position: relative;
    .add-btn {
      /* 宽度自适应，容纳「+ 添加技能 ⌄」三项，箭头不被裁切 */
      min-width: 108px;
      padding: 0 12px;
      border: none;
      background: rgba(0, 0, 0, 0.9);
      color: #ffffff;
      &:hover {
        background: #000000;
      }

      .add-chevron {
        /* 原始 SVG 是灰色 #767676，在黑底上用 invert 转白 */
        filter: invert(1);
        opacity: 0.9;
        transition: transform 0.2s ease;
      }
      &.open .add-chevron {
        transform: rotate(180deg);
      }
    }
  }
}

/* 添加技能下拉菜单：left1766 top60（相对添加按钮右缘对齐、下方4px），122×92 圆角20 */
.add-menu {
  position: absolute;
  top: calc(100% + 4px);
  right: 0;
  width: 122px;
  height: 92px;
  box-sizing: border-box;
  border: 1px solid #dfe5ee;
  border-radius: 20px;
  background: #ffffff;
  box-shadow: 0 4px 18px rgba(0, 0, 0, 0.1);
  z-index: 5;

  button {
    position: absolute;
    left: 14px;
    width: calc(100% - 28px);
    text-align: left;
    border: none;
    background: transparent;
    color: rgba(0, 0, 0, 0.9);
    font-family: 'Source Han Sans', sans-serif;
    font-size: calc(14px * var(--font-scale, 1));
    line-height: 20px;
    cursor: pointer;
    &:hover {
      color: #000000;
    }
    &:first-child {
      top: 16px;
    }
    &:last-child {
      top: 52px;
    }
  }
}

/* 卡片网格：响应式。1920 宽时主区 1640-左右各32=1576，4 列 (1576-3×20)/4=379 精确等于设计稿；
   窄屏自动减少列数并换行，不再溢出裁切。 */
.skill-grid {
  position: absolute;
  left: 32px;
  right: 32px;
  top: 88px;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(340px, 100%), 1fr));
  gap: 20px;
}

/* 卡片：白底 #DFE5EE 0.5px边框 圆角20 阴影 0 5px 15px rgba(0,0,0,.05)；宽度由网格列决定 */
.skill-card {
  position: relative;
  /* 填满网格列：1920 宽时列宽恰为设计稿 379px，窄屏自动收窄。
     不再写死 379px，避免列被拉伸后卡片靠左、右侧留白造成间距虚大。 */
  width: 100%;
  height: 120px;
  box-sizing: border-box;
  border: 0.5px solid #dfe5ee;
  border-radius: 20px;
  background: #ffffff;
  box-shadow: 0 5px 15px rgba(0, 0, 0, 0.05);
  cursor: pointer;
  /* 卡片整体可点击：hover 只加阴影（底色/边框保持设计稿原样），按下阴影略收 */
  transition: box-shadow 0.16s ease, transform 0.12s ease;
  &:hover {
    box-shadow: 0 8px 22px rgba(0, 0, 0, 0.12);
  }
  &:active {
    box-shadow: 0 3px 10px rgba(0, 0, 0, 0.06);
    transform: translateY(1px);
  }

  /* 徽标：48×48 圆角10，left30 top36；汉字26px/700/23px */
  .card-badge {
    position: absolute;
    left: 30px;
    top: 36px;
    width: 48px;
    height: 48px;
    border-radius: 10px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-family: 'Source Han Sans', sans-serif;
    font-size: calc(26px * var(--font-scale, 1));
    font-weight: 700;
    line-height: 23px;
  }

  /* 文字区：left94（406-312） top33（121-88）；标题16px/500、描述14px rgba.5 */
  .card-text {
    position: absolute;
    left: 94px;
    right: 62px; /* 给右上加号按钮留位；随卡片宽度自适应 */
    top: 33px;

    .card-title {
      color: rgba(0, 0, 0, 0.9);
      font-family: 'Source Han Sans', sans-serif;
      font-size: calc(16px * var(--font-scale, 1));
      font-weight: 500;
      line-height: 23px;
      margin: 0;
    }
    .card-desc {
      margin: 8px 0 0;
      color: rgba(0, 0, 0, 0.5);
      font-family: 'Source Han Sans', sans-serif;
      font-size: calc(14px * var(--font-scale, 1));
      line-height: 23px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
  }

  /* 右上加号：left329（641-312） top33（121-88），20×20 #F2F2F2 圆角5 */
  .card-add {
    position: absolute;
    right: 30px;
    top: 33px;
    width: 20px;
    height: 20px;
    border: none;
    border-radius: 5px;
    background: #f2f2f2;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    &:hover {
      background: #e6e6e6;
    }
    img {
      width: 14px;
      height: 14px;
      display: block;
    }
  }
}

/* 技能说明弹窗：fixed 覆盖全屏，页面正中间，背景模糊。
   fixed 脱离 skills-page 的 overflow 裁切，保证居中始终基于视口。 */
.detail-overlay {
  position: fixed;
  inset: 0;
  z-index: 100;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.28);
  backdrop-filter: blur(6px);
  -webkit-backdrop-filter: blur(6px);
  animation: detail-fade 0.18s ease;
}

/* 上传技能弹窗 460×335 白底 圆角20 overflow hidden，内容按设计稿 1079:26704 绝对坐标 */
.upload-dialog {
  position: relative;
  width: 460px;
  height: 335px;
  box-sizing: border-box;
  border-radius: 20px;
  background: #ffffff;
  overflow: hidden;
  box-shadow: 0 12px 40px rgba(0, 0, 0, 0.16);
  font-family: 'Source Han Sans', 'PingFang SC', 'Microsoft YaHei', sans-serif;
  animation: detail-pop 0.2s ease;

  .upload-title {
    position: absolute;
    left: 24px;
    top: 24px;
    margin: 0;
    color: rgba(0, 0, 0, 0.9);
    font-size: calc(16px * var(--font-scale, 1));
    font-weight: 700;
    line-height: 23px;
  }

  /* 拖拽区 412×116 #FDFDFD 1px 虚线 rgba(0,0,0,.1) 圆角8 left24 top67 */
  .upload-drop {
    position: absolute;
    left: 24px;
    top: 67px;
    width: 412px;
    height: 116px;
    box-sizing: border-box;
    border: 1px dashed rgba(0, 0, 0, 0.1);
    border-radius: 8px;
    background: #fdfdfd;
    display: flex;
    flex-direction: column;
    align-items: center;
    cursor: pointer;
    transition: border-color 0.16s ease, background 0.16s ease;
    &:hover,
    &.dragging {
      border-color: rgba(0, 0, 0, 0.28);
      background: #f8f8f8;
    }
    img {
      width: 24px;
      height: 24px;
      display: block;
      margin-top: 30px;
    }
    .upload-drop-text {
      margin-top: 12px;
      color: rgba(0, 0, 0, 0.9);
      font-size: calc(14px * var(--font-scale, 1));
      line-height: 20px;
    }
  }

  .upload-file-input {
    display: none;
  }

  .upload-label {
    position: absolute;
    left: 24px;
    top: 199px;
    margin: 0;
    color: rgba(0, 0, 0, 0.9);
    font-size: calc(14px * var(--font-scale, 1));
    line-height: 20px;
  }

  .upload-rules {
    position: absolute;
    left: 24px;
    top: 227px;
    margin: 0;
    color: rgba(0, 0, 0, 0.7);
    font-family: 'Source Han Sans', sans-serif;
    font-size: calc(14px * var(--font-scale, 1));
    line-height: 24px;
  }

  .upload-pick {
    position: absolute;
    left: 24px;
    top: 287px;
    padding: 0;
    border: none;
    background: transparent;
    color: rgba(0, 0, 0, 0.9);
    font-family: 'Source Han Sans', sans-serif;
    font-size: calc(14px * var(--font-scale, 1));
    line-height: 24px;
    /* 设计稿：文字带下划线 */
    text-decoration: underline;
    text-underline-offset: 2px;
    cursor: pointer;
    &:hover {
      color: rgba(0, 0, 0, 0.6);
    }
  }

  .upload-close {
    /* 关闭按钮样式在 .detail-dialog 作用域内定义，这里需重新声明定位 */
    position: absolute;
    left: 420px;
    top: 28px;
    width: 16px;
    height: 16px;
    padding: 0;
    border: none;
    background: transparent;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    opacity: 0.7;
    cursor: pointer;
    &:hover {
      opacity: 1;
    }
    img {
      width: 16px;
      height: 16px;
      display: block;
    }
  }
}

/* 弹窗 483×240 白底 圆角20 overflow hidden，内容按设计稿绝对坐标 */
.detail-dialog {
  position: relative;
  width: 483px;
  height: 240px;
  box-sizing: border-box;
  border-radius: 20px;
  background: #ffffff;
  overflow: hidden;
  box-shadow: 0 12px 40px rgba(0, 0, 0, 0.16);
  font-family: 'Source Han Sans', 'PingFang SC', 'Microsoft YaHei', sans-serif;
  animation: detail-pop 0.2s ease;

  /* 徽标 60×60 圆角10 left24 top24；汉字26px/700/23px */
  .detail-badge {
    position: absolute;
    left: 24px;
    top: 24px;
    width: 60px;
    height: 60px;
    border-radius: 10px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-family: 'Source Han Sans', sans-serif;
    font-size: calc(26px * var(--font-scale, 1));
    font-weight: 700;
    line-height: 23px;
  }

  /* 标题 16px/700/23px rgba(0,0,0,.9) left98 top24 */
  .detail-title {
    position: absolute;
    left: 98px;
    top: 24px;
    margin: 0;
    color: rgba(0, 0, 0, 0.9);
    font-family: 'Source Han Sans', sans-serif;
    font-size: calc(16px * var(--font-scale, 1));
    font-weight: 700;
    line-height: 23px;
  }

  /* 安装按钮 68×30 黑底圆角10 left98 top54；文字14px/20px 白 */
  .detail-install {
    position: absolute;
    left: 98px;
    top: 54px;
    width: 68px;
    height: 30px;
    padding: 0;
    border: none;
    border-radius: 10px;
    background: #000000;
    color: #ffffff;
    font-family: 'Source Han Sans', sans-serif;
    font-size: calc(14px * var(--font-scale, 1));
    line-height: 20px;
    cursor: pointer;
    &:hover {
      background: #222222;
    }
  }

  /* 描述 + 展开收起顺序排列：整体 left24 top104，宽度到弹窗右缘内缩24。
     按钮紧跟描述下方，间距 6px，不再用固定 top177 留下大块空白。 */
  .detail-content {
    position: absolute;
    left: 24px;
    right: 24px;
    top: 104px;

    /* 描述 14px/23px rgba(0,0,0,.9) 两端对齐 */
    .detail-desc {
      margin: 0;
      color: rgba(0, 0, 0, 0.9);
      font-family: 'Source Han Sans', sans-serif;
      font-size: calc(14px * var(--font-scale, 1));
      line-height: 23px;
      text-align: justify;
      transition: max-height 0.2s ease;

      /* 收起态：最多 2 行（46px）+ 省略号 */
      &.collapsed {
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
      }
    }

    /* 收起/展开 14px rgba(0,0,0,.7)，箭头默认朝下、展开朝上 */
    .detail-toggle {
      display: inline-flex;
      align-items: center;
      gap: 2px;
      margin: 6px 0 0 -8px;
      padding: 4px 8px;
      border: none;
      border-radius: 6px;
      background: transparent;
      color: rgba(0, 0, 0, 0.7);
      font-family: 'Source Han Sans', sans-serif;
      font-size: calc(14px * var(--font-scale, 1));
      line-height: 23px;
      cursor: pointer;
      user-select: none;
      /* 任何状态都不加底色：hover / 按下 / 展开收起切换均保持透明 */
      color: rgba(0, 0, 0, 0.7);

      .detail-arrow {
        width: 16px;
        height: 16px;
        display: block;
        transition: transform 0.2s ease;
        /* 设计稿箭头 SVG 本身朝上：展开态「收起」保持朝上，收起态「展开」翻转朝下 */
        transform: rotate(180deg);
      }
      .detail-arrow.up {
        transform: rotate(0deg);
      }
    }
  }

  /* 关闭 × left443 top30（16×16 图标） */
  .detail-close {
    position: absolute;
    left: 443px;
    top: 30px;
    width: 16px;
    height: 16px;
    padding: 0;
    border: none;
    background: transparent;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    opacity: 0.7;
    cursor: pointer;
    &:hover {
      opacity: 1;
    }
    img {
      width: 16px;
      height: 16px;
      display: block;
    }
  }
}

@keyframes detail-fade {
  from { opacity: 0; }
  to { opacity: 1; }
}
@keyframes detail-pop {
  from { opacity: 0; transform: translateY(8px) scale(0.98); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}
</style>
