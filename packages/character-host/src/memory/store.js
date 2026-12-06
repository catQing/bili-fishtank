import { readJson, writeJsonAtomic } from '../store/json-store.js'
import { contentHash } from './notes.js'

export function createMemoryStore(file) {
  const list = () => readJson(file, [])
  return {
    async list() { return list() },
    async add(memory) {
      const memories = list()
      const hash = memory.contentHash ?? contentHash(memory)
      const existing = memories.find((item) => item.contentHash === hash && item.uid === memory.uid)
      if (existing) return { memory: existing, added: false }
      const row = { ...memory, contentHash: hash }
      memories.push(row)
      writeJsonAtomic(file, memories)
      return { memory: row, added: true }
    },
    async archive(id, now = Date.now()) {
      const memories = list()
      const row = memories.find((item) => item.id === id)
      if (row) {
        row.status = 'archived'
        row.forgetStage = Math.max(1, row.forgetStage ?? 0)
        row.updatedAt = new Date(now).toISOString()
        writeJsonAtomic(file, memories)
      }
      return row ?? null
    },
    async markRecalled(ids, now = Date.now()) {
      const wanted = new Set(ids)
      const memories = list()
      for (const row of memories) {
        if (wanted.has(row.id)) row.lastRecalledAt = new Date(now).toISOString()
      }
      writeJsonAtomic(file, memories)
    }
  }
}
