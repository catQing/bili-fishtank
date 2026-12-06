import crypto from 'node:crypto'
import { readJson, writeJsonAtomic } from '../store/json-store.js'
import { autoReview } from './review.js'

export function createMemeStore(file) {
  const list = () => readJson(file, [])
  return {
    async list() { return list() },
    async upsert(candidate, now = Date.now()) {
      const rows = list()
      const term = String(candidate.term)
      const existing = rows.find((row) => row.term === term)
      const review = autoReview(candidate)
      const row = {
        id: existing?.id ?? `meme_${crypto.randomUUID()}`,
        term,
        meaning: candidate.meaning,
        usage: candidate.usage ?? '',
        riskLevel: candidate.riskLevel,
        confidence: candidate.confidence,
        sourceEventIds: candidate.sourceEventIds ?? [],
        status: review.status,
        reviewReason: review.reason,
        createdAt: existing?.createdAt ?? new Date(now).toISOString(),
        updatedAt: new Date(now).toISOString()
      }
      if (existing) Object.assign(existing, row)
      else rows.push(row)
      writeJsonAtomic(file, rows)
      return row
    },
    async review(term, status, reason = 'manual') {
      const rows = list()
      const row = rows.find((item) => item.term === term)
      if (!row) return null
      row.status = status
      row.reviewReason = reason
      row.updatedAt = new Date().toISOString()
      writeJsonAtomic(file, rows)
      return row
    }
  }
}
