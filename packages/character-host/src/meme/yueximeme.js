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
  last_used_at TEXT
);
CREATE INDEX IF NOT EXISTS memes_used ON memes (used_count DESC, last_used_at DESC);
CREATE INDEX IF NOT EXISTS memes_updated ON memes (updated_at DESC);
`

const jsonArray = (value) => {
  try {
    const parsed = JSON.parse(value)
    return Array.isArray(parsed) ? parsed.map(String) : []
  } catch {
    return []
  }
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
    source: 'yueximeme'
  }
}

export function createYuexiMemeStore(file) {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  const db = new DatabaseSync(file)
  db.exec(SCHEMA)

  const byTitle = db.prepare('SELECT * FROM memes WHERE title = ? LIMIT 1')
  const byAlias = db.prepare("SELECT * FROM memes WHERE aliases LIKE ? ORDER BY updated_at DESC LIMIT 5")
  const upsert = db.prepare(`
    INSERT INTO memes (
      title, slug, meaning, usage, tone, aliases, keywords, tags, sources, heat,
      cover_url, source_video_bvid, source_video_title, urls, created_at, updated_at, used_count, last_used_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
    ON CONFLICT(title) DO UPDATE SET
      slug = excluded.slug,
      meaning = excluded.meaning,
      usage = excluded.usage,
      tone = excluded.tone,
      aliases = excluded.aliases,
      keywords = excluded.keywords,
      tags = excluded.tags,
      sources = excluded.sources,
      heat = excluded.heat,
      cover_url = excluded.cover_url,
      source_video_bvid = excluded.source_video_bvid,
      source_video_title = excluded.source_video_title,
      urls = excluded.urls,
      updated_at = excluded.updated_at,
      used_count = memes.used_count + 1,
      last_used_at = excluded.last_used_at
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
    const sources = [...new Set([
      ...(Array.isArray(meme.sources) ? meme.sources.map(String) : []),
      'yueximeme'
    ])]
    const urls = [...new Set([
      ...(Array.isArray(meme.urls) ? meme.urls.map(String) : []),
      ...(meme.url ? [String(meme.url)] : [])
    ])]
    upsert.run(
      title,
      String(meme.slug ?? title),
      String(meme.meaning ?? ''),
      String(meme.usage ?? ''),
      String(meme.tone ?? ''),
      JSON.stringify(meme.aliases ?? []),
      JSON.stringify(meme.keywords ?? []),
      JSON.stringify(meme.tags ?? []),
      JSON.stringify(sources),
      meme.heat === null || meme.heat === undefined ? null : Number(meme.heat),
      meme.coverUrl ?? null,
      meme.sourceVideo?.bvid ?? null,
      meme.sourceVideo?.title ?? null,
      JSON.stringify(urls),
      at,
      at,
      at
    )
    return searchSync(title)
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
    list,
    get: (title) => searchSync(title),
    remove: (title) => {
      db.prepare('DELETE FROM memes WHERE title = ?').run(String(title))
    }
  }
}
