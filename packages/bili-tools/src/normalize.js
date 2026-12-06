import { BiliError, hashUid, newId, toIso } from '@fishtank/shared'

const KINDS = new Set(['video', 'dynamic'])

const badComment = (field, message) =>
  new BiliError('BAD_COMMENT', message, { details: { field } })

const trimmed = (value) => String(value).trim()

function requireNumeric(value, field) {
  const isNumber = typeof value === 'number' && Number.isFinite(value)
  const isNumericString =
    typeof value === 'string' && value.trim() !== '' && Number.isFinite(Number(value))
  if (!isNumber && !isNumericString) {
    throw badComment(field, `评论 ${field} 缺失或非法`)
  }
  return trimmed(value)
}

export function normalizeComment(raw, { oid, bvid, type = 1, traceId, kind } = {}) {
  if (!raw || typeof raw !== 'object') {
    throw badComment('comment', '评论数据缺失或非法')
  }
  const rpid = requireNumeric(raw.rpid_str ?? raw.rpid, 'rpid')
  const oidValue = requireNumeric(oid, 'oid')
  if (typeof traceId !== 'string' || traceId.trim() === '') {
    throw badComment('traceId', '评论 traceId 缺失或非法')
  }
  const ctimeValue = raw.ctime
  const ctime = Number(ctimeValue)
  if (
    (typeof ctimeValue !== 'number' && typeof ctimeValue !== 'string') ||
    trimmed(ctimeValue) === '' ||
    !Number.isFinite(ctime) ||
    ctime <= 0
  ) {
    throw badComment('ctime', '评论 ctime 缺失或非法')
  }
  const mid = requireNumeric(raw.mid ?? raw.member?.mid, 'mid')
  const targetKind = kind ?? (bvid ? 'video' : 'dynamic')
  if (!KINDS.has(targetKind)) {
    throw badComment('kind', `评论目标类型非法：${String(targetKind)}`)
  }
  const text = String(raw.content?.message ?? '').trim()
  const nowSec = Math.floor(Date.now() / 1000)
  const likes = Number.isFinite(Number(raw.like)) ? Number(raw.like) : 0
  return {
    schemaVersion: 1,
    eventId: newId('evt'),
    type: 'comment.received',
    source: 'bilibili',
    occurredAt: toIso(ctime),
    receivedAt: toIso(Math.max(nowSec, ctime)),
    actor: { uid: mid, nameHash: hashUid(mid) },
    target: {
      kind: targetKind,
      oid: oidValue,
      ...(bvid ? { bvid } : {}),
      root: String(raw.root ?? 0),
      parent: String(raw.parent ?? 0),
      type
    },
    payload: {
      rpid,
      text,
      likes,
      ctime
    },
    dedupeKey: `bilibili:comment:${oidValue}:${rpid}`,
    traceId,
    rawRef: null
  }
}
