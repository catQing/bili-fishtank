import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
import { DatabaseSync } from 'node:sqlite'

const DEFAULT_DB = fileURLToPath(new URL('../../data/memes.db', import.meta.url))

function splitTags(value) {
  return String(value ?? '')
    .split(/[、,，;；|]/)
    .map((item) => item.trim())
    .filter(Boolean)
}

export function createMemewikiSource({
  file = process.env.MEMEWIKI_DB || DEFAULT_DB
} = {}) {
  let db = null
  let statement = null
  let unavailable = false

  function open() {
    if (db !== null || unavailable) return db
    if (!fs.existsSync(file)) {
      unavailable = true
      return null
    }
    try {
      db = new DatabaseSync(file, { readOnly: true })
      statement = db.prepare('SELECT title, slug, tags, usage, origin, other, summary FROM memes WHERE title = ? LIMIT 1')
    } catch {
      db = null
      unavailable = true
    }
    return db
  }

  async function search(term) {
    const query = String(term ?? '').trim()
    if (query === '') return { ok: true, rows: [] }
    if (open() === null) return { ok: false, reason: 'db-unavailable' }
    let row
    try {
      row = statement.get(query)
    } catch {
      return { ok: false, reason: 'query-failed' }
    }
    if (!row) return { ok: true, rows: [] }
    return {
      ok: true,
      rows: [{
        term: String(row.title),
        slug: String(row.slug || row.title),
        meaning: String(row.summary ?? ''),
        usage: String(row.usage ?? '').trim(),
        aliases: [],
        tags: splitTags(row.tags),
        keywords: [],
        heat: null,
        updatedAt: '',
        source: 'memewiki',
        url: `https://cnmeme.wiki/m/${encodeURIComponent(String(row.slug || row.title))}`,
        sourceVideo: null
      }]
    }
  }

  return {
    name: 'memewiki',
    search,
    status: () => ({ file, available: open() !== null })
  }
}
