import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { BiliError, newRequestId, signWbi } from '@fishtank/shared'
import { requestJson } from '../http-client.js'
import { assertBvid } from '../validate.js'

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36'
const DEFAULT_MAX_CHARS = 8000
const DEFAULT_FRAMES = 6
const FRAME_RATIOS = [0.1, 0.25, 0.4, 0.55, 0.7, 0.85]
const SUBTITLE_PREFERENCE = ['zh-CN', 'zh-Hans', 'ai-zh', 'zh', 'ai-en']
const GLM_ENDPOINT = 'https://open.bigmodel.cn/api/paas/v4/chat/completions'
const AGNES_DEFAULT_BASE = 'https://apihub.agnes-ai.com/v1'
const VISION_PROMPT = '这是一段 B 站视频按时间顺序抽取的若干画面。只根据画面描述场景、人物、动作、屏幕上的文字；不要推测剧情。用中文回答，200 字以内。'

function assertPositiveInt(value, name, max) {
  if (!Number.isInteger(value) || value < 1 || (max !== undefined && value > max)) {
    throw new BiliError('BAD_ARGUMENTS', `${name} 必须是 1${max === undefined ? '' : `-${max}`} 的整数：${String(value)}`)
  }
}

function normalizeView(data, bvid) {
  return {
    bvid,
    aid: data?.aid === undefined ? null : String(data.aid),
    cid: data?.cid === undefined ? null : String(data.cid),
    title: String(data?.title ?? '').trim(),
    desc: String(data?.desc ?? '').trim(),
    duration: Number.isFinite(Number(data?.duration)) ? Number(data.duration) : 0,
    pubdate: Number.isFinite(Number(data?.pubdate)) ? Number(data.pubdate) : null,
    pic: String(data?.pic ?? '').trim() || null,
    owner: {
      mid: data?.owner?.mid === undefined ? null : String(data.owner.mid),
      name: String(data?.owner?.name ?? '').trim()
    },
    stat: {
      view: Number.isFinite(Number(data?.stat?.view)) ? Number(data.stat.view) : null,
      like: Number.isFinite(Number(data?.stat?.like)) ? Number(data.stat.like) : null
    },
    pages: Array.isArray(data?.pages) ? data.pages.length : null
  }
}

function pickSubtitle(player, lang) {
  const subtitles = (Array.isArray(player?.subtitle?.subtitles) ? player.subtitle.subtitles : [])
    .filter((item) => String(item?.subtitle_url ?? '').trim() !== '')
  if (subtitles.length === 0) return null
  const wanted = String(lang ?? '').trim()
  if (wanted) {
    const exact = subtitles.find((item) => item.lan === wanted)
    if (exact) return exact
  }
  for (const code of SUBTITLE_PREFERENCE) {
    const found = subtitles.find((item) => item.lan === code)
    if (found) return found
  }
  return subtitles[0] ?? null
}

function subtitleUrl(value) {
  const url = String(value ?? '').trim()
  if (url === '') return ''
  return url.startsWith('//') ? `https:${url}` : url
}

async function readSubtitle({ player, maxChars, lang, cookie, fetchImpl }) {
  const subtitle = pickSubtitle(player, lang)
  if (!subtitle) return { available: false, reason: 'no-subtitle' }
  const url = subtitleUrl(subtitle.subtitle_url)
  if (url === '') return { available: false, reason: 'no-subtitle-url' }
  let payload
  try {
    const response = await fetchImpl(url, {
      headers: { 'user-agent': UA, referer: 'https://www.bilibili.com/', ...(cookie ? { cookie } : {}) },
      signal: AbortSignal.timeout(20000)
    })
    if (!response.ok) return { available: false, reason: `subtitle-http-${response.status}`, lang: subtitle.lan }
    payload = await response.json()
  } catch (error) {
    return { available: false, reason: String(error?.message ?? error).slice(0, 120), lang: subtitle.lan }
  }
  const body = Array.isArray(payload?.body) ? payload.body : []
  let text = ''
  let totalChars = 0
  let truncated = false
  for (const line of body) {
    const content = String(line?.content ?? '').trim()
    if (content === '') continue
    totalChars += content.length
    if (text.length + content.length > maxChars) {
      truncated = true
      continue
    }
    text += `${content}\n`
  }
  return {
    available: text.trim() !== '',
    lang: subtitle.lan,
    lanDoc: subtitle.lan_doc ?? null,
    chars: text.trim().length,
    totalChars,
    truncated,
    text: text.trim()
  }
}

async function readComments({ aid, limit, cookie, fetchImpl }) {
  if (limit <= 0) return []
  try {
    const payload = await requestJson({
      url: 'https://api.bilibili.com/x/v2/reply',
      params: { type: 1, oid: String(aid), sort: 2, ps: limit, pn: 1 },
      cookie,
      fetchImpl
    })
    if (payload?.code !== 0) return []
    return (Array.isArray(payload.data?.replies) ? payload.data.replies : [])
      .map((row) => ({
        text: String(row?.content?.message ?? '').trim(),
        likes: Number.isFinite(Number(row?.like)) ? Number(row.like) : 0,
        uname: String(row?.member?.uname ?? '').trim()
      }))
      .filter((row) => row.text !== '')
      .slice(0, limit)
  } catch {
    return []
  }
}

function streamCandidates(videos) {
  return (Array.isArray(videos) ? videos : [])
    .filter((stream) => String(stream?.codecs ?? '').startsWith('avc'))
    .filter((stream) => {
      try { return /bilivideo\.com$/.test(new URL(stream.baseUrl || stream.base_url).host) } catch { return false }
    })
    .sort((a, b) => {
      const rank = (stream) => stream.id === 64 ? 0 : stream.id === 80 ? 1 : stream.id === 32 ? 2 : 3
      return rank(a) - rank(b)
    })
}

function frameTimes(duration, count) {
  const safeDuration = Number.isFinite(duration) && duration > 0 ? duration : 60
  const times = []
  for (let i = 0; i < count; i += 1) {
    const ratio = FRAME_RATIOS[Math.min(i, FRAME_RATIOS.length - 1)]
    const at = Math.max(0.5, Math.round(safeDuration * ratio * 10) / 10)
    if (!times.includes(at)) times.push(at)
  }
  return times
}

export function extractFrames({ video, videos, count = DEFAULT_FRAMES, bvid, cookie, ffmpeg = 'ffmpeg' } = {}) {
  const candidates = streamCandidates(videos)
  if (candidates.length === 0) return { frames: [], error: 'no-video-stream' }
  const times = frameTimes(video?.duration, count)
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bili-watch-'))
  const headers = `Referer: https://www.bilibili.com/video/${bvid}\r\nUser-Agent: ${UA}\r\n${cookie ? `Cookie: ${cookie}\r\n` : ''}`
  let lastError = null
  for (const stream of candidates) {
    const url = stream.baseUrl || stream.base_url
    const frames = []
    try {
      for (const [index, at] of times.entries()) {
        const file = path.join(dir, `frame-${index}.jpg`)
        execFileSync(ffmpeg, [
          '-hide_banner', '-loglevel', 'error', '-y',
          '-headers', headers,
          '-ss', String(at),
          '-i', url,
          '-frames:v', '1',
          '-vf', 'scale=640:-2',
          '-q:v', '3',
          file
        ], { timeout: 60000, stdio: ['ignore', 'ignore', 'pipe'] })
        frames.push({ at, path: file, base64: fs.readFileSync(file).toString('base64') })
      }
      return { frames, dir }
    } catch (error) {
      lastError = String(error?.stderr ?? error?.message ?? error)
      for (const frame of frames) {
        try { fs.rmSync(frame.path, { force: true }) } catch {}
      }
    }
  }
  try { fs.rmSync(dir, { recursive: true, force: true }) } catch {}
  return { frames: [], error: String(lastError ?? 'frame-extraction-failed').slice(-300) }
}

async function tryVisionProvider({ label, endpoint, key, model, content, timeoutMs, fetchImpl }) {
  if (!key) return { ok: false, label, model, reason: 'no-key' }
  const started = Date.now()
  try {
    const response = await fetchImpl(endpoint, {
      method: 'POST',
      headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
      body: JSON.stringify({ model, max_tokens: 500, messages: [{ role: 'user', content }] }),
      signal: AbortSignal.timeout(timeoutMs)
    })
    const text = await response.text()
    if (!response.ok) {
      return { ok: false, label, model, status: response.status, ms: Date.now() - started, reason: text.slice(0, 160) }
    }
    let payload
    try { payload = JSON.parse(text) } catch {
      return { ok: false, label, model, status: response.status, ms: Date.now() - started, reason: 'non-json' }
    }
    const output = payload?.choices?.[0]?.message?.content
    if (typeof output !== 'string' || output.trim() === '') {
      return { ok: false, label, model, status: response.status, ms: Date.now() - started, reason: 'empty-content' }
    }
    return { ok: true, label, model, ms: Date.now() - started, text: output.trim() }
  } catch (error) {
    return { ok: false, label, model, ms: Date.now() - started, reason: String(error?.message ?? error).slice(0, 160) }
  }
}

function visionContent(frames) {
  const content = [{
    type: 'text',
    text: `${VISION_PROMPT}\n画面时间（秒）：${frames.map((frame) => frame.at).join('、')}`
  }]
  for (const frame of frames) {
    content.push({ type: 'image_url', image_url: { url: `data:image/jpeg;base64,${frame.base64}` } })
  }
  return content
}

function visionResult(result, frames, attempts) {
  return {
    available: true,
    provider: result.label,
    model: result.model,
    latencyMs: result.ms,
    description: result.text,
    frameCount: frames.length,
    frameTimes: frames.map((frame) => frame.at),
    attempts
  }
}

export async function visionAnalyze({ frames = [], env = process.env, fetchImpl = fetch } = {}) {
  if (!Array.isArray(frames) || frames.length === 0) {
    return { available: false, reason: 'no-frames', attempts: [] }
  }
  const attempts = []
  const glmFrames = frames.slice(0, 9)
  const glm = await tryVisionProvider({
    label: 'zhipu',
    endpoint: GLM_ENDPOINT,
    key: env.ZHIPU_API_KEY,
    model: env.ZHIPU_VISION_MODEL || 'glm-4.6v-flash',
    content: visionContent(glmFrames),
    timeoutMs: Number(env.VISION_GLM_TIMEOUT_MS) || 12000,
    fetchImpl
  })
  attempts.push(glm)
  if (glm.ok) return visionResult(glm, glmFrames, attempts)

  const agnesBase = String(env.AGNES_BASE_URL || AGNES_DEFAULT_BASE).replace(/\/+$/, '')
  for (const [model, maxImages] of [['agnes-3.0-flash', 5], ['agnes-2.5-flash', 8]]) {
    const used = frames.slice(0, maxImages)
    const result = await tryVisionProvider({
      label: 'agnes',
      endpoint: `${agnesBase}/chat/completions`,
      key: env.AGNES_API_KEY,
      model,
      content: visionContent(used),
      timeoutMs: Number(env.VISION_AGNES_TIMEOUT_MS) || 20000,
      fetchImpl
    })
    attempts.push(result)
    if (result.ok) return visionResult(result, used, attempts)
  }
  return { available: false, reason: 'all-providers-failed', attempts }
}

async function readPlayer({ video, bvid, cookie, fetchImpl }) {
  try {
    const nav = await requestJson({ url: 'https://api.bilibili.com/x/web-interface/nav', cookie, fetchImpl })
    const images = nav?.data?.wbi_img
    if (images?.img_url && images?.sub_url) {
      const signed = signWbi({ aid: video.aid, cid: video.cid, bvid }, images)
      const payload = await requestJson({
        url: 'https://api.bilibili.com/x/player/wbi/v2',
        params: { aid: signed.aid, cid: signed.cid, bvid: signed.bvid, wts: signed.wts, w_rid: signed.w_rid },
        cookie,
        fetchImpl
      })
      const subtitles = payload?.data?.subtitle?.subtitles
      if (payload?.code === 0 && Array.isArray(subtitles) && subtitles.some((item) => item.subtitle_url)) {
        return payload.data
      }
    }
  } catch {}
  try {
    const payload = await requestJson({
      url: 'https://api.bilibili.com/x/player/v2',
      params: { aid: video.aid, cid: video.cid, bvid },
      cookie,
      fetchImpl
    })
    if (payload?.code === 0) return payload.data
  } catch {}
  return null
}

export async function watchVideo({
  bvid,
  cookie,
  maxChars = DEFAULT_MAX_CHARS,
  commentLimit = 5,
  lang = '',
  visual = false,
  frames = DEFAULT_FRAMES,
  env = process.env,
  fetchImpl = fetch,
  extractFramesImpl = extractFrames,
  visionImpl = visionAnalyze,
  ffmpeg = 'ffmpeg'
} = {}) {
  assertBvid(bvid)
  assertPositiveInt(maxChars, 'maxChars', 30000)
  if (!Number.isInteger(commentLimit) || commentLimit < 0 || commentLimit > 20) {
    throw new BiliError('BAD_ARGUMENTS', `commentLimit 必须是 0-20 的整数：${String(commentLimit)}`)
  }
  assertPositiveInt(frames, 'frames', 9)
  const requestId = newRequestId()
  let viewPayload
  try {
    viewPayload = await requestJson({
      url: 'https://api.bilibili.com/x/web-interface/view',
      params: { bvid },
      cookie,
      fetchImpl
    })
  } catch (error) {
    if (error && typeof error === 'object' && !error.requestId) error.requestId = requestId
    throw error
  }
  if (viewPayload?.code !== 0 || !viewPayload.data) {
    const error = new BiliError('VIDEO_INFO_FAILED', `视频信息失败：${viewPayload?.code ?? 'null'} ${viewPayload?.message ?? ''}`, {
      details: { code: viewPayload?.code ?? null, message: viewPayload?.message ?? null }
    })
    error.requestId = requestId
    throw error
  }
  const video = normalizeView(viewPayload.data, bvid)
  const player = await readPlayer({ video, bvid, cookie, fetchImpl })
  const subtitle = await readSubtitle({ player, maxChars, lang, cookie, fetchImpl })
  const comments = await readComments({ aid: video.aid, limit: commentLimit, cookie, fetchImpl })

  let visualResult = { available: false, reason: visual ? 'not-run' : 'disabled' }
  if (visual && video.cid) {
    try {
      const play = await requestJson({
        url: 'https://api.bilibili.com/x/player/playurl',
        params: { bvid, cid: video.cid, qn: 64, fnval: 16, fourk: 0 },
        cookie,
        fetchImpl
      })
      if (play?.code !== 0) {
        visualResult = { available: false, reason: `playurl-${play?.code ?? 'null'}` }
      } else {
        const extracted = extractFramesImpl({
          video,
          videos: play.data?.dash?.video,
          count: frames,
          bvid,
          cookie,
          ffmpeg
        })
        if (!extracted || !Array.isArray(extracted.frames) || extracted.frames.length === 0) {
          visualResult = { available: false, reason: extracted?.error ?? 'no-frames' }
        } else {
          try {
            visualResult = await visionImpl({ frames: extracted.frames, env, fetchImpl })
          } finally {
            try { fs.rmSync(extracted.dir, { recursive: true, force: true }) } catch {}
          }
        }
      }
    } catch (error) {
      visualResult = { available: false, reason: String(error?.message ?? error).slice(0, 160) }
    }
  }

  return {
    ok: true,
    code: 0,
    message: 'OK',
    requestId,
    data: {
      video,
      subtitle,
      comments,
      visual: visualResult,
      watchedAt: new Date().toISOString()
    }
  }
}
