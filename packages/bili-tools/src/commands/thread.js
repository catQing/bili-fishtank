import { BiliError, newRequestId, newTraceId } from '@fishtank/shared'
import { normalizeReplies, requestWithRequestId } from './read-utils.js'
import { assertAllowedValue, assertBvid, assertPagination, requirePositiveId } from '../validate.js'

const THREAD_TYPES = new Set([1, 11, 17])

export async function readThread({ oid, root, type = 1, bvid, pn = 1, ps = 20, cookie, fetchImpl = fetch }) {
  const normalizedOid = requirePositiveId(oid, 'oid')
  const normalizedRoot = requirePositiveId(root, 'root')
  assertAllowedValue(type, 'type', THREAD_TYPES)
  assertBvid(bvid)
  assertPagination({ ps, pn })
  const requestId = newRequestId()
  const traceId = newTraceId()
  const payload = await requestWithRequestId({
    url: 'https://api.bilibili.com/x/v2/reply/reply',
    params: { type, oid: normalizedOid, root: normalizedRoot, pn, ps },
    cookie,
    fetchImpl
  }, requestId)
  if (payload?.code !== 0) {
    const error = new BiliError('THREAD_FAILED', `楼中楼读取失败：${payload?.code ?? 'null'} ${payload?.message ?? ''}`, {
      details: { code: payload?.code ?? null, message: payload?.message ?? null }
    })
    error.requestId = requestId
    throw error
  }
  const replies = Array.isArray(payload.data?.replies) ? payload.data.replies : []
  const { events, skipped } = normalizeReplies(replies, {
    oid: normalizedOid,
    bvid,
    type,
    traceId,
    kind: type === 1 ? 'video' : 'dynamic'
  })
  return { ok: true, code: 0, message: 'OK', requestId, data: { events, skipped } }
}
