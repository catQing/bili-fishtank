import crypto from 'node:crypto'
import { BiliError } from './errors.js'

export function newId(prefix) {
  if (typeof prefix !== 'string' || prefix.length === 0) {
    throw new BiliError('BAD_ID_PREFIX', 'prefix must be a non-empty string')
  }
  return `${prefix}_${crypto.randomUUID()}`
}
export const newTraceId = () => newId('trace')
export const newRequestId = () => newId('req')

// 稳定摘要，不是匿名化：同一 uid 始终得到同一结果，不能当作脱敏手段。
export function hashUid(uid) {
  return crypto.createHash('sha256').update(String(uid)).digest('hex').slice(0, 16)
}
