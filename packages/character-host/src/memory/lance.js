// JSON-backed vector store with the same surface as the LanceDB adapter.
// It keeps the MVP dependency-free; swap the implementation when LanceDB is enabled.
import path from 'node:path'
import { readJson, writeJsonAtomic } from '../store/json-store.js'

function cosine(a, b) {
  let dot = 0
  let normA = 0
  let normB = 0
  const length = Math.min(a.length, b.length)
  for (let i = 0; i < length; i += 1) {
    dot += a[i] * b[i]
    normA += a[i] * a[i]
    normB += b[i] * b[i]
  }
  if (normA === 0 || normB === 0) return 0
  return dot / (Math.sqrt(normA) * Math.sqrt(normB))
}

function matches(row, { uid, scene, visibility }) {
  if (uid && String(row.uid ?? '') !== String(uid)) return false
  if (visibility && row.visibility !== visibility) return false
  if (scene && !(row.scene ?? []).includes(scene)) return false
  return true
}

export async function openVectorStore(dir) {
  const file = path.join(dir, 'vectors.json')
  const rows = () => readJson(file, [])
  return {
    async upsert(row) {
      const all = rows().filter((item) => item.id !== row.id)
      all.push(row)
      writeJsonAtomic(file, all)
      return row
    },
    async search(vector, filters = {}) {
      const { limit = 30, ...rest } = filters
      return rows()
        .filter((row) => row.status !== 'archived')
        .filter((row) => matches(row, rest))
        .map((row) => ({ ...row, _distance: 1 - cosine(vector, row.vector ?? []) }))
        .sort((a, b) => a._distance - b._distance)
        .slice(0, limit)
    },
    async delete(id) {
      writeJsonAtomic(file, rows().filter((row) => row.id !== id))
    },
    async archive(id) {
      const all = rows()
      const row = all.find((item) => item.id === id)
      if (row) {
        row.status = 'archived'
        writeJsonAtomic(file, all)
      }
      return row ?? null
    }
  }
}
