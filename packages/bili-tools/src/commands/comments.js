import { BiliError, newRequestId, newTraceId } from '@fishtank/shared'
import { requestJson } from '../http-client.js'
import { normalizeComment } from '../normalize.js'
import { assertBvid } from '../validate.js'

const SORTS = new Set(['hot', 'time'])

function assertReadOptions({ sort, ps, pn }) {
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

export async function readVideoComments({ bvid, sort = 'hot', ps = 30, pn = 1, cookie, fetchImpl = fetch }) {
  assertReadOptions({ sort, ps, pn })
  assertBvid(bvid)
  const requestId = newRequestId()
  const traceId = newTraceId()
  const view = await requestWithRequestId({
    url: 'https://api.bilibili.com/x/web-interface/view',
    params: { bvid },
    cookie,
    fetchImpl
  }, requestId)
  if (view.code !== 0 || !view.data?.aid) {
    const error = new BiliError('VIDEO_INFO_FAILED', `视频信息失败：${view.code} ${view.message ?? ''}`, {
      details: { code: view.code, message: view.message ?? null }
    })
    error.requestId = requestId
    throw error
  }
  const aid = String(view.data.aid)
  const reply = await requestWithRequestId({
    url: 'https://api.bilibili.com/x/v2/reply',
    params: { type: 1, oid: aid, sort: sort === 'time' ? 0 : 2, ps, pn },
    cookie,
    fetchImpl
  }, requestId)
  if (reply.code !== 0) {
    const error = new BiliError('COMMENTS_FAILED', `评论读取失败：${reply.code} ${reply.message ?? ''}`, {
      details: { code: reply.code, message: reply.message ?? null }
    })
    error.requestId = requestId
    throw error
  }
  const replies = Array.isArray(reply.data?.replies) ? reply.data.replies : []
  const events = []
  let skipped = 0
  for (const raw of replies) {
    try {
      events.push(normalizeComment(raw, { oid: aid, bvid, type: 1, traceId, kind: 'video' }))
    } catch (error) {
      if (error?.code !== 'BAD_COMMENT') throw error
      skipped += 1
    }
  }
  return { ok: true, code: 0, message: 'OK', requestId, data: { aid, events, skipped } }
}
