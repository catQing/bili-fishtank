import QRCode from 'qrcode'
import { setTimeout as delay } from 'node:timers/promises'
import { BiliError } from '@fishtank/shared'
import { requestJson, UA } from '../http-client.js'
import { throwIfRisk } from '../risk.js'

const GENERATE = 'https://passport.bilibili.com/x/passport-login/web/qrcode/generate'
const POLL = 'https://passport.bilibili.com/x/passport-login/web/qrcode/poll'

const POLL_HEADERS = {
  'user-agent': UA,
  referer: 'https://www.bilibili.com/'
}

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

const writeChunk = (stream, chunk) => new Promise((resolve, reject) => {
  let settled = false
  const finish = (error) => {
    if (settled) return
    settled = true
    if (error) reject(error)
    else resolve()
  }
  const onError = (error) => finish(error)
  if (typeof stream.once === 'function') stream.once('error', onError)
  try {
    stream.write(chunk, (error) => {
      if (error) {
        // Writable emits 'error' after this callback; detach on the next tick
        // so that event is still handled instead of becoming unhandled.
        setImmediate(() => stream.off?.('error', onError))
        finish(error)
      } else {
        stream.off?.('error', onError)
        finish()
      }
    })
  } catch (error) {
    stream.off?.('error', onError)
    finish(error)
  }
})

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
    await writeChunk(stream, text + '\n')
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

  while (true) {
    const remaining = timeoutMs - (Date.now() - started)
    if (remaining <= 0) break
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
      throwIfRisk(payload)
      lastCode = payload?.data?.code ?? null
      if (lastCode === 0) {
        const cookies = parseSetCookies(response.headers)
        if (!cookies.SESSDATA || !cookies.bili_jct) {
          return { done: false, expired: false, reason: 'no-cookies', payload }
        }
        return { done: true, reason: 'success', cookies, payload }
      }
      if (lastCode === 86038) {
        return { done: false, expired: true, reason: 'expired', payload }
      }
    } catch (error) {
      signal?.throwIfAborted()
      if (
        error instanceof BiliError &&
        (error.code === 'RISK_CONTROL' || error.code === 'NON_JSON' || error.retryable === false)
      ) {
        throw error
      }
      lastError = error
    }
    const remainingAfter = timeoutMs - (Date.now() - started)
    if (remainingAfter > 0) {
      await delay(Math.min(intervalMs, remainingAfter), undefined, { signal })
    }
  }
  return timeoutResult(lastCode, lastError?.message ?? null)
}
