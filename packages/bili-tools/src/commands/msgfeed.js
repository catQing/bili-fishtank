import { BiliError, EventEnvelopeSchema, hashUid, newId, newRequestId, newTraceId, toIso } from '@fishtank/shared'
import { requestWithRequestId } from './read-utils.js'
import { assertAllowedValue } from '../validate.js'

const KINDS = new Set(['at', 'reply'])
const MAX_PS = 20
const BVID_IN_URI = /BV[0-9A-Za-z]{10}/

const badMsg = (field, message) =>
  new BiliError('BAD_MSG', message, { details: { field } })

function requireNumeric(value, field) {
  const isNumber = typeof value === 'number' && Number.isFinite(value)
  const isNumericString =
    typeof value === 'string' && value.trim() !== '' && Number.isFinite(Number(value))
  if (!isNumber && !isNumericString) {
    throw badMsg(field, `消息 ${field} 缺失或非法`)
  }
  return String(value).trim()
}

// 这条消息对应的评论（rpid = source_id）挂在哪个线程里：
//   root   = 线程根评论（回复 API 的 root 参数）
//   parent = 我们要回复的那条评论（回复 API 的 parent 参数）
// 优先读 native_uri 里的 comment_root_id / comment_secondary_id；
// 缺失时回退到 item 字段：
//   - at：root_id 为 0 时，target_id>0 说明这条 @ 本身是某条评论下的回复（线程根=target_id）；
//         都为 0 则是顶层评论（root=parent=source_id）
//   - reply：root_id 是线程根，parent 就是新回复本身（source_id）
export function resolveReplyTarget(item, { sourceId, rootId, targetId }) {
  const native = typeof item?.native_uri === 'string' ? item.native_uri : ''
  const nativeRoot = /comment_root_id=(\d+)/.exec(native)?.[1]
  const nativeSecondary = /comment_secondary_id=(\d+)/.exec(native)?.[1]
  const root = nativeRoot || (rootId !== '0' ? rootId : targetId !== '0' ? targetId : sourceId)
  const parent = nativeSecondary || sourceId
  return { root, parent }
}

export function normalizeMsgfeedItem(raw, { kind, traceId } = {}) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw badMsg('item', '消息数据缺失或非法')
  }
  const item = raw.item
  if (!item || typeof item !== 'object' || Array.isArray(item)) {
    throw badMsg('item', '消息 item 缺失或非法')
  }
  if (Number(item.business_id) !== 1) {
    throw badMsg('business_id', `只支持视频评论消息，当前 business_id=${String(item.business_id)}`)
  }
  if (typeof traceId !== 'string' || traceId.trim() === '') {
    throw badMsg('traceId', '消息 traceId 缺失或非法')
  }
  const uid = requireNumeric(raw.user?.mid, 'user.mid')
  const subjectId = requireNumeric(item.subject_id, 'subject_id')
  const sourceId = requireNumeric(item.source_id, 'source_id')
  const rootId = requireNumeric(item.root_id ?? 0, 'root_id')
  const targetId = requireNumeric(item.target_id ?? 0, 'target_id')
  const bvidMatch = typeof item.uri === 'string' ? item.uri.match(BVID_IN_URI) : null
  const bvid = bvidMatch ? bvidMatch[0] : ''
  if (!bvid) throw badMsg('uri', '消息里没有 BV 号')
  const timeValue = kind === 'at' ? raw.at_time : raw.reply_time
  const ctime = Number(timeValue)
  if (!Number.isFinite(ctime) || ctime <= 0) {
    throw badMsg('time', '消息时间缺失或非法')
  }
  const { root, parent } = resolveReplyTarget(item, { sourceId, rootId, targetId })
  const nowSec = Math.floor(Date.now() / 1000)
  const event = {
    schemaVersion: 1,
    eventId: newId('evt'),
    type: 'comment.received',
    source: 'bilibili',
    occurredAt: toIso(ctime),
    receivedAt: toIso(Math.max(nowSec, ctime)),
    actor: { uid, nameHash: hashUid(uid) },
    target: { kind: 'video', oid: subjectId, bvid, root, parent, type: 1 },
    payload: {
      rpid: sourceId,
      text: String(item.source_content ?? '').trim(),
      likes: 0,
      ctime,
      via: kind,
      direct: true
    },
    dedupeKey: `bilibili:comment:${subjectId}:${sourceId}`,
    traceId,
    rawRef: null
  }
  const parsed = EventEnvelopeSchema.safeParse(event)
  if (!parsed.success) {
    throw new BiliError('BAD_MSG', '消息事件不合法', {
      details: { field: 'event', issues: parsed.error.issues }
    })
  }
  return event
}

export async function readMsgfeed({ kind, ps = 20, pn = 1, cookie, fetchImpl = fetch } = {}) {
  assertAllowedValue(kind, 'kind', KINDS)
  if (!Number.isInteger(ps) || ps < 1 || ps > MAX_PS) {
    throw new BiliError('BAD_ARGUMENTS', `ps 必须是 1-${MAX_PS} 的整数：${String(ps)}`, { details: { field: 'ps' } })
  }
  if (!Number.isInteger(pn) || pn < 1) {
    throw new BiliError('BAD_ARGUMENTS', `pn 必须是大于等于 1 的整数：${String(pn)}`, { details: { field: 'pn' } })
  }
  const requestId = newRequestId()
  const traceId = newTraceId()
  const payload = await requestWithRequestId({
    url: `https://api.bilibili.com/x/msgfeed/${kind}`,
    params: { platform: 'web', build: 0, mobi_app: 'web', pn, ps },
    cookie,
    referer: 'https://message.bilibili.com/',
    fetchImpl
  }, requestId)
  if (payload?.code !== 0) {
    const error = new BiliError('MSGFEED_FAILED', `消息列表读取失败：${payload?.code ?? 'null'} ${payload?.message ?? ''}`, {
      details: { code: payload?.code ?? null, message: payload?.message ?? null }
    })
    error.requestId = requestId
    throw error
  }
  const items = Array.isArray(payload.data?.items) ? payload.data.items : []
  const events = []
  let skipped = 0
  for (const raw of items) {
    try {
      events.push(normalizeMsgfeedItem(raw, { kind, traceId }))
    } catch (error) {
      if (error?.code !== 'BAD_MSG') throw error
      skipped += 1
    }
  }
  return {
    ok: true,
    code: 0,
    message: 'OK',
    requestId,
    data: { events, skipped, cursor: payload.data?.cursor ?? null }
  }
}
