<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAgentStore } from '../../stores'
import { useToast } from '../../composables/useToast'
import { useStorageRef } from '../../composables/useStorageRef'
import { usePendingPrompt } from '../../composables/usePendingPrompt'

const router = useRouter()
const toast = useToast()
const pending = usePendingPrompt()
const agentStore = useAgentStore()
const keyword = ref('')
const category = ref('全部')
const showCreate = ref(false)
const newName = ref('')
const newDesc = ref('')
const customExperts = useStorageRef<any[]>('andol.customExperts', [])

const categories = ['全部', '内容创作', '效率工具', '研发', '数据分析']
const experts = [
  { name: '文档写作专家', desc: '研究报告、公文、方案一键成稿', icon: '文', color: '#5b7cfa', category: '内容创作' },
  { name: 'PPT 制作专家', desc: '从大纲到排版，快速生成演示文稿', icon: 'P', color: '#e4645b', category: '内容创作' },
  { name: '数据分析师', desc: '清洗、透视、可视化一站式处理', icon: '数', color: '#22a07a', category: '数据分析' },
  { name: '前端开发专家', desc: 'Vue / React 组件与页面开发', icon: '码', color: '#8b5cf6', category: '研发' },
  { name: '深度研究员', desc: '联网检索、交叉验证、输出结论', icon: '研', color: '#d98a2b', category: '效率工具' },
  { name: '翻译与润色', desc: '多语言翻译，语气与风格可调', icon: '译', color: '#3b9abb', category: '效率工具' },
]

const filtered = () => {
  const list = [...customExperts.value, ...experts].filter(
    (e) => category.value === '全部' || e.category === category.value,
  )
  const q = keyword.value.trim()
  return q ? list.filter((e) => e.name.includes(q) || e.desc.includes(q)) : list
}

function createExpert() {
  if (!newName.value.trim()) {
    toast.show('请填写专家名称')
    return
  }
  customExperts.value.unshift({
    name: newName.value.trim(),
    desc: newDesc.value.trim() || '我的自定义专家',
    icon: newName.value.trim().slice(0, 1),
    color: '#5b7cfa',
    category: category.value === '全部' ? '效率工具' : category.value,
  })
  newName.value = ''
  newDesc.value = ''
  showCreate.value = false
  toast.show('专家已创建')
}

function useExpert(name: string) {
  pending.setPrompt(`请使用「${name}」帮我完成以下任务：`)
  router.push('/chat')
  toast.show(`已切换到 ${name}`)
}
</script>

<template>
  <div class="page">
    <header class="page-header">
      <div>
        <h1>专家</h1>
        <p>选择一位专家，开始更专业的工作</p>
      </div>
      <button class="primary-btn" @click="showCreate = true">+ 创建专家</button>
    </header>

    <div class="toolbar">
      <input v-model="keyword" class="search" placeholder="搜索专家" />
      <div class="tabs">
        <button
          v-for="tab in categories"
          :key="tab"
          :class="{ active: category === tab }"
          @click="category = tab"
        >
          {{ tab }}
        </button>
      </div>
    </div>

    <div class="expert-grid">
      <div v-for="(expert, index) in filtered()" :key="expert.name + index" class="expert-card">
        <div class="expert-avatar" :style="{ background: expert.color }">{{ expert.icon }}</div>
        <div class="expert-info">
          <div class="expert-name">{{ expert.name }}</div>
          <div class="expert-desc">{{ expert.desc }}</div>
        </div>
        <button class="use-btn" @click="useExpert(expert.name)">使用</button>
      </div>
    </div>

    <section class="my-agents">
      <h2>我的智能体</h2>
      <div class="agent-row">
        <button v-for="agent in agentStore.agents" :key="agent.id" class="agent-chip" @click="useExpert(agent.name)">
          <span class="agent-dot" />
          <span>{{ agent.name }}</span>
          <span v-if="agent.builtin" class="builtin">内置</span>
        </button>
      </div>
    </section>

    <div v-if="showCreate" class="modal-backdrop" @click="showCreate = false">
      <div class="modal" @click.stop>
        <h2>创建专家</h2>
        <label>名称<input v-model="newName" placeholder="例如：合同审查专家" /></label>
        <label>描述<input v-model="newDesc" placeholder="这个专家擅长什么？" /></label>
        <div class="modal-actions">
          <button @click="showCreate = false">取消</button>
          <button class="confirm" @click="createExpert">创建</button>
        </div>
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

.toolbar {
  display: flex;
  align-items: center;
  gap: 20px;
  margin-bottom: 18px;
}

.search {
  width: 220px;
  padding: 7px 12px;
  border: 1px solid #e8e8ea;
  border-radius: 7px;
  font-size: calc(12px * var(--font-scale, 1));
  outline: none;
  &:focus {
    border-color: #c8c8cc;
  }
}

.tabs {
  display: flex;
  gap: 4px;
  button {
    padding: 6px 11px;
    border-radius: 6px;
    font-size: calc(12px * var(--font-scale, 1));
    color: #666;
    &:hover {
      background: #f5f5f6;
    }
    &.active {
      background: #f0f0f2;
      color: #1f1f1f;
      font-weight: 500;
    }
  }
}

.expert-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 12px;
}

.expert-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px;
  border: 1px solid #ececee;
  border-radius: 10px;
  transition: border-color 0.15s, box-shadow 0.15s;

  &:hover {
    border-color: #d8d8dc;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
  }
}

.expert-avatar {
  width: 36px;
  height: 36px;
  border-radius: 9px;
  color: #fff;
  font-size: calc(14px * var(--font-scale, 1));
  font-weight: 600;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.expert-info {
  flex: 1;
  min-width: 0;
}
.expert-name {
  font-size: calc(13px * var(--font-scale, 1));
  font-weight: 600;
  margin-bottom: 4px;
}
.expert-desc {
  font-size: calc(11px * var(--font-scale, 1));
  color: #8a8a8e;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.use-btn {
  padding: 5px 11px;
  border: 1px solid #e2e2e4;
  border-radius: 6px;
  font-size: calc(11px * var(--font-scale, 1));
  color: #555;
  &:hover {
    background: #f6f6f7;
  }
}

.my-agents {
  margin-top: 32px;
  h2 {
    font-size: calc(14px * var(--font-scale, 1));
    font-weight: 600;
    margin-bottom: 12px;
  }
}
.agent-row {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}
.agent-chip {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 8px 12px;
  border: 1px solid #ececee;
  border-radius: 8px;
  font-size: calc(12px * var(--font-scale, 1));
}
.agent-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #22a07a;
}
.builtin {
  font-size: calc(10px * var(--font-scale, 1));
  color: #9a9a9e;
}

.modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 40;
  background: rgba(0, 0, 0, 0.28);
  display: flex;
  align-items: center;
  justify-content: center;
}
.modal {
  width: 380px;
  padding: 22px;
  border-radius: 12px;
  background: #fff;
  box-shadow: 0 16px 48px rgba(0, 0, 0, 0.2);
  h2 {
    font-size: calc(15px * var(--font-scale, 1));
    margin-bottom: 18px;
  }
  label {
    display: block;
    font-size: calc(12px * var(--font-scale, 1));
    color: #666;
    margin-bottom: 14px;
    input {
      display: block;
      width: 100%;
      margin-top: 6px;
      padding: 8px 10px;
      border: 1px solid #e4e4e6;
      border-radius: 6px;
      outline: none;
      font-size: calc(12px * var(--font-scale, 1));
      color: #1f1f1f;
      &:focus {
        border-color: #2f6df6;
      }
    }
  }
}
.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  button {
    padding: 7px 14px;
    border: 1px solid #e4e4e6;
    border-radius: 6px;
    font-size: calc(12px * var(--font-scale, 1));
    &.confirm {
      background: #1d1d1f;
      color: #fff;
      border-color: #1d1d1f;
    }
  }
}
</style>
