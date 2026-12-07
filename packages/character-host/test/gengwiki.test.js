import test from 'node:test'
import assert from 'node:assert/strict'
import { memeCandidates } from '../src/meme/candidates.js'
import { createGengWikiSource } from '../src/meme/gengwiki.js'
import { createCnmemeSource } from '../src/meme/cnmeme.js'
import { createMemeLookup } from '../src/meme/lookup.js'
import { memeNoteFor, formatMemeReference } from '../src/meme/notes.js'

function response({ status = 200, payload, retryAfter } = {}) {
  const headers = new Map()
  if (retryAfter !== undefined) headers.set('retry-after', String(retryAfter))
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: (name) => headers.get(String(name).toLowerCase()) ?? null },
    async json() { return payload }
  }
}

function gengwikiRow(overrides = {}) {
  return { slug: '扎啤', title: '扎啤', summary: 'sb的意思', usage_scenario: '有人犯傻 犯蠢', heat: 709, ...overrides }
}

function cnmemeItem(overrides = {}) {
  return {
    slug: '扎啤',
    title: '扎啤',
    summary: '用法 在B站灭霸校园二创里，扎啤是傻逼的谐音替代。来源 灭霸校园。',
    tags: ['谐音梗'],
    aliases: ['扎啤灭霸'],
    keywords: ['扎啤', '傻逼'],
    updated_at: '2026-12-03T16:54:19Z',
    source_video: { bvid: 'BV1234n6zEdK' },
    ...overrides
  }
}

test('meme candidates include a meme nested inside a sentence and skip stop words', () => {
  const candidates = memeCandidates('你这扎啤小鱼')
  assert.ok(candidates.includes('扎啤'))
  assert.ok(!memeCandidates('你好吗').includes('你好'))
})

test('curated 扎啤 note keeps the friendly-teasing tone and X建国 usage', () => {
  const note = memeNoteFor('扎啤')
  assert.match(note.meaning, /灭霸校园/)
  assert.match(note.tone, /关系好/)
  assert.match(note.usage, /X建国/)
  assert.deepEqual(note.markers, ['扎啤', '建国'])
  const line = formatMemeReference({ term: '扎啤', ...note, sources: ['gengwiki', 'cnmeme'] })
  assert.match(line, /不是字面脏话/)
  assert.match(line, /关系好的人之间互相打趣/)
  assert.match(line, /gengwiki \+ cnmeme/)
})

test('gengwiki source normalizes and sends a bearer token', async () => {
  let auth = ''
  const source = createGengWikiSource({
    apiKey: 'gwk_test',
    fetchImpl: async (_url, options) => {
      auth = options.headers.authorization
      return response({ payload: [gengwikiRow()] })
    }
  })
  const result = await source.search('扎啤')
  assert.equal(result.ok, true)
  assert.equal(result.rows[0].term, '扎啤')
  assert.equal(result.rows[0].source, 'gengwiki')
  assert.equal(auth, 'Bearer gwk_test')
})

test('cnmeme source normalizes tags, aliases, keywords, and source video', async () => {
  const source = createCnmemeSource({
    fetchImpl: async () => response({ payload: { items: [cnmemeItem()] } })
  })
  const result = await source.search('扎啤')
  assert.equal(result.ok, true)
  assert.equal(result.rows[0].term, '扎啤')
  assert.deepEqual(result.rows[0].tags, ['谐音梗'])
  assert.deepEqual(result.rows[0].aliases, ['扎啤灭霸'])
  assert.equal(result.rows[0].sourceVideo.bvid, 'BV1234n6zEdK')
  assert.match(result.rows[0].usage, /灭霸校园/)
})

test('lookup queries both sources and merges the same term', async () => {
  const calls = []
  const wiki = createMemeLookup({
    sources: [
      createGengWikiSource({ fetchImpl: async (url) => { calls.push(new URL(url).searchParams.get('q')); return response({ payload: [gengwikiRow()] }) } }),
      createCnmemeSource({ fetchImpl: async (url) => { calls.push(new URL(url).searchParams.get('q')); return response({ payload: { items: [cnmemeItem()] } }) } })
    ]
  })
  const row = await wiki.lookupText('你这扎啤小鱼')
  assert.equal(row.term, '扎啤')
  assert.deepEqual(row.sources.sort(), ['cnmeme', 'gengwiki'])
  assert.match(row.meaning, /灭霸校园/)
  assert.match(row.tone, /关系好/)
  assert.match(row.usage, /X建国/)
  assert.ok(calls.includes('你这扎啤小鱼'))
  assert.ok(calls.includes('扎啤'))
})

test('lookup still succeeds when one source fails', async () => {
  const wiki = createMemeLookup({
    sources: [
      createGengWikiSource({ fetchImpl: async () => { throw new Error('down') } }),
      createCnmemeSource({ fetchImpl: async () => response({ payload: { items: [cnmemeItem()] } }) })
    ]
  })
  const row = await wiki.lookupText('扎啤')
  assert.equal(row.term, '扎啤')
  assert.deepEqual(row.sources, ['cnmeme'])
})

test('lookup caches a merged result', async () => {
  let calls = 0
  const wiki = createMemeLookup({
    sources: [createCnmemeSource({ fetchImpl: async () => { calls += 1; return response({ payload: { items: [cnmemeItem()] } }) } })]
  })
  await wiki.lookupText('扎啤')
  await wiki.lookupText('扎啤')
  assert.equal(calls, 1)
})

test('a 429 source pauses without blocking the other source', async () => {
  const wiki = createMemeLookup({
    sources: [
      createGengWikiSource({ fetchImpl: async () => response({ status: 429, retryAfter: 30, payload: {} }) }),
      createCnmemeSource({ fetchImpl: async () => response({ payload: { items: [cnmemeItem()] } }) })
    ]
  })
  const row = await wiki.lookupText('扎啤')
  assert.equal(row.term, '扎啤')
  assert.deepEqual(row.sources, ['cnmeme'])
  assert.equal(wiki.status().find((item) => item.name === 'gengwiki').paused, true)
})
