import QRCode from 'qrcode'
import { BiliError } from '@fishtank/shared'
import { requestJson } from '../http-client.js'

const GENERATE = 'https://passport.bilibili.com/x/passport-login/web/qrcode/generate'
const POLL = 'https://passport.bilibili.com/x/passport-login/web/qrcode/poll'

export async function startQrLogin({ fetchImpl = fetch } = {}) {
  const data = await requestJson({ url: GENERATE, fetchImpl })
  if (data.code !== 0 || !data.data?.url || !data.data?.qrcode_key) {
    throw new BiliError('QR_GENERATE_FAILED', `申请二维码失败: ${data.code} ${data.message ?? ''}`)
  }
  return { url: data.data.url, qrcodeKey: data.data.qrcode_key }
}

export async function renderQrToTerminal(url, stream = process.stdout) {
  const text = await QRCode.toString(url, { type: 'terminal', small: true })
  stream.write(text + '\n')
}

export async function pollQrLogin({ qrcodeKey, fetchImpl = fetch, timeoutMs = 180_000, intervalMs = 1500 }) {
  const started = Date.now()
  let lastError = null
  while (Date.now() - started < timeoutMs) {
    try {
      const response = await fetchImpl(
        `${POLL}?qrcode_key=${encodeURIComponent(qrcodeKey)}`,
        { headers: { 'user-agent': 'Mozilla/5.0' } }
      )
      const payload = await response.json()
      const code = payload?.data?.code
      if (code === 0) {
        const cookies = {}
        for (const raw of response.headers.getSetCookie?.() ?? []) {
          const [pair] = raw.split(';')
          const [name, ...rest] = pair.split('=')
          cookies[name.trim()] = rest.join('=').trim()
        }
        return { done: true, cookies, payload }
      }
      if (code === 86038) return { done: false, expired: true, payload }
    } catch (error) {
      lastError = error
    }
    await new Promise((resolve) => setTimeout(resolve, intervalMs))
  }
  return { done: false, expired: true, error: lastError?.message ?? null }
}
