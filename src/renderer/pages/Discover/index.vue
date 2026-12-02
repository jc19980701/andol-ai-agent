<template>
  <div class="page">
    <header class="page-header">
      <div>
        <h1>发现</h1>
        <p>探索 Andol 的更多能力</p>
      </div>
    </header>

    <div class="banner">
      <h2>让想法立刻发生</h2>
      <p>选择一项能力，或直接在对话中描述你的需求</p>
    </div>

    <div class="grid">
      <div v-for="item in items" :key="item.title" class="card" @click="openItem(item.title)">
        <div class="card-icon" :style="{ background: item.color, color: item.text }">{{ item.title.slice(0, 1) }}</div>
        <div class="card-body">
          <div class="card-title">{{ item.title }} <span>{{ item.tag }}</span></div>
          <div class="card-desc">{{ item.desc }}</div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router'
import { useToast } from '../../composables/useToast'
import { usePendingPrompt } from '../../composables/usePendingPrompt'

const router = useRouter()
const toast = useToast()
const pending = usePendingPrompt()

const items = [
  { title: '文档创作', desc: '报告、方案、合同，一句话生成', tag: '热门', color: '#eef2ff', text: '#5b7cfa' },
  { title: '数据分析', desc: '上传表格，自动清洗与可视化', tag: '推荐', color: '#ecf8f2', text: '#22a07a' },
  { title: 'PPT 生成', desc: '从想法到成稿，只需几分钟', tag: '常用', color: '#fff1ee', text: '#e4645b' },
  { title: '深度研究', desc: '多源检索、交叉验证、输出结论', tag: 'NEW', color: '#f5eeff', text: '#8b5cf6' },
  { title: '图片与视频', desc: '文生图、图生视频，创意即刻呈现', tag: 'Creative', color: '#fff5e8', text: '#d98a2b' },
  { title: '代码开发', desc: '写代码、查问题、做重构', tag: '研发', color: '#eaf6fb', text: '#3b9abb' },
]

function openItem(title: string) {
  pending.setPrompt(`帮我使用「${title}」能力：`)
  router.push('/chat')
  toast.show(`已打开 ${title}`)
}
</script>

<style lang="scss" scoped>
.page {
  height: 100%;
  overflow-y: auto;
  padding: 8px 40px 40px;
}
.page-header {
  margin-bottom: 20px;
  h1 {
    font-size: calc(19px * var(--font-scale, 1));
    font-weight: 600;
  }
  p {
    margin-top: 5px;
    font-size: calc(12px * var(--font-scale, 1));
    color: #8a8a8e;
  }
}
.banner {
  padding: 26px 28px;
  border-radius: 12px;
  background: linear-gradient(100deg, #f2f5ff, #f7f3ff);
  margin-bottom: 24px;
  h2 {
    font-size: calc(18px * var(--font-scale, 1));
    font-weight: 600;
    margin-bottom: 6px;
  }
  p {
    font-size: calc(12px * var(--font-scale, 1));
    color: #777;
  }
}
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(270px, 1fr));
  gap: 12px;
}
.card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px;
  border: 1px solid #ececee;
  border-radius: 10px;
  cursor: pointer;
  &:hover {
    border-color: #d8d8dc;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
  }
}
.card-icon {
  width: 38px;
  height: 38px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: calc(15px * var(--font-scale, 1));
  font-weight: 600;
  flex-shrink: 0;
}
.card-body {
  min-width: 0;
}
.card-title {
  font-size: calc(13px * var(--font-scale, 1));
  font-weight: 600;
  margin-bottom: 4px;
  span {
    margin-left: 5px;
    font-size: calc(9px * var(--font-scale, 1));
    font-weight: 400;
    color: #9a9a9e;
  }
}
.card-desc {
  font-size: calc(11px * var(--font-scale, 1));
  color: #8a8a8e;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
</style>
