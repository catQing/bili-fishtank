import QRCode from 'qrcode'
import { setTimeout as delay } from 'node:timers/promises'
import { BiliError } from '@fishtank/shared'
import { requestJson } from '../http-client.js'

const GENERATE = 'https://passport.bilibili.com/x/passport-login/web/qrcode/generate'
const POLL = 'https://passport.bilibili.com/x/passport-login/web/qrcode/poll'

const POLL_HEADERS = {
  'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  referer: 'https://www.bilibili.com/'
}

const isAbortLike = (error) => error?.name === 'TimeoutError' || error?.name === 'AbortError'

const parseSetCookies = (headers) => {
  const cookies = {}
  for (const raw of headers.getSetCookie?.() ?? []) {
    const [pair] = raw.split(';')
    const separator = pair.indexOf('=')
    if (separator <= 0) continue
    cookies[pair.slice(0, separator).trim()] = pair.slice(separator + 1).trim()
  }
  return cookies
}

export async function startQrLogin({ fetchImpl = fetch } = {}) {
  const data = await requestJson({ url: GENERATE, fetchImpl })
  if (data.code !== 0 || !data.data?.url || !data.data?.qrcode_key) {
    throw new BiliError('QR_GENERATE_FAILED', `申请二维码失败: ${data.code} ${data.message ?? ''}`)
  }
  return { url: data.data.url, qrcodeKey: data.data.qrcode_key }
}

export async function renderQrToTerminal(url, stream = process.stdout) {
  if (typeof url !== 'string' || url.trim() === '') {
    throw new BiliError('QR_RENDER_FAILED', '二维码内容不能为空')
  }
  let text
  try {
    text = await QRCode.toString(url, { type: 'terminal', small: true })
  } catch (cause) {
    throw new BiliError('QR_RENDER_FAILED', '生成二维码失败', { cause })
  }
  try {
    await stream.write(text + '\n')
  } catch (cause) {
    throw new BiliError('QR_RENDER_FAILED', '输出二维码失败', { cause })
  }
}

export async function pollQrLogin({
  qrcodeKey,
  fetchImpl = fetch,
  timeoutMs = 180_000,
  intervalMs = 1500,
  signal
} = {}) {
  if (typeof qrcodeKey !== 'string' || qrcodeKey.trim() === '') {
    throw new BiliError('BAD_ARGUMENTS', 'qrcodeKey 必须是非空字符串')
  }
  signal?.throwIfAborted()

  const timeoutResult = (lastCode, error) => ({
    done: false,
    expired: false,
    timedOut: true,
    reason: 'timeout',
    lastCode,
    error
  })
  if (!(timeoutMs > 0)) return timeoutResult(null, null)

  const started = Date.now()
  let lastError = null
  let lastCode = null
  let lastAttemptAborted = false
  let usedPostDeadlineAttempt = false

  while (true) {
    const remaining = timeoutMs - (Date.now() - started)
    if (remaining <= 0) {
      // A timed-out request may have consumed the whole budget; allow one
      // short final attempt so a transient hang can still recover.
      if (usedPostDeadlineAttempt || !lastAttemptAborted) break
      usedPostDeadlineAttempt = true
    }
    const requestSignal = signal
      ? AbortSignal.any([signal, AbortSignal.timeout(Math.max(1, remaining))])
      : AbortSignal.timeout(Math.max(1, remaining))
    try {
      const response = await fetchImpl(
        `${POLL}?qrcode_key=${encodeURIComponent(qrcodeKey)}`,
        { headers: POLL_HEADERS, signal: requestSignal }
      )
      signal?.throwIfAborted()
      if (response.status === 412 || response.status === 429) {
        throw new BiliError('RISK_CONTROL', `HTTP ${response.status}`, { retryable: true })
      }
      if (!response.ok) {
        throw new BiliError('HTTP_ERROR', `HTTP ${response.status}`, {
          retryable: response.status >= 500
        })
      }
      let payload
      try {
        payload = await response.json()
      } catch (cause) {
        throw new BiliError('NON_JSON', '响应不是有效 JSON', { retryable: false, cause })
      }
      lastCode = payload?.data?.code ?? null
      lastAttemptAborted = false
      if (lastCode === 0) {
        const cookies = parseSetCookies(response.headers)
        if (!cookies.SESSDATA || !cookies.bili_jct) {
          return { done: false, expired: false, reason: 'no-cookies', payload }
        }
        return { done: true, cookies, payload }
      }
      if (lastCode === 86038) {
        return { done: false, expired: true, reason: 'expired', payload }
      }
    } catch (error) {
      signal?.throwIfAborted()
      if (error instanceof BiliError) throw error
      lastError = error
      lastAttemptAborted = isAbortLike(error)
    }
    const remainingAfter = timeoutMs - (Date.now() - started)
    if (remainingAfter > 0) {
      await delay(Math.min(intervalMs, remainingAfter), undefined, { signal })
    }
  }
  return timeoutResult(lastCode, lastError?.message ?? null)
}
