const BASE = 'https://api.gengwiki.com/v1'
const STOP_WORDS = new Set([
  '你好', '您好', '在吗', '晚安', '早安', '谢谢', '好的', '可以', '不是', '没有', '什么', '怎么',
  '知道', '觉得', '现在', '今天', '明天', '昨天', '我们', '你们', '他们', '她们', '这个', '那个',
  '还是', '就是', '因为', '所以', '但是', '如果', '真的', '喜欢', '一个', '一下', '有点', '感觉',
  '时候', '自己', '东西', '事情', '问题', '然后', '已经', '可能', '应该', '需要', '看到', '听到'
])

export function memeCandidates(text) {
  const value = String(text ?? '')
  const runs = value.match(/\p{Script=Han}{2,}/gu) ?? []
  const tokens = []
  for (const run of runs) {
    for (let size = 2; size <= Math.min(4, run.length); size += 1) {
      for (let i = 0; i + size <= run.length; i += 1) {
        const token = run.slice(i, i + size)
        if (!STOP_WORDS.has(token)) tokens.push(token)
      }
    }
  }
  return [...new Set(tokens)].slice(0, 12)
}

function normalize(row) {
  if (!row || typeof row !== 'object') return null
  const term = String(row.title ?? row.slug ?? '').trim()
  const meaning = String(row.summary ?? '').trim()
  if (term === '' || meaning === '') return null
  return {
    term,
    slug: String(row.slug ?? term),
    meaning,
    usage: String(row.usage_scenario ?? '').trim(),
    aliases: Array.isArray(row.aliases) ? row.aliases.map(String) : [],
    heat: Number.isFinite(Number(row.heat)) ? Number(row.heat) : null
  }
}

export function createGengWiki({
  apiKey = '',
  fetchImpl = fetch,
  ttlMs = 6 * 3600 * 1000,
  timeoutMs = 15000,
  now = Date.now
} = {}) {
  const cache = new Map()
  let pausedUntil = 0

  async function request(query, limit) {
    if (now() < pausedUntil) return { ok: false, reason: 'rate-limited', retryAfterMs: pausedUntil - now() }
    const url = new URL(`${BASE}/memes/search`)
    url.searchParams.set('q', query)
    url.searchParams.set('limit', String(limit))
    const headers = { accept: 'application/json' }
    if (apiKey) headers.authorization = `Bearer ${apiKey}`
    let response
    try {
      response = await fetchImpl(url, { headers, signal: AbortSignal.timeout(timeoutMs) })
    } catch (error) {
      return { ok: false, reason: `network: ${String(error?.message ?? error).slice(0, 120)}` }
    }
    if (response.status === 429) {
      const retryAfter = Number(response.headers?.get?.('retry-after') ?? 0)
      pausedUntil = now() + Math.max(1000, (Number.isFinite(retryAfter) ? retryAfter : 60) * 1000)
      return { ok: false, reason: 'rate-limited', retryAfterMs: pausedUntil - now() }
    }
    if (!response.ok) return { ok: false, reason: `http-${response.status}` }
    let rows
    try {
      rows = await response.json()
    } catch {
      return { ok: false, reason: 'non-json' }
    }
    return { ok: true, rows: Array.isArray(rows) ? rows : [] }
  }

  async function lookupText(text, { limit = 5, maxCandidates = 4 } = {}) {
    const value = String(text ?? '').trim()
    if (value === '') return null
    const cached = cache.get(value)
    if (cached && now() - cached.at < ttlMs) return cached.row
    const queries = [value, ...memeCandidates(value)].slice(0, maxCandidates + 1)
    const seen = new Set()
    for (const query of queries) {
      if (seen.has(query)) continue
      seen.add(query)
      const result = await request(query, limit)
      if (!result.ok) {
        if (result.reason === 'rate-limited') return null
        continue
      }
      for (const raw of result.rows) {
        const row = normalize(raw)
        if (!row) continue
        if (!value.includes(row.term) && !row.aliases.some((alias) => value.includes(alias))) continue
        cache.set(value, { at: now(), row })
        return row
      }
    }
    cache.set(value, { at: now(), row: null })
    return null
  }

  return {
    lookupText,
    status: () => ({ paused: now() < pausedUntil, retryAfterMs: Math.max(0, pausedUntil - now()) })
  }
}
