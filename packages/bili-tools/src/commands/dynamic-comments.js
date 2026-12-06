import { BiliError, newRequestId, newTraceId } from '@fishtank/shared'
import { requestJson } from '../http-client.js'
import { normalizeComment } from '../normalize.js'

const TYPES = new Set([11, 17])
const SORTS = new Set(['hot', 'time'])

const isNonEmpty = (value) =>
  (typeof value === 'string' && value.trim() !== '') ||
  (typeof value === 'number' && Number.isFinite(value))

function assertReadOptions({ dynamicId, type, sort, ps, pn }) {
  if (!isNonEmpty(dynamicId)) {
    throw new BiliError('BAD_ARGUMENTS', `dynamicId 必须非空：${String(dynamicId)}`)
  }
  if (!TYPES.has(type)) {
    throw new BiliError('BAD_ARGUMENTS', `type 必须是 11 或 17：${String(type)}`)
  }
  if (!SORTS.has(sort)) {
    throw new BiliError('BAD_ARGUMENTS', `sort 必须是 hot 或 time：${String(sort)}`)
  }
  if (!Number.isInteger(ps) || ps < 1 || ps > 50) {
    throw new BiliError('BAD_ARGUMENTS', `ps 必须是 1-50 的整数：${String(ps)}`)
  }
  if (!Number.isInteger(pn) || pn < 1) {
    throw new BiliError('BAD_ARGUMENTS', `pn 必须是大于等于 1 的整数：${String(pn)}`)
  }
}

async function requestWithRequestId(params, requestId) {
  try {
    return await requestJson(params)
  } catch (error) {
    if (error && typeof error === 'object' && !error.requestId) {
      error.requestId = requestId
    }
    throw error
  }
}

export async function readDynamicComments({ dynamicId, type = 11, sort = 'hot', ps = 30, pn = 1, cookie, fetchImpl = fetch }) {
  assertReadOptions({ dynamicId, type, sort, ps, pn })
  const requestId = newRequestId()
  const traceId = newTraceId()
  const payload = await requestWithRequestId({
    url: 'https://api.bilibili.com/x/v2/reply',
    params: { type, oid: dynamicId, sort: sort === 'time' ? 0 : 2, ps, pn },
    cookie,
    fetchImpl
  }, requestId)
  if (payload.code !== 0) {
    const error = new BiliError('DYNAMIC_COMMENTS_FAILED', `动态评论读取失败：${payload.code} ${payload.message ?? ''}`, {
      details: { code: payload.code, message: payload.message ?? null }
    })
    error.requestId = requestId
    throw error
  }
  const replies = Array.isArray(payload.data?.replies) ? payload.data.replies : []
  const events = []
  let skipped = 0
  for (const raw of replies) {
    try {
      events.push(normalizeComment(raw, {
        oid: dynamicId,
        type,
        traceId,
        kind: 'dynamic'
      }))
    } catch (error) {
      if (error?.code !== 'BAD_COMMENT') throw error
      skipped += 1
    }
  }
  return { ok: true, code: 0, message: 'OK', requestId, data: { events, skipped } }
}
