import { BiliError, EventEnvelopeSchema, hashUid, newId, newRequestId, newTraceId, toIso } from '@fishtank/shared'
import { requestWithRequestId } from './read-utils.js'
import { assertAllowedValue, requirePositiveId } from '../validate.js'

const SESSION_TYPES = new Set([1, 2])
// 9999-12-31T23:59:59+08:00，更大的值会超出 toIso / EventEnvelopeSchema 的可表示范围。
const MAX_TIMESTAMP = 253402271999
const NUMERIC_STRING = /^\d+$/
const ZEROES = /^0+$/

const badDm = (field, message) =>
  new BiliError('BAD_DM_MESSAGE', message, { details: { field } })

function normalizeTimestamp(value) {
  const text = typeof value === 'string' ? value.trim() : null
  const seconds =
    typeof value === 'number'
      ? value
      : text && NUMERIC_STRING.test(text)
        ? Number(text)
        : NaN
  if (!Number.isSafeInteger(seconds) || seconds < 1 || seconds > MAX_TIMESTAMP) {
    throw badDm('timestamp', `私信 timestamp 缺失或非法：${String(value)}`)
  }
  return seconds
}

function requireUid(value, field, { allowZero }) {
  if (typeof value === 'number') {
    const valid = Number.isSafeInteger(value) && (allowZero ? value >= 0 : value > 0)
    if (valid) return String(value)
    throw badDm(field, `私信 ${field} 缺失或非法：${String(value)}`)
  }
  if (typeof value === 'string') {
    const trimmed = value.trim()
    if (NUMERIC_STRING.test(trimmed) && (allowZero || !ZEROES.test(trimmed))) {
      return trimmed
    }
  }
  throw badDm(field, `私信 ${field} 缺失或非法：${String(value)}`)
}

function normalizeSeqno(value) {
  if (typeof value === 'string') {
    const trimmed = value.trim()
    return trimmed === '' ? null : trimmed
  }
  if (typeof value === 'number' && Number.isSafeInteger(value)) {
    return String(value)
  }
  return null
}

function resolveMessageKey(raw, talkerId) {
  const rawKey = raw.msg_key
  let msgKey = null
  if (typeof rawKey === 'string') {
    const trimmed = rawKey.trim()
    if (trimmed !== '') msgKey = trimmed
  } else if (typeof rawKey === 'number' && Number.isSafeInteger(rawKey)) {
    msgKey = String(rawKey)
  }
  if (msgKey !== null) {
    return { msgKey, dedupeKey: `bilibili:dm:${msgKey}` }
  }
  // 不安全数字（JSON.parse 已丢精度）或缺失时，用会话 + 序号回退，避免跨会话碰撞。
  const seqno = normalizeSeqno(raw.msg_seqno)
  const scopedTalker = talkerId === undefined || talkerId === null ? '' : String(talkerId).trim()
  if (!seqno || !scopedTalker) {
    throw badDm('msg_key', '私信 msg_key 缺失、无法安全表示且无可用 msg_seqno/talkerId')
  }
  return {
    msgKey: seqno,
    dedupeKey: `bilibili:dm:${scopedTalker}:seq:${seqno}`
  }
}

function parseContent(content, msgType) {
  // 非文本消息只保留事件，不解析 content，避免输出 [object Object]。
  if (msgType !== 1 || typeof content !== 'string') return ''
  try {
    const parsed = JSON.parse(content)
    if (parsed === null || Array.isArray(parsed)) return ''
    if (typeof parsed === 'object') {
      return typeof parsed.content === 'string' ? parsed.content.trim() : ''
    }
  } catch {
    return content.trim()
  }
  return content.trim()
}

export function normalizeDmMessage(raw, { traceId, talkerId } = {}) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw badDm('message', '私信数据缺失或非法')
  }
  const { msgKey, dedupeKey } = resolveMessageKey(raw, talkerId)
  const senderUid = requireUid(raw.sender_uid, 'sender_uid', { allowZero: true })
  const receiverId = requireUid(raw.receiver_id, 'receiver_id', { allowZero: false })
  const timestamp = normalizeTimestamp(raw.timestamp)
  const msgType = raw.msg_type ?? 1
  if (!Number.isSafeInteger(msgType) || msgType <= 0) {
    throw badDm('msg_type', `私信 msg_type 非法：${String(msgType)}`)
  }
  if (typeof traceId !== 'string' || traceId.trim() === '') {
    throw badDm('traceId', '私信 traceId 缺失或非法')
  }
  const nowSec = Math.floor(Date.now() / 1000)
  const event = {
    schemaVersion: 1,
    eventId: newId('evt'),
    type: 'dm.received',
    source: 'bilibili',
    occurredAt: toIso(timestamp),
    receivedAt: toIso(Math.max(nowSec, timestamp)),
    actor: { uid: senderUid, nameHash: hashUid(senderUid) },
    target: { kind: 'dm', oid: receiverId, type: msgType },
    payload: { msgKey, text: parseContent(raw.content, msgType), msgType },
    dedupeKey,
    traceId,
    rawRef: null
  }
  const parsed = EventEnvelopeSchema.safeParse(event)
  if (!parsed.success) {
    throw new BiliError('BAD_DM_MESSAGE', '私信事件不合法', {
      details: { field: 'event', issues: parsed.error.issues }
    })
  }
  return event
}

export async function listSessions({ cookie, size = 20, fetchImpl = fetch } = {}) {
  if (!Number.isInteger(size) || size < 1 || size > 100) {
    throw new BiliError('BAD_ARGUMENTS', `size 必须是 1-100 的整数：${String(size)}`, {
      details: { field: 'size' }
    })
  }
  const requestId = newRequestId()
  const payload = await requestWithRequestId({
    url: 'https://api.vc.bilibili.com/session_svr/v1/session_svr/get_sessions',
    params: { session_type: 4, size, mobi_app: 'web' },
    cookie,
    referer: 'https://message.bilibili.com/',
    fetchImpl
  }, requestId)
  if (payload?.code !== 0) {
    const error = new BiliError('SESSIONS_FAILED', `私信会话读取失败：${payload?.code ?? 'null'} ${payload?.message ?? ''}`, {
      details: { code: payload?.code ?? null, message: payload?.message ?? null }
    })
    error.requestId = requestId
    throw error
  }
  const sessions = Array.isArray(payload.data?.session_list) ? payload.data.session_list : []
  return { ok: true, code: 0, message: 'OK', requestId, data: { sessions } }
}

export async function readMessages({ talkerId, sessionType = 1, size = 20, cookie, fetchImpl = fetch } = {}) {
  const normalizedTalkerId = requirePositiveId(talkerId, 'talkerId')
  assertAllowedValue(sessionType, 'sessionType', SESSION_TYPES)
  if (!Number.isInteger(size) || size < 1 || size > 2000) {
    throw new BiliError('BAD_ARGUMENTS', `size 必须是 1-2000 的整数：${String(size)}`, {
      details: { field: 'size' }
    })
  }
  const requestId = newRequestId()
  const traceId = newTraceId()
  const payload = await requestWithRequestId({
    url: 'https://api.vc.bilibili.com/svr_sync/v1/svr_sync/fetch_session_msgs',
    params: { talker_id: normalizedTalkerId, session_type: sessionType, size, mobi_app: 'web' },
    cookie,
    referer: 'https://message.bilibili.com/',
    fetchImpl
  }, requestId)
  if (payload?.code !== 0) {
    const error = new BiliError('MESSAGES_FAILED', `私信消息读取失败：${payload?.code ?? 'null'} ${payload?.message ?? ''}`, {
      details: { code: payload?.code ?? null, message: payload?.message ?? null }
    })
    error.requestId = requestId
    throw error
  }
  const messages = Array.isArray(payload.data?.messages) ? payload.data.messages : []
  const events = []
  let skipped = 0
  for (const raw of messages) {
    try {
      events.push(normalizeDmMessage(raw, { traceId, talkerId: normalizedTalkerId }))
    } catch (error) {
      if (error?.code !== 'BAD_DM_MESSAGE') throw error
      skipped += 1
    }
  }
  return { ok: true, code: 0, message: 'OK', requestId, data: { events, skipped } }
}
