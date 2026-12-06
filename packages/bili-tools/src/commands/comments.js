import { BiliError, newRequestId, newTraceId } from '@fishtank/shared'
import { requestJson } from '../http-client.js'
import { normalizeComment } from '../normalize.js'

export async function readVideoComments({ bvid, sort = 'hot', ps = 30, pn = 1, cookie, fetchImpl = fetch }) {
  const requestId = newRequestId()
  const traceId = newTraceId()
  const view = await requestJson({
    url: 'https://api.bilibili.com/x/web-interface/view',
    params: { bvid },
    cookie,
    fetchImpl
  })
  if (view.code !== 0 || !view.data?.aid) {
    const error = new BiliError('VIDEO_INFO_FAILED', `视频信息失败：${view.code} ${view.message ?? ''}`, {
      details: { code: view.code, message: view.message ?? null }
    })
    error.requestId = requestId
    throw error
  }
  const aid = String(view.data.aid)
  let reply
  try {
    reply = await requestJson({
      url: 'https://api.bilibili.com/x/v2/reply',
      params: { type: 1, oid: aid, sort: sort === 'time' ? 0 : 2, ps, pn },
      cookie,
      fetchImpl
    })
  } catch (cause) {
    if (cause?.code !== 'RISK_CONTROL') throw cause
    const error = new BiliError('COMMENTS_FAILED', `评论读取失败（风控）：${cause.message}`, {
      retryable: cause.retryable,
      details: { code: cause.details?.code ?? null, risk: true },
      cause
    })
    error.requestId = requestId
    throw error
  }
  if (reply.code !== 0) {
    const error = new BiliError('COMMENTS_FAILED', `评论读取失败：${reply.code} ${reply.message ?? ''}`, {
      details: { code: reply.code, message: reply.message ?? null }
    })
    error.requestId = requestId
    throw error
  }
  const events = (reply.data?.replies ?? []).map((raw) =>
    normalizeComment(raw, { oid: aid, bvid, type: 1, traceId })
  )
  return { ok: true, code: 0, message: 'OK', requestId, data: { aid, events } }
}
