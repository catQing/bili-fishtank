import { BiliError, newRequestId } from '@fishtank/shared'
import { requestJson } from '../http-client.js'

function normalizeVideo(raw) {
  if (!raw || typeof raw !== 'object') return null
  const bvid = String(raw.bvid ?? '').trim()
  if (!bvid) return null
  return {
    bvid,
    aid: raw.aid === undefined || raw.aid === null ? null : String(raw.aid),
    title: String(raw.title ?? '').trim(),
    desc: String(raw.desc ?? '').trim(),
    category: String(raw.tname ?? raw.category ?? '').trim(),
    reason: String(raw.rcmd_reason?.content ?? raw.rcmd_reason ?? raw.reason ?? '').trim(),
    owner: {
      mid: raw.owner?.mid === undefined ? null : String(raw.owner.mid),
      name: String(raw.owner?.name ?? '').trim()
    },
    duration: Number.isFinite(Number(raw.duration)) ? Number(raw.duration) : null,
    pubdate: Number.isFinite(Number(raw.pubdate)) ? Number(raw.pubdate) : null,
    view: Number.isFinite(Number(raw.stat?.view)) ? Number(raw.stat.view) : null
  }
}

export async function readPopular({ ps = 20, pn = 1, cookie, fetchImpl = fetch } = {}) {
  if (!Number.isInteger(ps) || ps < 1 || ps > 50) {
    throw new BiliError('BAD_ARGUMENTS', `ps 必须是 1-50 的整数：${String(ps)}`, { details: { field: 'ps' } })
  }
  if (!Number.isInteger(pn) || pn < 1) {
    throw new BiliError('BAD_ARGUMENTS', `pn 必须是大于等于 1 的整数：${String(pn)}`, { details: { field: 'pn' } })
  }
  const requestId = newRequestId()
  let payload
  try {
    payload = await requestJson({
      url: 'https://api.bilibili.com/x/web-interface/popular',
      params: { ps, pn },
      cookie,
      fetchImpl
    })
  } catch (error) {
    if (error && typeof error === 'object' && !error.requestId) error.requestId = requestId
    throw error
  }
  if (payload?.code !== 0) {
    const error = new BiliError('POPULAR_FAILED', `热门视频读取失败：${payload?.code ?? 'null'} ${payload?.message ?? ''}`, {
      details: { code: payload?.code ?? null, message: payload?.message ?? null }
    })
    error.requestId = requestId
    throw error
  }
  const videos = (Array.isArray(payload.data?.list) ? payload.data.list : [])
    .map(normalizeVideo)
    .filter(Boolean)
  return { ok: true, code: 0, message: 'OK', requestId, data: { videos } }
}
