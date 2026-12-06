import { BiliError, newRequestId, newTraceId } from '@fishtank/shared'
import { normalizeReplies, requestWithRequestId } from './read-utils.js'
import { assertAllowedValue, assertPagination, requirePositiveId } from '../validate.js'

const DYNAMIC_TYPES = new Set([11, 17])
const SORTS = new Set(['hot', 'time'])

export async function readDynamicComments({ dynamicId, type = 11, sort = 'hot', ps = 20, pn = 1, cookie, fetchImpl = fetch }) {
  const normalizedDynamicId = requirePositiveId(dynamicId, 'dynamicId')
  assertAllowedValue(type, 'type', DYNAMIC_TYPES)
  assertAllowedValue(sort, 'sort', SORTS)
  assertPagination({ ps, pn })
  const requestId = newRequestId()
  const traceId = newTraceId()
  const payload = await requestWithRequestId({
    url: 'https://api.bilibili.com/x/v2/reply',
    params: { type, oid: normalizedDynamicId, sort: sort === 'time' ? 0 : 2, ps, pn },
    cookie,
    fetchImpl
  }, requestId)
  if (payload?.code !== 0) {
    const error = new BiliError('DYNAMIC_COMMENTS_FAILED', `动态评论读取失败：${payload?.code ?? 'null'} ${payload?.message ?? ''}`, {
      details: { code: payload?.code ?? null, message: payload?.message ?? null }
    })
    error.requestId = requestId
    throw error
  }
  const replies = Array.isArray(payload.data?.replies) ? payload.data.replies : []
  const { events, skipped } = normalizeReplies(replies, {
    oid: normalizedDynamicId,
    type,
    traceId,
    kind: 'dynamic'
  })
  return { ok: true, code: 0, message: 'OK', requestId, data: { events, skipped } }
}
