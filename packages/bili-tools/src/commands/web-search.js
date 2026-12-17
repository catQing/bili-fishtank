import { BiliError, newRequestId } from '@fishtank/shared'
import { UA } from '../http-client.js'

// 2026-12-17：免费 web_search（Bing 网页抓取，无需 API key）。
// 输出 { ok, data: { query, results: [{ title, url, snippet }] } }。
const SEARCH_URL = 'https://www.bing.com/search'
const MAX_LIMIT = 10
const MAX_QUERY = 200

function decodeBingUrl(href) {
  const raw = String(href ?? '').replace(/&amp;/g, '&')
  try {
    const url = new URL(raw, 'https://www.bing.com')
    if (/(^|\.)bing\.com$/i.test(url.hostname) && url.pathname.startsWith('/ck/a')) {
      const u = url.searchParams.get('u') ?? ''
      if (u.startsWith('a1')) {
        const b64 = u.slice(2).replace(/-/g, '+').replace(/_/g, '/')
        const pad = b64.length % 4 === 0 ? '' : '='.repeat(4 - (b64.length % 4))
        const decoded = Buffer.from(b64 + pad, 'base64').toString('utf8')
        if (/^https?:\/\//i.test(decoded)) return decoded
      }
    }
    if (/^https?:\/\//i.test(raw)) return raw
  } catch {}
  return null
}

function stripTags(html) {
  return String(html ?? '')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function parseBingResults(html, { limit = 5 } = {}) {
  const results = []
  const seen = new Set()
  const blocks = String(html ?? '').split(/<li[^>]*class="[^"]*b_algo[^"]*"[^>]*>/i).slice(1)
  for (const block of blocks) {
    if (results.length >= limit) break
    const head = block.match(/<h2[^>]*>\s*<a[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/i)
    if (!head) continue
    const url = decodeBingUrl(head[1])
    if (!url || seen.has(url)) continue
    const title = stripTags(head[2])
    if (title === '') continue
    const p = block.match(/<p[^>]*>([\s\S]*?)<\/p>/i)
    const snippet = stripTags(p ? p[1] : '').slice(0, 160)
    seen.add(url)
    results.push({ title: title.slice(0, 120), url, snippet })
  }
  return results
}

export async function webSearch({ query, limit = 5, fetchImpl = fetch } = {}) {
  const requestId = newRequestId()
  const q = String(query ?? '').trim()
  if (q === '') {
    throw new BiliError('BAD_ARGUMENTS', 'query 不能为空', { details: { field: 'query' } })
  }
  if (q.length > MAX_QUERY) {
    throw new BiliError('BAD_ARGUMENTS', `query 不能超过 ${MAX_QUERY} 字`, { details: { field: 'query' } })
  }
  const n = Math.min(MAX_LIMIT, Math.max(1, Number(limit) || 5))
  const url = `${SEARCH_URL}?q=${encodeURIComponent(q)}&setlang=zh-Hans&count=${n}`
  let response
  try {
    response = await fetchImpl(url, {
      headers: {
        'user-agent': UA,
        accept: 'text/html,application/xhtml+xml',
        'accept-language': 'zh-CN,zh;q=0.9,en;q=0.6'
      },
      signal: AbortSignal.timeout(15000)
    })
  } catch (error) {
    throw new BiliError('NETWORK', '搜索请求失败（网络异常或超时）', { retryable: true, cause: error })
  }
  if (response.status === 412 || response.status === 429) {
    throw new BiliError('RISK_CONTROL', `HTTP ${response.status}`, { retryable: true })
  }
  if (!response.ok) {
    throw new BiliError('HTTP_ERROR', `HTTP ${response.status}`, { retryable: response.status >= 500 })
  }
  const html = await response.text().catch(() => '')
  const results = parseBingResults(html, { limit: n })
  if (results.length === 0) {
    const error = new BiliError('SEARCH_FAILED', '没有解析到搜索结果（可能被反爬拦截或页面改版）')
    error.requestId = requestId
    throw error
  }
  return { ok: true, code: 0, message: 'OK', requestId, data: { query: q, results } }
}
