import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { createMemewikiSource } from '../src/meme/memewiki.js'

function tempDb() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fishtank-memewiki-'))
  const file = path.join(dir, 'memes.db')
  const db = new DatabaseSync(file)
  db.exec('CREATE TABLE memes (title TEXT PRIMARY KEY, slug TEXT, tags TEXT, usage TEXT, origin TEXT, other TEXT, summary TEXT)')
  db.prepare('INSERT INTO memes (title, slug, tags, usage, origin, other, summary) VALUES (?, ?, ?, ?, ?, ?, ?)').run(
    '躺平',
    '躺平',
    '网络用语、社会现象、生活用语',
    '用于描述选择低欲望的生活方式。',
    '2021 年贴吧帖子。',
    '',
    '躺平是一种生活态度。'
  )
  db.close()
  return file
}

test('memewiki local source reads exact titles and tags', async () => {
  const file = tempDb()
  const source = createMemewikiSource({ file })
  const result = await source.search('躺平')
  assert.equal(result.ok, true)
  assert.equal(result.rows.length, 1)
  assert.equal(result.rows[0].term, '躺平')
  assert.equal(result.rows[0].source, 'memewiki')
  assert.deepEqual(result.rows[0].tags, ['网络用语', '社会现象', '生活用语'])
  assert.match(result.rows[0].usage, /低欲望/)
  assert.equal(source.status().available, true)
})

test('memewiki local source misses unknown terms and unavailable files', async () => {
  const file = tempDb()
  const source = createMemewikiSource({ file })
  assert.deepEqual(await source.search('扎啤'), { ok: true, rows: [] })

  const missing = createMemewikiSource({ file: path.join(os.tmpdir(), 'missing-memewiki', 'none.db') })
  const result = await missing.search('躺平')
  assert.equal(result.ok, false)
  assert.equal(result.reason, 'db-unavailable')
})
