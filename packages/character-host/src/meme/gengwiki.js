const BASE = 'https://api.gengwiki.com/v1'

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
    tags: [],
    heat: Number.isFinite(Number(row.heat)) ? Number(row.heat) : null,
    updatedAt: String(row.updated_at ?? ''),
    source: 'gengwiki',
    url: `https://gengwiki.com/m/${encodeURIComponent(String(row.slug ?? term))}`,
    sourceVideo: null
  }
}

export function createGengWikiSource({
  apiKey = '',
  fetchImpl = fetch,
  timeoutMs = 15000,
  now = Date.now
} = {}) {
  let pausedUntil = 0
  async function search(term, { limit = 5 } = {}) {
    const query = String(term ?? '').trim()
    if (query === '') return { ok: true, rows: [] }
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
    let payload
    try {
      payload = await response.json()
    } catch {
      return { ok: false, reason: 'non-json' }
    }
    const rows = (Array.isArray(payload) ? payload : []).map(normalize).filter(Boolean)
    return { ok: true, rows }
  }
  return {
    name: 'gengwiki',
    search,
    status: () => ({ paused: now() < pausedUntil, retryAfterMs: Math.max(0, pausedUntil - now()) })
  }
}
