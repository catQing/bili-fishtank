import fs from 'node:fs'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'

const SCHEMA = `
CREATE TABLE IF NOT EXISTS memes (
  title TEXT PRIMARY KEY,
  slug TEXT,
  meaning TEXT NOT NULL DEFAULT '',
  usage TEXT NOT NULL DEFAULT '',
  tone TEXT NOT NULL DEFAULT '',
  aliases TEXT NOT NULL DEFAULT '[]',
  keywords TEXT NOT NULL DEFAULT '[]',
  tags TEXT NOT NULL DEFAULT '[]',
  sources TEXT NOT NULL DEFAULT '[]',
  heat INTEGER,
  cover_url TEXT,
  source_video_bvid TEXT,
  source_video_title TEXT,
  urls TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  used_count INTEGER NOT NULL DEFAULT 0,
  last_used_at TEXT,
  status TEXT NOT NULL DEFAULT 'approved',
  confidence REAL,
  risk_level TEXT NOT NULL DEFAULT 'low',
  source_event_ids TEXT NOT NULL DEFAULT '[]',
  embedding TEXT
);
CREATE INDEX IF NOT EXISTS memes_used ON memes (used_count DESC, last_used_at DESC);
CREATE INDEX IF NOT EXISTS memes_updated ON memes (updated_at DESC);
`

// 老库（2026-12-07 建）没有这些列，启动时补齐，不重建表。
const MIGRATIONS = [
  ['status', "TEXT NOT NULL DEFAULT 'approved'"],
  ['confidence', 'REAL'],
  ['risk_level', "TEXT NOT NULL DEFAULT 'low'"],
  ['source_event_ids', "TEXT NOT NULL DEFAULT '[]'"],
  ['embedding', 'TEXT']
]

const jsonArray = (value) => {
  try {
    const parsed = JSON.parse(value)
    return Array.isArray(parsed) ? parsed.map(String) : []
  } catch {
    return []
  }
}

const jsonVector = (value) => {
  if (typeof value !== 'string' || value.trim() === '') return null
  try {
    const parsed = JSON.parse(value)
    if (!Array.isArray(parsed) || parsed.length === 0) return null
    const vector = parsed.map(Number)
    return vector.every(Number.isFinite) ? vector : null
  } catch {
    return null
  }
}

export function cosineSimilarity(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length === 0 || b.length === 0) return 0
  const length = Math.min(a.length, b.length)
  let dot = 0
  let normA = 0
  let normB = 0
  for (let i = 0; i < length; i += 1) {
    dot += a[i] * b[i]
    normA += a[i] * a[i]
    normB += b[i] * b[i]
  }
  if (normA === 0 || normB === 0) return 0
  return dot / (Math.sqrt(normA) * Math.sqrt(normB))
}

const parseRow = (row) => {
  if (!row) return null
  return {
    term: String(row.title),
    slug: String(row.slug || row.title),
    meaning: String(row.meaning ?? ''),
    usage: String(row.usage ?? ''),
    tone: String(row.tone ?? ''),
    aliases: jsonArray(row.aliases),
    keywords: jsonArray(row.keywords),
    tags: jsonArray(row.tags),
    sources: jsonArray(row.sources),
    heat: row.heat === null || row.heat === undefined ? null : Number(row.heat),
    coverUrl: row.cover_url || null,
    sourceVideo: row.source_video_bvid
      ? { bvid: String(row.source_video_bvid), title: String(row.source_video_title ?? '') }
      : null,
    urls: jsonArray(row.urls),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    usedCount: Number(row.used_count ?? 0),
    lastUsedAt: row.last_used_at || null,
    status: String(row.status ?? 'approved'),
    confidence: row.confidence === null || row.confidence === undefined ? null : Number(row.confidence),
    riskLevel: String(row.risk_level ?? 'low'),
    sourceEventIds: jsonArray(row.source_event_ids),
    source: 'yueximeme'
  }
}

const unique = (...lists) => [...new Set(lists.flat().map((v) => String(v ?? '').trim()).filter(Boolean))]

export function createYuexiMemeStore(file) {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  const db = new DatabaseSync(file)
  db.exec(SCHEMA)
  const existingCols = new Set(db.prepare('PRAGMA table_info(memes)').all().map((r) => String(r.name)))
  for (const [name, ddl] of MIGRATIONS) {
    if (!existingCols.has(name)) db.exec(`ALTER TABLE memes ADD COLUMN ${name} ${ddl}`)
  }

  const byTitle = db.prepare('SELECT * FROM memes WHERE title = ? LIMIT 1')
  const byAlias = db.prepare('SELECT * FROM memes WHERE aliases LIKE ? ORDER BY updated_at DESC LIMIT 5')
  const insertRow = db.prepare(`
    INSERT INTO memes (
      title, slug, meaning, usage, tone, aliases, keywords, tags, sources, heat,
      cover_url, source_video_bvid, source_video_title, urls, created_at, updated_at, used_count, last_used_at,
      status, confidence, risk_level, source_event_ids, embedding
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, 'approved', NULL, 'low', '[]', NULL)
  `)
  const updateUsed = db.prepare(`
    UPDATE memes SET
      slug = ?, meaning = ?, usage = ?, tone = ?, aliases = ?, keywords = ?, tags = ?, sources = ?,
      heat = ?, cover_url = ?, source_video_bvid = ?, source_video_title = ?, urls = ?,
      updated_at = ?, used_count = used_count + 1, last_used_at = ?,
      status = CASE WHEN status = 'pending' THEN 'approved' ELSE status END
    WHERE title = ?
  `)
  const learnInsert = db.prepare(`
    INSERT INTO memes (
      title, slug, meaning, usage, tone, aliases, keywords, tags, sources, heat,
      cover_url, source_video_bvid, source_video_title, urls, created_at, updated_at, used_count, last_used_at,
      status, confidence, risk_level, source_event_ids, embedding
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, NULL, ?, ?, ?, ?, ?)
  `)
  const learnUpdate = db.prepare(`
    UPDATE memes SET
      slug = ?, meaning = ?, usage = ?, tone = ?, aliases = ?, keywords = ?, tags = ?, sources = ?,
      heat = ?, cover_url = ?, source_video_bvid = ?, source_video_title = ?, urls = ?,
      updated_at = ?, status = ?, confidence = ?, risk_level = ?, source_event_ids = ?, embedding = ?
    WHERE title = ?
  `)

  function searchSync(term) {
    const query = String(term ?? '').trim()
    if (query === '') return null
    const exact = byTitle.get(query)
    if (exact) return parseRow(exact)
    for (const row of byAlias.all(`%"${query}"%`)) {
      const aliases = jsonArray(row.aliases)
      if (aliases.includes(query)) return parseRow(row)
    }
    return null
  }

  async function search(term) {
    return { ok: true, rows: [searchSync(term)].filter(Boolean) }
  }

  function record(meme, now = Date.now()) {
    const title = String(meme?.term ?? meme?.title ?? '').trim()
    if (title === '') return null
    const at = new Date(now).toISOString()
    const existing = searchSync(title)
    const sources = unique(existing?.sources, meme.sources, ['yueximeme'])
    const urls = unique(existing?.urls, meme.urls, meme.url ? [meme.url] : [])
    const row = {
      slug: String(meme.slug ?? existing?.slug ?? title),
      meaning: String(meme.meaning ?? existing?.meaning ?? ''),
      usage: String(meme.usage ?? existing?.usage ?? ''),
      tone: String(meme.tone ?? existing?.tone ?? ''),
      aliases: unique(existing?.aliases, meme.aliases),
      keywords: unique(existing?.keywords, meme.keywords),
      tags: unique(existing?.tags, meme.tags),
      sources,
      heat: meme.heat ?? existing?.heat ?? null,
      coverUrl: meme.coverUrl ?? existing?.coverUrl ?? null,
      sourceVideo: meme.sourceVideo ?? existing?.sourceVideo ?? null,
      urls,
      at
    }
    if (existing) {
      updateUsed.run(
        row.slug, row.meaning, row.usage, row.tone,
        JSON.stringify(row.aliases), JSON.stringify(row.keywords), JSON.stringify(row.tags), JSON.stringify(row.sources),
        row.heat, row.coverUrl, row.sourceVideo?.bvid ?? null, row.sourceVideo?.title ?? null, JSON.stringify(row.urls),
        at, at, title
      )
    } else {
      insertRow.run(
        title, row.slug, row.meaning, row.usage, row.tone,
        JSON.stringify(row.aliases), JSON.stringify(row.keywords), JSON.stringify(row.tags), JSON.stringify(row.sources),
        row.heat, row.coverUrl, row.sourceVideo?.bvid ?? null, row.sourceVideo?.title ?? null, JSON.stringify(row.urls),
        at, at, at
      )
    }
    return searchSync(title)
  }

  /**
   * 学习入库（来自维基/模型/统计候选）：不增加 used_count，合并已有字段。
   * status: approved / pending / rejected；缺省沿用已有值，新增时 pending。
   */
  function learn(meme, now = Date.now()) {
    const title = String(meme?.term ?? meme?.title ?? '').trim()
    if (title === '') return null
    const existing = searchSync(title)
    const at = new Date(now).toISOString()
    const merged = {
      slug: String(meme.slug ?? existing?.slug ?? title),
      meaning: String(meme.meaning ?? existing?.meaning ?? ''),
      usage: String(meme.usage ?? existing?.usage ?? ''),
      tone: String(meme.tone ?? existing?.tone ?? ''),
      aliases: unique(existing?.aliases, meme.aliases),
      keywords: unique(existing?.keywords, meme.keywords),
      tags: unique(existing?.tags, meme.tags),
      sources: unique(existing?.sources, meme.sources, (Array.isArray(meme.sources) && meme.sources.length > 0) ? [] : ['learned']),
      heat: meme.heat ?? existing?.heat ?? null,
      coverUrl: meme.coverUrl ?? existing?.coverUrl ?? null,
      sourceVideo: meme.sourceVideo ?? existing?.sourceVideo ?? null,
      urls: unique(existing?.urls, meme.urls, meme.url ? [meme.url] : []),
      status: String(meme.status ?? existing?.status ?? 'pending'),
      confidence: meme.confidence ?? existing?.confidence ?? null,
      riskLevel: String(meme.riskLevel ?? existing?.riskLevel ?? 'low'),
      sourceEventIds: unique(existing?.sourceEventIds, meme.sourceEventIds),
      embedding: Array.isArray(meme.embedding) && meme.embedding.length > 0 ? meme.embedding : null
    }
    const embeddingJson = merged.embedding ? JSON.stringify(merged.embedding) : null
    if (existing) {
      learnUpdate.run(
        merged.slug, merged.meaning, merged.usage, merged.tone,
        JSON.stringify(merged.aliases), JSON.stringify(merged.keywords), JSON.stringify(merged.tags), JSON.stringify(merged.sources),
        merged.heat, merged.coverUrl, merged.sourceVideo?.bvid ?? null, merged.sourceVideo?.title ?? null, JSON.stringify(merged.urls),
        at, merged.status, merged.confidence, merged.riskLevel, JSON.stringify(merged.sourceEventIds), embeddingJson, title
      )
    } else {
      learnInsert.run(
        title, merged.slug, merged.meaning, merged.usage, merged.tone,
        JSON.stringify(merged.aliases), JSON.stringify(merged.keywords), JSON.stringify(merged.tags), JSON.stringify(merged.sources),
        merged.heat, merged.coverUrl, merged.sourceVideo?.bvid ?? null, merged.sourceVideo?.title ?? null, JSON.stringify(merged.urls),
        at, at, merged.status, merged.confidence, merged.riskLevel, JSON.stringify(merged.sourceEventIds), embeddingJson
      )
    }
    return searchSync(title)
  }

  function setEmbedding(title, vector, now = Date.now()) {
    if (!Array.isArray(vector) || vector.length === 0) return false
    const result = db.prepare('UPDATE memes SET embedding = ?, updated_at = ? WHERE title = ?')
      .run(JSON.stringify(vector.map(Number)), new Date(now).toISOString(), String(title).trim())
    return Number(result?.changes ?? 0) > 0
  }

  function withEmbedding(title) {
    const row = db.prepare('SELECT embedding FROM memes WHERE title = ? LIMIT 1').get(String(title ?? '').trim())
    return row ? jsonVector(row.embedding) : null
  }

  function approved(limit = 50) {
    const rows = db.prepare(`SELECT * FROM memes WHERE status = 'approved' AND risk_level <> 'high'
      ORDER BY used_count DESC, last_used_at DESC, updated_at DESC LIMIT ?`)
      .all(Math.max(1, Math.min(200, Number(limit) || 50)))
    return rows.map(parseRow)
  }

  function searchByVector(vector, { limit = 5, minSimilarity = 0.5 } = {}) {
    if (!Array.isArray(vector) || vector.length === 0) return []
    const raw = db.prepare("SELECT title, embedding FROM memes WHERE embedding IS NOT NULL AND embedding <> ''").all()
    const out = []
    for (const row of raw) {
      const vec = jsonVector(row.embedding)
      if (!vec) continue
      const similarity = cosineSimilarity(vector, vec)
      if (similarity >= minSimilarity) out.push({ title: String(row.title), similarity })
    }
    out.sort((a, b) => b.similarity - a.similarity)
    return out.slice(0, Math.max(1, Number(limit) || 5))
      .map((item) => {
        const parsed = searchSync(item.title)
        return parsed ? { ...parsed, similarity: Number(item.similarity.toFixed(4)) } : null
      })
      .filter(Boolean)
  }

  function allTitles() {
    return db.prepare('SELECT title FROM memes').all().map((r) => String(r.title))
  }

  function list({ q = '', limit = 12, offset = 0, sort = 'recent' } = {}) {
    const query = String(q ?? '').trim()
    const like = `%${query}%`
    const where = query === '' ? '' : 'WHERE title LIKE ? OR meaning LIKE ? OR aliases LIKE ?'
    const params = query === '' ? [] : [like, like, like]
    const total = db.prepare(`SELECT COUNT(*) AS total FROM memes ${where}`).get(...params).total
    const order = sort === 'used' ? 'used_count DESC, last_used_at DESC' : 'last_used_at DESC, updated_at DESC'
    const rows = db.prepare(`SELECT * FROM memes ${where} ORDER BY ${order} LIMIT ? OFFSET ?`)
      .all(...params, Math.max(1, Math.min(100, Number(limit) || 12)), Math.max(0, Number(offset) || 0))
    return { total: Number(total ?? 0), items: rows.map(parseRow) }
  }

  return {
    name: 'yueximeme',
    search,
    status: () => ({ file, available: true }),
    record,
    learn,
    approved,
    searchByVector,
    setEmbedding,
    withEmbedding,
    allTitles,
    list,
    get: (title) => searchSync(title),
    remove: (title) => {
      db.prepare('DELETE FROM memes WHERE title = ?').run(String(title))
    }
  }
}
