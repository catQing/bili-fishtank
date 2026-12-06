import crypto from 'node:crypto'
import path from 'node:path'
import { readJson, writeJsonAtomic } from './json-store.js'

export function createOutbox(dir) {
  const file = path.join(dir, 'outbox.json')
  const list = () => readJson(file, [])
  return {
    async list() { return list() },
    async add(effect) {
      const id = `eff_${crypto.randomUUID()}`
      const rows = list()
      rows.push({ id, ...effect, status: 'pending', createdAt: new Date().toISOString() })
      writeJsonAtomic(file, rows)
      return id
    },
    async mark(id, status, extra = {}) {
      const rows = list()
      const row = rows.find((item) => item.id === id)
      if (row) Object.assign(row, { status, ...extra, updatedAt: new Date().toISOString() })
      writeJsonAtomic(file, rows)
      return row
    }
  }
}
