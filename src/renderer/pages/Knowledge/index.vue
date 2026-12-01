<script setup lang="ts">
import { computed, ref } from 'vue'
import { useStorageRef } from '../../composables/useStorageRef'
import { useToast } from '../../composables/useToast'

const toast = useToast()
const keyword = ref('')
const fileInput = ref<HTMLInputElement | null>(null)

const files = useStorageRef<any[]>('andol.knowledgeFiles', [
  { name: '产品需求说明书.docx', size: '1.2 MB', date: '11月28日', type: '文档' },
  { name: '用户访谈记录.pdf', size: '860 KB', date: '11月26日', type: '文档' },
  { name: '项目数据汇总.xlsx', size: '324 KB', date: '11月24日', type: '表格' },
  { name: '竞品分析报告.md', size: '18 KB', date: '11月20日', type: '笔记' },
  { name: '设计参考截图.png', size: '2.4 MB', date: '11月18日', type: '图片' },
])

const filtered = computed(() => {
  const q = keyword.value.trim().toLowerCase()
  return q ? files.value.filter((f) => f.name.toLowerCase().includes(q)) : files.value
})

function upload(e: Event) {
  const input = e.target as HTMLInputElement
  const list = Array.from(input.files || [])
  list.forEach((file) => {
    const ext = file.name.split('.').pop()?.toLowerCase() || ''
    const type = ['xlsx', 'xls', 'csv'].includes(ext) ? '表格' : ['png', 'jpg', 'jpeg', 'webp'].includes(ext) ? '图片' : ['md', 'txt'].includes(ext) ? '笔记' : '文档'
    files.value.unshift({
      name: file.name,
      size: `${Math.max(1, Math.round(file.size / 1024))} KB`,
      date: new Date().toLocaleDateString('zh-CN', { month: 'numeric', day: 'numeric' }),
      type,
    })
  })
  if (list.length) toast.show(`已上传 ${list.length} 个文件`)
  input.value = ''
}

function remove(name: string) {
  files.value = files.value.filter((f) => f.name !== name)
  toast.show('已删除资料')
}
</script>

<template>
  <div class="page">
    <header class="page-header">
      <div>
        <h1>资料库</h1>
        <p>管理让 Andol 可引用的文档与资料</p>
      </div>
      <button class="primary-btn" @click="fileInput?.click()">+ 上传资料</button>
      <input ref="fileInput" type="file" multiple hidden @change="upload" />
    </header>

    <div class="library-card">
      <div class="summary">
        <div><strong>{{ files.length }}</strong><span>全部资料</span></div>
        <div><strong>3</strong><span>本周新增</span></div>
        <div><strong>128 MB</strong><span>已用空间</span></div>
      </div>
    </div>

    <div class="list-head">
      <h2>全部文件</h2>
      <input v-model="keyword" class="search" placeholder="搜索资料" />
    </div>

    <div class="file-list">
      <div v-for="file in filtered" :key="file.name" class="file-row">
        <div class="file-icon" :class="file.type">{{ file.type.slice(0, 1) }}</div>
        <div class="file-name">{{ file.name }}</div>
        <div class="file-type">{{ file.type }}</div>
        <div class="file-size">{{ file.size }}</div>
        <div class="file-date">{{ file.date }}</div>
        <button class="more" title="删除" @click="remove(file.name)">×</button>
      </div>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.page {
  height: 100%;
  overflow-y: auto;
  padding: 8px 40px 40px;
}

.page-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  margin-bottom: 22px;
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

.primary-btn {
  padding: 7px 14px;
  border-radius: 7px;
  background: #1d1d1f;
  color: #fff;
  font-size: calc(12px * var(--font-scale, 1));
  &:hover {
    background: #333;
  }
}

.library-card {
  border: 1px solid #ececee;
  border-radius: 10px;
  padding: 18px 20px;
  margin-bottom: 26px;
}
.summary {
  display: flex;
  gap: 60px;
  div {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  strong {
    font-size: calc(17px * var(--font-scale, 1));
    font-weight: 600;
  }
  span {
    font-size: calc(11px * var(--font-scale, 1));
    color: #9a9a9e;
  }
}

.list-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
  h2 {
    font-size: calc(14px * var(--font-scale, 1));
    font-weight: 600;
  }
}
.search {
  width: 200px;
  padding: 7px 12px;
  border: 1px solid #e8e8ea;
  border-radius: 7px;
  font-size: calc(12px * var(--font-scale, 1));
  outline: none;
  &:focus {
    border-color: #c8c8cc;
  }
}

.file-list {
  border: 1px solid #ececee;
  border-radius: 10px;
  overflow: hidden;
}
.file-row {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 12px 16px;
  border-bottom: 1px solid #f2f2f3;
  font-size: calc(12px * var(--font-scale, 1));
  &:last-child {
    border-bottom: none;
  }
  &:hover {
    background: #fafafa;
  }
}
.file-icon {
  width: 28px;
  height: 28px;
  border-radius: 7px;
  background: #eef2ff;
  color: #5b7cfa;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: calc(12px * var(--font-scale, 1));
  font-weight: 600;
  flex-shrink: 0;
  &.表格 {
    background: #ecf8f2;
    color: #22a07a;
  }
  &.笔记 {
    background: #fff5e8;
    color: #d98a2b;
  }
  &.图片 {
    background: #f5eeff;
    color: #8b5cf6;
  }
}
.file-name {
  flex: 1;
  min-width: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.file-type,
.file-size,
.file-date {
  width: 70px;
  color: #9a9a9e;
  font-size: calc(11px * var(--font-scale, 1));
}
.more {
  color: #9a9a9e;
  font-size: calc(16px * var(--font-scale, 1));
  letter-spacing: 1px;
  &:hover {
    color: #333;
  }
}
</style>
