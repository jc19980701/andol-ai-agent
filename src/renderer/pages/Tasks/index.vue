<script setup lang="ts">
import { ref } from 'vue'
import { useStorageRef } from '../../composables/useStorageRef'
import { useToast } from '../../composables/useToast'

const toast = useToast()
const showCreate = ref(false)
const newName = ref('')
const newTime = ref('09:00')
const days = ['每天', '每周一', '每周二', '每周三', '每周四', '每周五', '每周六', '每周日']
const newDay = ref('每天')

const tasks = useStorageRef<any[]>('andol.tasks', [
  { name: '每日 AI 行业简报', schedule: '每天 09:00', enabled: true },
  { name: '周报整理与归档', schedule: '每周五 18:00', enabled: false },
  { name: '项目进度提醒', schedule: '每周一 10:00', enabled: true },
])

function status(task: any) {
  return task.enabled ? '运行中' : '已暂停'
}

function toggle(task: any) {
  task.enabled = !task.enabled
  toast.show(task.enabled ? '任务已启用' : '任务已暂停')
}

function createTask() {
  if (!newName.value.trim()) {
    toast.show('请填写任务名称')
    return
  }
  tasks.value.unshift({
    name: newName.value.trim(),
    schedule: `${newDay.value} ${newTime.value}`,
    enabled: true,
  })
  newName.value = ''
  showCreate.value = false
  toast.show('定时任务已创建')
}

function remove(name: string) {
  tasks.value = tasks.value.filter((task) => task.name !== name)
  toast.show('任务已删除')
}
</script>

<template>
  <div class="page">
    <header class="page-header">
      <div>
        <h1>定时任务</h1>
        <p>让重复的工作自动运行</p>
      </div>
      <button class="primary-btn" @click="showCreate = true">+ 新建任务</button>
    </header>

    <div class="task-list">
      <div v-for="task in tasks" :key="task.name" class="task-row">
        <div class="task-icon">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round">
            <circle cx="12" cy="13" r="8" />
            <path d="M12 9v4l2.5 2M9 2h6" />
          </svg>
        </div>
        <div class="task-info">
          <div class="task-name">{{ task.name }}</div>
          <div class="task-schedule">{{ task.schedule }}</div>
        </div>
        <span class="task-status" :class="{ paused: !task.enabled }">{{ status(task) }}</span>
        <button class="delete-btn" title="删除" @click="remove(task.name)">×</button>
        <button class="toggle" :class="{ on: task.enabled }" title="启用/暂停" @click="toggle(task)"><span /></button>
      </div>
    </div>

    <div v-if="showCreate" class="modal-backdrop" @click="showCreate = false">
      <div class="modal" @click.stop>
        <h2>新建定时任务</h2>
        <label>任务名称<input v-model="newName" placeholder="例如：每日简报" /></label>
        <div class="schedule-row">
          <label>重复<select v-model="newDay"><option v-for="d in days" :key="d">{{ d }}</option></select></label>
          <label>时间<input v-model="newTime" type="time" /></label>
        </div>
        <div class="modal-actions">
          <button @click="showCreate = false">取消</button>
          <button class="confirm" @click="createTask">创建</button>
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
.task-list {
  border: 1px solid #ececee;
  border-radius: 10px;
  overflow: hidden;
}
.task-row {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 15px 18px;
  border-bottom: 1px solid #f2f2f3;
  &:last-child {
    border-bottom: none;
  }
  &:hover {
    background: #fafafa;
  }
}
.task-icon {
  width: 32px;
  height: 32px;
  border-radius: 8px;
  background: #f2f5ff;
  color: #5b7cfa;
  display: flex;
  align-items: center;
  justify-content: center;
}
.task-info {
  flex: 1;
}
.task-name {
  font-size: calc(13px * var(--font-scale, 1));
  font-weight: 500;
  margin-bottom: 3px;
}
.task-schedule {
  font-size: calc(11px * var(--font-scale, 1));
  color: #9a9a9e;
}
.task-status {
  font-size: calc(11px * var(--font-scale, 1));
  color: #22a07a;
  &.paused {
    color: #9a9a9e;
  }
}
.toggle {
  width: 30px;
  height: 17px;
  border-radius: 9px;
  background: #dedee0;
  padding: 2px;
  transition: background 0.15s;
  span {
    display: block;
    width: 13px;
    height: 13px;
    border-radius: 50%;
    background: #fff;
    transition: transform 0.15s;
  }
  &.on {
    background: #22a07a;
    span {
      transform: translateX(13px);
    }
  }
}

.delete-btn {
  color: #b0b0b4;
  font-size: calc(16px * var(--font-scale, 1));
  &:hover {
    color: #e54545;
  }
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
  width: 400px;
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
    input,
    select {
      display: block;
      width: 100%;
      margin-top: 6px;
      padding: 8px 10px;
      border: 1px solid #e4e4e6;
      border-radius: 6px;
      outline: none;
      font-size: calc(12px * var(--font-scale, 1));
      color: #1f1f1f;
    }
  }
}
.schedule-row {
  display: flex;
  gap: 12px;
  label {
    flex: 1;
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
