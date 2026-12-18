import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { BiliError, newRequestId, signWbi } from '@fishtank/shared'
import { UA, requestJson } from '../http-client.js'
import { watchVideo, visionAnalyze } from './watch.js'

const execFileP = promisify(execFile)
const GOPEED_URL = process.env.GOPEED_API_URL || 'http://127.0.0.1:9999'
const GOPEED_TOKEN_FILE = process.env.GOPEED_TOKEN_FILE || '/var/lib/gopeed/api-token.txt'
const DEFAULT_MEDIA_DIR = process.env.WHALE_MEDIA_DIR || '/var/lib/dsh/whale-bili/media'
const MAX_DURATION_FOR_DEEP = 1800

function gopeedToken() {
  try { return fs.readFileSync(GOPEED_TOKEN_FILE, 'utf8').trim() } catch { return process.env.GOPEED_TOKEN || '' }
}

async function gopeed(method, urlPath, body, timeoutMs = 30000) {
  const headers = { 'content-type': 'application/json' }
  const token = gopeedToken()
  if (token) headers['x-api-token'] = token
  let response
  try {
    response = await fetch(`${GOPEED_URL}${urlPath}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs)
    })
  } catch (error) {
    throw new BiliError('GOPEED_UNAVAILABLE', `连不上 Gopeed：${String(error?.message ?? error).slice(0, 120)}`, { retryable: true })
  }
  const payload = await response.json().catch(() => null)
  if (!payload || payload.code !== 0) {
    throw new BiliError('GOPEED_ERROR', `Gopeed ${method} ${urlPath} 失败：${payload?.code ?? response.status} ${String(payload?.msg ?? '').slice(0, 120)}`)
  }
  return payload.data
}

export async function downloadWithGopeed({ bvid, timeoutMs = 300000, pollMs = 1500 } = {}) {
  const started = Date.now()
  const url = `https://www.bilibili.com/video/${bvid}`
  const resolved = await gopeed('POST', '/api/v1/resolve', { req: { url } }, 60000)
  const files = Array.isArray(resolved?.res?.files) ? resolved.res.files : []
  if (files.length === 0) throw new BiliError('GOPEED_RESOLVE_EMPTY', 'Gopeed 没解析出文件')
  const file = files.find((item) => /\.mp4$/i.test(String(item?.name ?? ''))) ?? files[0]
  const quality = String(file?.req?.labels?.resolution ?? '')
  const name = String(file?.name || `${bvid}.mp4`)
  const taskId = await gopeed('POST', '/api/v1/tasks', { req: file.req, opts: { name, path: '' } }, 30000)
  let task = null
  for (;;) {
    await new Promise((resolve) => setTimeout(resolve, pollMs))
    task = await gopeed('GET', `/api/v1/tasks/${encodeURIComponent(String(taskId))}`)
    const status = String(task?.status ?? '')
    if (status === 'done') break
    if (status === 'error') throw new BiliError('GOPEED_DOWNLOAD_ERROR', `Gopeed 下载失败：${String(task?.error ?? task?.message ?? 'unknown').slice(0, 120)}`)
    if (Date.now() - started > timeoutMs) throw new BiliError('GOPEED_TIMEOUT', `Gopeed 下载超时（${Math.round(timeoutMs / 1000)}s）`, { retryable: true })
  }
  const dir = String(task?.meta?.opts?.path || '')
  const fileName = String(task?.name || name)
  const filePath = dir ? path.join(dir, fileName) : fileName
  let sizeBytes = 0
  try { sizeBytes = fs.statSync(filePath).size } catch {}
  return { taskId, filePath, sizeBytes, quality, downloadMs: Date.now() - started, mp4File: fileName }
}

async function ffprobeJson(file, ffprobe = 'ffprobe') {
  try {
    const { stdout } = await execFileP(ffprobe, ['-v', 'error', '-show_entries', 'format=duration,size', '-show_entries', 'stream=codec_type,width,height,codec_name', '-of', 'json', file], { timeout: 30000 })
    return JSON.parse(stdout)
  } catch {
    return null
  }
}

async function sceneTimes(file, ffmpeg, limit = 1200) {
  try {
    const { stderr } = await execFileP(ffmpeg, ['-hide_banner', '-skip_frame', 'nokey', '-i', file, '-t', String(limit), '-vf', "scale=320:180,select='gt(scene,0.35)',showinfo", '-an', '-vsync', 'vfr', '-f', 'null', '-'], { timeout: 60000, maxBuffer: 8 * 1024 * 1024 })
    const times = []
    for (const line of String(stderr).split('\n')) {
      const m = line.match(/pts_time:\s*([0-9.]+)/)
      if (m) times.push(Number(m[1]))
    }
    return times.filter((t) => Number.isFinite(t))
  } catch {
    return []
  }
}

function pickFrameTimes(duration, scenes, count = 9) {
  const times = []
  const pushUnique = (t) => {
    if (!Number.isFinite(t) || t < 0 || t >= duration) return
    if (times.some((x) => Math.abs(x - t) < 3)) return
    times.push(Math.round(t * 10) / 10)
  }
  // 3 个场景切换点（均匀取自检测结果）
  if (scenes.length > 0) {
    const picks = Math.min(3, scenes.length)
    for (let i = 0; i < picks; i += 1) pushUnique(scenes[Math.floor(((i + 0.5) * scenes.length) / picks)])
  }
  // 6 个均匀点
  const need = count - times.length
  for (let i = 0; i < need * 2 && times.length < count; i += 1) pushUnique((duration * (i + 0.5)) / (need * 2))
  return times.slice(0, count).sort((a, b) => a - b)
}

async function extractFrames({ file, duration, scenes, dir, ffmpeg = 'ffmpeg' }) {
  const times = pickFrameTimes(duration, scenes, 9)
  const frameDir = path.join(dir, 'frames')
  fs.mkdirSync(frameDir, { recursive: true })
  const shots = []
  for (let i = 0; i < times.length; i += 1) {
    const out = path.join(frameDir, `${String(i + 1).padStart(2, '0')}.jpg`)
    try {
      await execFileP(ffmpeg, ['-y', '-hide_banner', '-loglevel', 'error', '-ss', String(times[i]), '-i', file, '-frames:v', '1', '-vf', 'scale=640:360', '-q:v', '4', out], { timeout: 30000 })
      if (fs.existsSync(out)) shots.push({ at: times[i], file: out, base64: fs.readFileSync(out).toString('base64') })
    } catch {}
  }
  let sheet = null
  if (shots.length > 0) {
    // 用抽出的帧拼 3x3 九宫格
    const first = path.join(frameDir, '01.jpg')
    for (let i = 0; i < shots.length; i += 1) {
      const from = shots[i].file
      const to = path.join(frameDir, `${String(i + 1).padStart(2, '0')}.jpg`)
      if (from !== to) fs.renameSync(from, to)
    }
    sheet = path.join(dir, 'sheet.jpg')
    try {
      await execFileP(ffmpeg, ['-y', '-hide_banner', '-loglevel', 'error', '-framerate', '1', '-i', path.join(frameDir, '%02d.jpg'), '-vf', 'tile=3x3', '-frames:v', '1', '-q:v', '4', sheet], { timeout: 30000 })
      if (!fs.existsSync(sheet)) sheet = null
    } catch { sheet = null }
  }
  return { count: shots.length, times: shots.map((s) => s.at), sheet, frameDir, list: shots }
}

function decodeXml(text) {
  return String(text).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
}

export function parseDanmaku(xml) {
  const rows = []
  const re = /<d p="([^"]*)">([\s\S]*?)<\/d>/g
  let m
  while ((m = re.exec(String(xml ?? ''))) !== null) {
    const parts = String(m[1]).split(',')
    const at = Number(parts[0])
    const text = decodeXml(m[2]).trim()
    if (Number.isFinite(at) && text !== '') rows.push({ at, text })
  }
  return rows
}

export function summarizeDanmaku(rows, duration, { bucketSec = 30, topPerBucket = 4 } = {}) {
  const total = rows.length
  if (total === 0) return { total: 0, buckets: [], top: [] }
  const buckets = new Map()
  const freq = new Map()
  for (const row of rows) {
    const key = Math.floor(row.at / bucketSec)
    if (!buckets.has(key)) buckets.set(key, [])
    buckets.get(key).push(row.text)
    if (row.text.length >= 2 && row.text.length <= 30) freq.set(row.text, (freq.get(row.text) ?? 0) + 1)
  }
  const out = []
  for (const [key, texts] of buckets) {
    const counter = new Map()
    for (const text of texts) counter.set(text, (counter.get(text) ?? 0) + 1)
    const top = [...counter.entries()].sort((a, b) => b[1] - a[1]).slice(0, topPerBucket).map(([text, n]) => ({ text: text.slice(0, 30), n }))
    out.push({ start: key * bucketSec, end: Math.min(duration || (key + 1) * bucketSec, (key + 1) * bucketSec), count: texts.length, top })
  }
  out.sort((a, b) => b.count - a.count)
  const top = [...freq.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([text, n]) => ({ text: text.slice(0, 30), n }))
  return { total, buckets: out.slice(0, 8), top }
}

async function fetchDanmaku({ cid, cookie, fetchImpl = fetch }) {
  if (!cid) return { total: 0, buckets: [], top: [] }
  try {
    const headers = { 'user-agent': UA, referer: 'https://www.bilibili.com/' }
    if (cookie) headers.cookie = cookie
    const response = await fetchImpl(`https://api.bilibili.com/x/v1/dm/list.so?oid=${encodeURIComponent(String(cid))}`, { headers, signal: AbortSignal.timeout(20000) })
    if (!response.ok) return { total: 0, buckets: [], top: [], error: `http-${response.status}` }
    const xml = await response.text()
    return summarizeDanmaku(parseDanmaku(xml), 0)
  } catch (error) {
    return { total: 0, buckets: [], top: [], error: String(error?.message ?? error).slice(0, 80) }
  }
}

async function audioAnalyze({ file, ffmpeg = 'ffmpeg' }) {
  let meanVolume = null
  let maxVolume = null
  let silence = 0
  try {
    const { stderr } = await execFileP(ffmpeg, ['-hide_banner', '-vn', '-i', file, '-af', 'volumedetect', '-f', 'null', '-'], { timeout: 60000, maxBuffer: 4 * 1024 * 1024 })
    const mean = String(stderr).match(/mean_volume:\s*(-?[0-9.]+)\s*dB/)
    const max = String(stderr).match(/max_volume:\s*(-?[0-9.]+)\s*dB/)
    if (mean) meanVolume = Number(mean[1])
    if (max) maxVolume = Number(max[1])
  } catch {}
  try {
    const { stderr } = await execFileP(ffmpeg, ['-hide_banner', '-vn', '-i', file, '-af', 'silencedetect=noise=-35dB:d=1', '-f', 'null', '-'], { timeout: 60000, maxBuffer: 4 * 1024 * 1024 })
    const lines = String(stderr).split('\n')
    for (const line of lines) {
      const m = line.match(/silence_duration:\s*([0-9.]+)/)
      if (m) silence += Number(m[1])
    }
  } catch {}
  return { meanVolume, maxVolume, silenceSec: Math.round(silence * 10) / 10 }
}

async function timedSubtitle({ bvid, cid, cookie, fetchImpl = fetch }) {
  try {
    const player = await requestJson({
      url: 'https://api.bilibili.com/x/player/v2',
      params: { bvid, cid: String(cid) },
      cookie,
      fetchImpl
    })
    const subs = (player?.data?.subtitle?.subtitles ?? []).filter((item) => String(item?.subtitle_url ?? '').trim() !== '')
    if (subs.length === 0) return { available: false, reason: 'no-subtitle' }
    const wanted = subs.find((s) => /zh/i.test(String(s.lan ?? ''))) ?? subs[0]
    const url = String(wanted.subtitle_url).startsWith('//') ? `https:${wanted.subtitle_url}` : String(wanted.subtitle_url)
    const response = await fetchImpl(url, { headers: { 'user-agent': UA, referer: 'https://www.bilibili.com/', ...(cookie ? { cookie } : {}) }, signal: AbortSignal.timeout(20000) })
    if (!response.ok) return { available: false, reason: `subtitle-http-${response.status}` }
    const payload = await response.json()
    const body = Array.isArray(payload?.body) ? payload.body : []
    const lines = []
    for (const line of body) {
      const content = String(line?.content ?? '').trim()
      if (content === '') continue
      const from = Number(line?.from ?? 0)
      const mm = Math.floor(from / 60)
      const ss = Math.floor(from % 60)
      lines.push(`[${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}] ${content}`)
    }
    const text = lines.join('\n').slice(0, 4000)
    return { available: text !== '', lang: wanted.lan ?? null, chars: text.length, text }
  } catch (error) {
    return { available: false, reason: String(error?.message ?? error).slice(0, 80) }
  }
}

export async function watchDeep({
  bvid,
  cookie,
  ffmpeg = 'ffmpeg',
  ffprobe = 'ffprobe',
  mediaDir = DEFAULT_MEDIA_DIR,
  keepVideo = false,
  timeoutMs = 300000,
  maxDurationSec = 0,
  fetchImpl = fetch
} = {}) {
  const requestId = newRequestId()
  if (!/^BV[0-9A-Za-z]{10}$/.test(String(bvid ?? ''))) {
    throw new BiliError('BAD_ARGUMENTS', `bvid 不合法：${String(bvid)}`, { details: { field: 'bvid' } })
  }
  // 1) 基础信息（复用 light watch）
  const base = await watchVideo({ bvid, cookie, visual: false, commentLimit: 10, fetchImpl })
  const video = base.data.video
  const duration = Number(video.duration) || 0
  // 1.5) 时长门：超过 maxDurationSec 直接不看（在下载之前拦截）
  if (Number(maxDurationSec) > 0 && duration > Number(maxDurationSec)) {
    throw new BiliError('VIDEO_TOO_LONG', `视频 ${Math.round(duration / 60)} 分钟超过 ${Math.round(Number(maxDurationSec) / 60)} 分钟，先不看了`, { details: { duration, maxDurationSec: Number(maxDurationSec) } })
  }
  // 2) 下载（Gopeed + bilibili 扩展）
  const download = await downloadWithGopeed({ bvid, timeoutMs })
  const outDir = path.join(mediaDir, 'frames', bvid)
  fs.mkdirSync(outDir, { recursive: true })
  try {
    // 3) 探测
    const probe = await ffprobeJson(download.filePath, ffprobe)
    const streams = Array.isArray(probe?.streams) ? probe.streams : []
    const videoStream = streams.find((s) => s.codec_type === 'video')
    const hasAudio = streams.some((s) => s.codec_type === 'audio')
    const realDuration = Number(probe?.format?.duration) || duration
    // 4) 字幕带时间戳
    const subtitle = await timedSubtitle({ bvid, cid: video.cid, cookie, fetchImpl })
    // 5) 弹幕
    const danmaku = await fetchDanmaku({ cid: video.cid, cookie, fetchImpl })
    // 6) 抽帧 + 九宫格
    const scenes = realDuration <= MAX_DURATION_FOR_DEEP ? await sceneTimes(download.filePath, ffmpeg) : []
    const frames = await extractFrames({ file: download.filePath, duration: realDuration, scenes, dir: outDir, ffmpeg })
    // 7) 画面理解（九宫格同源帧 → 视觉模型）
    let visual = { available: false, reason: 'no-frames' }
    if (frames.count > 0) {
      try {
        visual = await visionAnalyze({ frames: frames.list, fetchImpl })
      } catch (error) {
        visual = { available: false, reason: String(error?.message ?? error).slice(0, 80) }
      }
    }
    // 8) 音频结构
    const audio = hasAudio ? await audioAnalyze({ file: download.filePath, ffmpeg }) : { meanVolume: null, maxVolume: null, silenceSec: 0 }
    return {
      ok: true,
      code: 0,
      message: 'OK',
      requestId,
      data: {
        mode: 'deep',
        video,
        subtitle: subtitle.available ? subtitle : base.data.subtitle,
        comments: base.data.comments,
        danmaku: { ...danmaku, duration: realDuration },
        visual,
        audio,
        frames: { count: frames.count, times: frames.times, sheet: frames.sheet, frameDir: frames.frameDir },
        media: {
          width: videoStream?.width ?? null,
          height: videoStream?.height ?? null,
          duration: realDuration,
          hasAudio
        },
        download: { sizeBytes: download.sizeBytes, downloadMs: download.downloadMs, quality: download.quality }
      }
    }
  } finally {
    if (!keepVideo) {
      try { fs.rmSync(download.filePath, { force: true }) } catch {}
    }
  }
}
