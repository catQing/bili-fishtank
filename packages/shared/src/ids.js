import crypto from 'node:crypto'

export const newId = (prefix) => `${prefix}_${crypto.randomUUID()}`
export const newTraceId = () => newId('trace')
export const newRequestId = () => newId('req')

export function hashUid(uid) {
  return crypto.createHash('sha256').update(String(uid)).digest('hex').slice(0, 16)
}
