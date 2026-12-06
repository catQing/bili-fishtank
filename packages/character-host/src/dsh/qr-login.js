import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import QRCode from 'qrcode'

const GENERATE = 'https://passport.bilibili.com/x/passport-login/web/qrcode/generate'
const POLL = 'https://passport.bilibili.com/x/passport-login/web/qrcode/poll'
const NAV = 'https://api.bilibili.com/x/web-interface/nav'
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'

export function credentialPath(file = process.env.BILI_CRED_PATH) {
  return file || path.join(os.homedir(), '.bili-ai', 'credentials.json')
}

export function readCredentials(file = credentialPath()) {
  try {
    const raw = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^﻿/, ''))
    if (!raw || typeof raw !== 'object') return null
    return {
      sessdata: String(raw.sessdata ?? '').trim(),
      bili_jct: String(raw.bili_jct ?? '').trim(),
      buvid3: String(raw.buvid3 ?? '').trim(),
      dede_user_id: String(raw.dede_user_id ?? raw.DedeUserID ?? '').trim()
    }
  } catch {
    return null
  }
}

function cookieHeader(cred) {
  return [
    `SESSDATA=${cred.sessdata}`,
    `bili_jct=${cred.bili_jct}`,
    cred.buvid3 ? `buvid3=${cred.buvid3}` : '',
    cred.dede_user_id ? `DedeUserID=${cred.dede_user_id}` : ''
  ].filter(Boolean).join('; ')
}

export function writeCredentials(cookies, file = credentialPath()) {
  if (!cookies?.SESSDATA || !cookies?.bili_jct) return false
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, JSON.stringify({
    sessdata: cookies.SESSDATA,
    bili_jct: cookies.bili_jct,
    buvid3: cookies.buvid3 ?? '',
    dede_user_id: cookies.DedeUserID ?? ''
  }, null, 2), { mode: 0o600 })
  return true
}

function parseSetCookies(headers) {
  const cookies = {}
  for (const raw of headers.getSetCookie?.() ?? []) {
    const [pair] = raw.split(';')
    const separator = pair.indexOf('=')
    if (separator <= 0) continue
    cookies[pair.slice(0, separator).trim()] = pair.slice(separator + 1).trim()
  }
  return cookies
}

export async function createQr({ fetchImpl = fetch } = {}) {
  const response = await fetchImpl(GENERATE, { headers: { 'user-agent': UA, referer: 'https://www.bilibili.com/' } })
  if (!response.ok) throw new Error(`二维码生成失败：HTTP ${response.status}`)
  const payload = await response.json()
  if (payload?.code !== 0 || !payload.data?.url || !payload.data?.qrcode_key) {
    throw new Error(`二维码生成失败：${payload?.code ?? 'null'} ${payload?.message ?? ''}`)
  }
  const dataUrl = await QRCode.toDataURL(payload.data.url, { margin: 1, width: 320 })
  return {
    url: payload.data.url,
    qrcodeKey: payload.data.qrcode_key,
    dataUrl,
    expiresAt: Date.now() + 180000
  }
}

export async function pollQr(qrcodeKey, { fetchImpl = fetch, file } = {}) {
  if (typeof qrcodeKey !== 'string' || qrcodeKey.trim() === '') throw new Error('qrcodeKey 不能为空')
  const response = await fetchImpl(`${POLL}?qrcode_key=${encodeURIComponent(qrcodeKey)}`, {
    headers: { 'user-agent': UA, referer: 'https://www.bilibili.com/' }
  })
  if (response.status === 412 || response.status === 429) throw new Error(`HTTP ${response.status}`)
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  const payload = await response.json()
  const code = payload?.data?.code
  if (code === 0) {
    const cookies = parseSetCookies(response.headers)
    if (!writeCredentials(cookies, file)) return { status: 'no-cookies' }
    return { status: 'success', mid: cookies.DedeUserID ?? '' }
  }
  if (code === 86038) return { status: 'expired' }
  if (code === 86090) return { status: 'scanned' }
  if (code === 86101) return { status: 'waiting' }
  return { status: 'pending', code: code ?? null, message: payload?.message ?? '' }
}

export async function authStatus({ fetchImpl = fetch, file } = {}) {
  const cred = readCredentials(file)
  if (!cred?.sessdata || !cred?.bili_jct) return { loggedIn: false }
  const response = await fetchImpl(NAV, {
    headers: { 'user-agent': UA, referer: 'https://www.bilibili.com/', cookie: cookieHeader(cred) }
  })
  if (!response.ok) throw new Error(`登录状态查询失败：HTTP ${response.status}`)
  const payload = await response.json()
  const data = payload?.data ?? {}
  if (payload?.code !== 0 || !data.isLogin) {
    return { loggedIn: false, code: payload?.code ?? null, message: payload?.message ?? '' }
  }
  return {
    loggedIn: true,
    mid: data.mid,
    uname: data.uname,
    level: data.level_info?.current_level ?? null,
    hasCookie: true
  }
}
