import { BiliError, newRequestId, newTraceId } from '@fishtank/shared'
import { requestJson } from '../http-client.js'
import { normalizeComment } from '../normalize.js'

const isNonEmpty = (value) =>
  (typeof value === 'string' && value.trim() !== '') ||
  (typeof value === 'number' && Number.isFinite(value))

function assertReadOptions({ oid, root, type, ps, pn }) {
  if (!isNonEmpty(oid)) {
    throw new BiliError('BAD_ARGUMENTS', `oid 必须非空：${String(oid)}`)
  }
  if (!isNonEmpty(root)) {
    throw new BiliError('BAD_ARGUMENTS', `root 必须非空：${String(root)}`)
  }
  if (!Number.isInteger(type)) {
    throw new BiliError('BAD_ARGUMENTS', `type 必须是整数：${String(type)}`)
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

export async function readThread({ oid, root, type = 1, bvid, pn = 1, ps = 20, cookie, fetchImpl = fetch }) {
  assertReadOptions({ oid, root, type, ps, pn })
  const requestId = newRequestId()
  const traceId = newTraceId()
  const payload = await requestWithRequestId({
    url: 'https://api.bilibili.com/x/v2/reply/reply',
    params: { type, oid, root, pn, ps },
    cookie,
    fetchImpl
  }, requestId)
  if (payload.code !== 0) {
    const error = new BiliError('THREAD_FAILED', `楼中楼读取失败：${payload.code} ${payload.message ?? ''}`, {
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
        oid,
        bvid,
        type,
        traceId,
        kind: type === 1 ? 'video' : 'dynamic'
      }))
    } catch (error) {
      if (error?.code !== 'BAD_COMMENT') throw error
      skipped += 1
    }
  }
  return { ok: true, code: 0, message: 'OK', requestId, data: { events, skipped } }
}
