import { BiliError, newRequestId } from '@fishtank/shared'
import { UA } from '../http-client.js'

// 2026-12-17：读网页正文（r.jina.ai → markdown，免费无 key）。
const READER_PREFIX = 'https://r.jina.ai/'
const MAX_CHARS = 6000

export async function webRead({ url, maxChars = 2000, fetchImpl = fetch } = {}) {
  const requestId = newRequestId()
  let target
  try {
    target = new URL(String(url ?? '').trim())
  } catch {
    throw new BiliError('BAD_ARGUMENTS', 'url 不合法', { details: { field: 'url' } })
  }
  if (!/^https?:$/.test(target.protocol)) {
    throw new BiliError('BAD_ARGUMENTS', 'url 必须是 http/https 链接', { details: { field: 'url' } })
  }
  const limit = Math.min(MAX_CHARS, Math.max(200, Number(maxChars) || 2000))
  let response
  try {
    response = await fetchImpl(`${READER_PREFIX}${target.href}`, {
      headers: { 'user-agent': UA, accept: 'text/plain' },
      signal: AbortSignal.timeout(20000)
    })
  } catch (error) {
    throw new BiliError('NETWORK', '读取网页失败（网络异常或超时）', { retryable: true, cause: error })
  }
  if (response.status === 429) throw new BiliError('RISK_CONTROL', 'HTTP 429', { retryable: true })
  if (!response.ok) throw new BiliError('HTTP_ERROR', `HTTP ${response.status}`, { retryable: response.status >= 500 })
  const raw = await response.text().catch(() => '')
  const titleMatch = raw.match(/^Title:\s*(.+)$/m)
  const marker = raw.indexOf('Markdown Content:')
  const body = (marker >= 0 ? raw.slice(marker + 'Markdown Content:'.length) : raw).trim()
  const text = body.slice(0, limit)
  if (text === '') {
    const error = new BiliError('EMPTY_CONTENT', '网页没有可读正文')
    error.requestId = requestId
    throw error
  }
  return {
    ok: true,
    code: 0,
    message: 'OK',
    requestId,
    data: { url: target.href, title: titleMatch ? titleMatch[1].trim().slice(0, 120) : '', text }
  }
}
