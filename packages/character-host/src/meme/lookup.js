import { memeCandidates } from './candidates.js'
import { memeNoteFor } from './notes.js'

const DEFAULT_TTL_MS = 6 * 3600 * 1000
const NULL_TTL_MS = 10 * 60 * 1000

function unique(values) {
  return [...new Set((values ?? []).map((value) => String(value).trim()).filter(Boolean))]
}

function relevance(row, text) {
  const value = String(text ?? '')
  if (value === '') return null
  if (value.includes(row.term)) return 'term'
  if ((row.aliases ?? []).some((alias) => value.includes(alias))) return 'alias'
  if ((row.keywords ?? []).some((keyword) => value.includes(keyword))) return 'keyword'
  return null
}

const MATCH_RANK = { term: 5, alias: 4, keyword: 3, vector: 2, fuzzy: 1 }

function score(row, matchedBy) {
  if (matchedBy === 'fuzzy') {
    // 近音/错字命中：差一个字，可信度低于字面命中
    const sourceBonus = (row.sources?.length ?? 1) * 10
    return 25 + sourceBonus + Math.min(20, Number(row.heat ?? 0) / 1000) + Math.min(20, Number(row.usedCount ?? 0) * 2)
  }
  if (matchedBy === 'vector') {
    // 语义命中：字面没对上，但向量相似；分数落在 keyword 档附近
    const sim = Math.max(0, Math.min(1, Number(row.similarity ?? 0)))
    const sourceBonus = (row.sources?.length ?? 1) * 10
    return 40 + sim * 40 + sourceBonus + Math.min(20, Number(row.heat ?? 0) / 1000)
  }
  const base = matchedBy === 'term' ? 100 : matchedBy === 'alias' ? 60 : 30
  const sourceBonus = (row.sources?.length ?? 1) * 20
  const heat = Number(row.heat ?? 0) / 1000
  // 反馈加分：被用过越多的梗排序越靠前（最多 +20）
  const used = Math.min(20, Number(row.usedCount ?? 0) * 2)
  return base + sourceBonus + heat + used
}

function mergeRows(rows) {
  const merged = new Map()
  for (const { row, matchedBy } of rows) {
    const key = row.term.toLowerCase()
    const existing = merged.get(key)
    if (!existing) {
      merged.set(key, {
        ...row,
        matchedBy,
        sources: [row.source],
        urls: row.url ? [row.url] : [],
        aliases: unique(row.aliases),
        tags: unique(row.tags),
        keywords: unique(row.keywords)
      })
      continue
    }
    const sources = unique([...existing.sources, row.source])
    const aliases = unique([...existing.aliases, ...(row.aliases ?? [])])
    const tags = unique([...existing.tags, ...(row.tags ?? [])])
    const keywords = unique([...existing.keywords, ...(row.keywords ?? [])])
    const shorter = (a, b) => {
      const first = String(a ?? '').trim()
      const second = String(b ?? '').trim()
      if (first === '') return second
      if (second === '') return first
      return second.length < first.length ? second : first
    }
    const meaning = shorter(existing.meaning, row.meaning)
    const usage = shorter(existing.usage, row.usage)
    const updatedAt = String(row.updatedAt ?? '') > String(existing.updatedAt ?? '') ? row.updatedAt : existing.updatedAt
    const heat = Math.max(Number(existing.heat ?? 0), Number(row.heat ?? 0)) || null
    merged.set(key, {
      ...existing,
      ...row,
      meaning,
      usage,
      updatedAt,
      heat,
      matchedBy: (MATCH_RANK[matchedBy] ?? 0) > (MATCH_RANK[existing.matchedBy] ?? 0) ? matchedBy : existing.matchedBy,
      sources,
      urls: unique([...existing.urls, ...(row.url ? [row.url] : [])]),
      aliases,
      tags,
      keywords,
      sourceVideo: row.sourceVideo ?? existing.sourceVideo ?? null
    })
  }
  return [...merged.values()].sort((a, b) => score(b, b.matchedBy) - score(a, a.matchedBy))
}

export function createMemeLookup({
  sources = [],
  vectorSearch = null,
  fuzzySearch = null,
  ttlMs = DEFAULT_TTL_MS,
  maxCandidates = 3,
  queryLimit = 5,
  now = Date.now
} = {}) {
  const textCache = new Map()
  const queryCache = new Map()

  async function searchOne(source, query) {
    const key = `${source.name}:${query}`
    const cached = queryCache.get(key)
    if (cached && now() - cached.at < ttlMs) return cached.result
    const result = await source.search(query, { limit: queryLimit })
    queryCache.set(key, { at: now(), result })
    return result
  }

  async function lookupText(text, { vector = true } = {}) {
    const value = String(text ?? '').trim()
    if (value === '') return null
    const useVector = vector === true && typeof vectorSearch === 'function'
    const useFuzzy = vector === true && typeof fuzzySearch === 'function'
    if (sources.length === 0 && !useVector && !useFuzzy) return null
    const useCache = vector !== false
    const cached = useCache ? textCache.get(value) : null
    if (cached) {
      const ttl = cached.row ? ttlMs : NULL_TTL_MS
      if (now() - cached.at < ttl) return cached.row
    }
    const candidates = memeCandidates(value, { limit: maxCandidates })
    const queries = [...new Set([value, ...candidates])].slice(0, maxCandidates + 1)
    const tasks = []
    for (const query of queries) {
      for (const source of sources) {
        tasks.push({ query, source, promise: searchOne(source, query) })
      }
    }
    const semanticPromise = useVector
      ? Promise.resolve().then(() => vectorSearch(value)).catch(() => [])
      : Promise.resolve([])
    const fuzzyPromise = useFuzzy
      ? Promise.resolve().then(() => fuzzySearch(value)).catch(() => [])
      : Promise.resolve([])
    const [settled, semantic, fuzzy] = await Promise.all([
      Promise.allSettled(tasks.map((task) => task.promise)),
      semanticPromise,
      fuzzyPromise
    ])
    const rows = []
    for (let i = 0; i < settled.length; i += 1) {
      const result = settled[i].status === 'fulfilled' ? settled[i].value : null
      if (!result?.ok) continue
      for (const row of result.rows) {
        const matchedBy = relevance(row, value)
        if (!matchedBy) continue
        rows.push({ row, matchedBy })
      }
    }
    for (const row of semantic ?? []) {
      if (!row || typeof row !== 'object' || !row.term) continue
      rows.push({ row: { ...row, sources: row.sources ?? ['yueximeme'] }, matchedBy: 'vector' })
    }
    for (const row of fuzzy ?? []) {
      if (!row || typeof row !== 'object' || !row.term) continue
      rows.push({ row: { ...row, sources: row.sources ?? ['yueximeme'] }, matchedBy: 'fuzzy' })
    }
    const best = mergeRows(rows)[0] ?? null
    if (best) {
      const note = memeNoteFor(best.term)
      if (note) {
        if (note.meaning) best.meaning = note.meaning
        if (note.tone) best.tone = note.tone
        if (note.usage) best.usage = note.usage
        if (note.markers) best.markers = note.markers
      }
      const clip = (value, max) => {
        const text = String(value ?? '')
        return text.length > max ? `${text.slice(0, max - 1)}…` : text
      }
      best.meaning = clip(best.meaning, 280)
      best.usage = clip(best.usage, 120)
      if (best.usage && best.meaning.includes(best.usage)) best.usage = ''
      best.aliases = best.aliases.slice(0, 3)
      best.tags = best.tags.slice(0, 5)
    }
    if (useCache) textCache.set(value, { at: now(), row: best })
    return best
  }

  return {
    lookupText,
    status: () => sources.map((source) => ({ name: source.name, ...(source.status?.() ?? {}) }))
  }
}
