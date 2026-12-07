const BASE = 'https://cnmeme.wiki/api/v1/public/memes'

function usageOf(summary) {
  const match = /(?:^|\n)\s*用法[：:]?\s*([\s\S]*?)(?=\n\s*(?:来源|出处|背景|其它)|$)/.exec(String(summary ?? ''))
  return match ? match[1].trim() : ''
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
    usage: usageOf(meaning),
    aliases: Array.isArray(row.aliases) ? row.aliases.map(String) : [],
    tags: Array.isArray(row.tags) ? row.tags.map(String) : [],
    keywords: Array.isArray(row.keywords) ? row.keywords.map(String) : [],
    heat: null,
    updatedAt: String(row.updated_at ?? ''),
    source: 'cnmeme',
    url: `https://cnmeme.wiki/m/${encodeURIComponent(String(row.slug ?? term))}`,
    coverUrl: String(row.cover_url ?? '').trim() || null,
    sourceVideo: row.source_video && typeof row.source_video === 'object'
      ? { bvid: String(row.source_video.bvid ?? ''), title: String(row.source_video.title ?? '') }
      : null
  }
}

export function createCnmemeSource({
  fetchImpl = fetch,
  timeoutMs = 15000,
  now = Date.now
} = {}) {
  let pausedUntil = 0
  async function search(term, { limit = 5 } = {}) {
    const query = String(term ?? '').trim()
    if (query === '') return { ok: true, rows: [] }
    if (now() < pausedUntil) return { ok: false, reason: 'rate-limited', retryAfterMs: pausedUntil - now() }
    const url = new URL(BASE)
    url.searchParams.set('q', query)
    url.searchParams.set('limit', String(limit))
    let response
    try {
      response = await fetchImpl(url, {
        headers: { accept: 'application/json', 'user-agent': 'bili-fishtank/0.18' },
        signal: AbortSignal.timeout(timeoutMs)
      })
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
    const rows = (Array.isArray(payload?.items) ? payload.items : []).map(normalize).filter(Boolean)
    return { ok: true, rows }
  }
  return {
    name: 'cnmeme',
    search,
    status: () => ({ paused: now() < pausedUntil, retryAfterMs: Math.max(0, pausedUntil - now()) })
  }
}
