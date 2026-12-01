import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { Knowledge, KnowledgeFile } from '../types'

export const useKnowledgeStore = defineStore('knowledge', () => {
  const knowledgeList = ref<Knowledge[]>([])
  const filesMap = ref<Record<string, KnowledgeFile[]>>({})

  function addKnowledge(k: Knowledge) {
    knowledgeList.value.unshift(k)
    filesMap.value[k.id] = []
  }

  function removeKnowledge(id: string) {
    knowledgeList.value = knowledgeList.value.filter((k) => k.id !== id)
    delete filesMap.value[id]
  }

  function updateKnowledge(id: string, updates: Partial<Knowledge>) {
    const item = knowledgeList.value.find((k) => k.id === id)
    if (item) {
      Object.assign(item, updates, { updatedAt: Date.now() })
    }
  }

  function getFiles(knowledgeId: string): KnowledgeFile[] {
    return filesMap.value[knowledgeId] || []
  }

  function addFile(knowledgeId: string, file: KnowledgeFile) {
    if (!filesMap.value[knowledgeId]) {
      filesMap.value[knowledgeId] = []
    }
    filesMap.value[knowledgeId].push(file)
  }

  return {
    knowledgeList,
    filesMap,
    addKnowledge,
    removeKnowledge,
    updateKnowledge,
    getFiles,
    addFile,
  }
})
