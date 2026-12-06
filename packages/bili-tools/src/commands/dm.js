import { BiliError, hashUid, newId, newRequestId, newTraceId, toIso } from '@fishtank/shared'
import { requestWithRequestId } from './read-utils.js'
import { assertAllowedValue, requirePositiveId } from '../validate.js'

const SESSION_TYPES = new Set([1, 2])

const badDm = (field, message) =>
  new BiliError('BAD_DM_MESSAGE', message, { details: { field } })

function normalizeTimestamp(value) {
  const text = typeof value === 'string' ? value.trim() : null
  const seconds =
    typeof value === 'number'
      ? value
      : text && /^\d+$/.test(text)
        ? Number(text)
        : NaN
  if (!Number.isSafeInteger(seconds) || seconds <= 0) {
    throw badDm('timestamp', `私信 timestamp 缺失或非法：${String(value)}`)
  }
  return seconds
}

function normalizeContent(content) {
  if (typeof content !== 'string') {
    return String(content ?? '').trim()
  }
  try {
    const parsed = JSON.parse(content)
    if (parsed && typeof parsed === 'object') {
      return String(parsed.content ?? '').trim()
    }
  } catch {
    // 非 JSON 内容按原始文本处理
  }
  return content.trim()
}

export function normalizeDmMessage(raw, { traceId } = {}) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw badDm('message', '私信数据缺失或非法')
  }
  const rawKey = raw.msg_key ?? raw.msg_seqno
  const keyValid =
    (typeof rawKey === 'string' || typeof rawKey === 'number') &&
    (typeof rawKey !== 'number' || Number.isFinite(rawKey)) &&
    String(rawKey).trim() !== ''
  if (!keyValid) {
    throw badDm('msg_key', '私信 msg_key 缺失或非法')
  }
  const msgKey = String(rawKey).trim()
  const sender = raw.sender_uid
  if (typeof sender !== 'number' || !Number.isFinite(sender) || sender < 0) {
    throw badDm('sender_uid', `私信 sender_uid 缺失或非法：${String(sender)}`)
  }
  const receiver = raw.receiver_id
  if (typeof receiver !== 'number' || !Number.isFinite(receiver) || receiver <= 0) {
    throw badDm('receiver_id', `私信 receiver_id 缺失或非法：${String(receiver)}`)
  }
  const timestamp = normalizeTimestamp(raw.timestamp)
  const msgType = raw.msg_type ?? 1
  if (!Number.isInteger(msgType)) {
    throw badDm('msg_type', `私信 msg_type 非法：${String(msgType)}`)
  }
  if (typeof traceId !== 'string' || traceId.trim() === '') {
    throw badDm('traceId', '私信 traceId 缺失或非法')
  }
  const senderUid = String(sender)
  const receiverId = String(receiver)
  const nowSec = Math.floor(Date.now() / 1000)
  return {
    schemaVersion: 1,
    eventId: newId('evt'),
    type: 'dm.received',
    source: 'bilibili',
    occurredAt: toIso(timestamp),
    receivedAt: toIso(Math.max(nowSec, timestamp)),
    actor: { uid: senderUid, nameHash: hashUid(senderUid) },
    target: { kind: 'dm', oid: receiverId, type: msgType },
    payload: { msgKey, text: normalizeContent(raw.content), msgType },
    dedupeKey: `bilibili:dm:${msgKey}`,
    traceId,
    rawRef: null
  }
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
      events.push(normalizeDmMessage(raw, { traceId }))
    } catch (error) {
      if (error?.code !== 'BAD_DM_MESSAGE') throw error
      skipped += 1
    }
  }
  return { ok: true, code: 0, message: 'OK', requestId, data: { events, skipped } }
}
