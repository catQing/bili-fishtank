import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { createYuexiMemeStore, cosineSimilarity } from '../src/meme/yueximeme.js'
import { createMemeVectorSource } from '../src/meme/vector.js'
import { createMemeLookup } from '../src/meme/lookup.js'
import { parseMemeCandidateTerms, videoMemeCandidatePrompt } from '../src/meme/mine.js'
import { fuzzyMemeMatches, levenshtein } from '../src/meme/fuzzy.js'
import { memeCandidates } from '../src/meme/candidates.js'
import { isFragmentOfKnown } from '../src/meme/filter.js'
import { diaryPrompt } from '../src/memory/diary.js'

function tempDb() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fishtank-memekb-'))
  return path.join(dir, 'yueximeme.db')
}

test('old yueximeme.db migrates: new columns are added without losing rows', () => {
  const file = tempDb()
  const db = new DatabaseSync(file)
  db.exec(`CREATE TABLE memes (
    title TEXT PRIMARY KEY, slug TEXT, meaning TEXT NOT NULL DEFAULT '', usage TEXT NOT NULL DEFAULT '',
    tone TEXT NOT NULL DEFAULT '', aliases TEXT NOT NULL DEFAULT '[]', keywords TEXT NOT NULL DEFAULT '[]',
    tags TEXT NOT NULL DEFAULT '[]', sources TEXT NOT NULL DEFAULT '[]', heat INTEGER, cover_url TEXT,
    source_video_bvid TEXT, source_video_title TEXT, urls TEXT NOT NULL DEFAULT '[]',
    created_at TEXT NOT NULL, updated_at TEXT NOT NULL, used_count INTEGER NOT NULL DEFAULT 0, last_used_at TEXT
  )`)
  db.prepare("INSERT INTO memes (title, meaning, created_at, updated_at, used_count) VALUES ('旧梗', '老数据', '2026-12-07T00:00:00Z', '2026-12-07T00:00:00Z', 3)").run()
  db.close()

  const store = createYuexiMemeStore(file)
  const row = store.get('旧梗')
  assert.equal(row.term, '旧梗')
  assert.equal(row.meaning, '老数据')
  assert.equal(row.usedCount, 3)
  assert.equal(row.status, 'approved')
  assert.equal(row.riskLevel, 'low')
  assert.deepEqual(row.sourceEventIds, [])
})

test('learn upserts by term, keeps usedCount, and approved() only returns approved rows', () => {
  const store = createYuexiMemeStore(tempDb())
  const learned = store.learn({
    term: '啥鱼',
    meaning: '「傻鱼」的谐音，调侃用',
    usage: '被叫的人可以自嘲或回怼',
    aliases: ['傻鱼'],
    sources: ['gengwiki'],
    status: 'approved',
    confidence: 0.9,
    sourceEventIds: ['e1']
  })
  assert.equal(learned.term, '啥鱼')
  assert.equal(learned.usedCount, 0)
  assert.equal(learned.status, 'approved')

  store.learn({ term: '待审梗', meaning: 'x', status: 'pending' })
  const approved = store.approved(10)
  assert.deepEqual(approved.map((row) => row.term), ['啥鱼'])

  // 用一次之后 usedCount 加一，learn 再更新不会覆盖 usedCount
  store.record({ term: '啥鱼', meaning: '「傻鱼」的谐音，调侃用' })
  store.learn({ term: '啥鱼', meaning: '修订后的含义', status: 'approved', aliases: ['啥鱼鱼'], sources: ['llm'] })
  const after = store.get('啥鱼')
  assert.equal(after.usedCount, 1)
  assert.equal(after.meaning, '修订后的含义')
  assert.deepEqual(after.aliases, ['傻鱼', '啥鱼鱼'])
  assert.ok(after.sources.includes('gengwiki') && after.sources.includes('llm'))
})

test('embeddings can be stored and searched by cosine similarity', () => {
  const store = createYuexiMemeStore(tempDb())
  store.learn({ term: '啥鱼', meaning: '「傻鱼」的谐音', status: 'approved' })
  store.learn({ term: '扎啤', meaning: '灭霸校园二创里的谐音调侃', status: 'approved' })
  store.learn({ term: '没向量', meaning: 'x', status: 'approved' })
  assert.equal(store.setEmbedding('啥鱼', [1, 0, 0]), true)
  assert.equal(store.setEmbedding('扎啤', [0, 1, 0]), true)
  assert.equal(store.setEmbedding('不存在', [1, 0, 0]), false)
  assert.deepEqual(store.withEmbedding('啥鱼'), [1, 0, 0])

  const rows = store.searchByVector([0.9, 0.1, 0], { limit: 5, minSimilarity: 0.5 })
  assert.equal(rows.length, 1)
  assert.equal(rows[0].term, '啥鱼')
  assert.ok(rows[0].similarity > 0.9)
})

test('cosineSimilarity handles zero vectors', () => {
  assert.equal(cosineSimilarity([0, 0], [1, 0]), 0)
  assert.equal(cosineSimilarity([1, 0], [1, 0]), 1)
})

test('createMemeVectorSource embeds the query once and marks matchKind', async () => {
  const calls = []
  const store = {
    searchByVector(vector, opts) {
      calls.push({ vector, opts })
      return [{ term: '啥鱼', meaning: '傻鱼谐音', similarity: 0.88, status: 'approved' }]
    }
  }
  const source = createMemeVectorSource({
    store,
    embed: async (texts) => { calls.push({ embedded: texts }); return [[1, 0]] },
    minSimilarity: 0.6,
    limit: 3
  })
  const rows = await source('你这傻鱼')
  assert.equal(rows.length, 1)
  assert.equal(rows[0].term, '啥鱼')
  assert.equal(rows[0].matchKind, 'vector')
  assert.deepEqual(calls[0].embedded, ['你这傻鱼'])
  assert.equal(calls[1].opts.minSimilarity, 0.6)
  assert.equal(calls[1].opts.limit, 3)
})

test('createMemeVectorSource returns [] when embed fails or is missing', async () => {
  const store = { searchByVector: () => [{ term: 'x' }] }
  const failing = createMemeVectorSource({ store, embed: async () => { throw new Error('net') } })
  assert.deepEqual(await failing('hi'), [])
  assert.equal(createMemeVectorSource({ store, embed: null }), null)
})

test('lookup merges vector hits when no lexical source matches, but prefers lexical term hits', async () => {
  const vectorRows = [{ term: '啥鱼', meaning: '「傻鱼」的谐音', similarity: 0.9, status: 'approved', sources: ['yueximeme'] }]
  const lookup = createMemeLookup({
    sources: [],
    vectorSearch: async () => vectorRows
  })
  const hit = await lookup.lookupText('你这傻鱼，是不是看不到我')
  assert.equal(hit.term, '啥鱼')
  assert.equal(hit.matchedBy, 'vector')

  const lexical = createMemeLookup({
    sources: [{
      name: 'fake',
      search: async () => ({ ok: true, rows: [{ term: '傻鱼', meaning: '字面命中', source: 'fake', aliases: [], tags: [], keywords: [] }] })
    }],
    vectorSearch: async () => vectorRows
  })
  const both = await lexical.lookupText('你这傻鱼')
  assert.equal(both.term, '傻鱼')
  assert.equal(both.matchedBy, 'term')
})

test('lookupText with vector:false skips the vector search', async () => {
  let calls = 0
  const lookup = createMemeLookup({
    sources: [],
    vectorSearch: async () => { calls += 1; return [] }
  })
  assert.equal(await lookup.lookupText('啥鱼', { vector: false }), null)
  assert.equal(calls, 0)
})

test('video meme candidate prompt parses a term list', () => {
  const prompt = videoMemeCandidatePrompt({ title: '标题', text: '字幕节选', comments: ['热评一'] })
  assert.match(prompt, /只输出 JSON/)
  assert.match(prompt, /标题/)
  assert.deepEqual(parseMemeCandidateTerms('```json\n{"terms":["啥鱼","扎啤","x"]}\n```').terms, ['啥鱼', '扎啤'])
  assert.equal(parseMemeCandidateTerms('not json').ok, false)
  assert.equal(parseMemeCandidateTerms('{"terms":"x"}').ok, false)
})

test('using a pending meme once promotes it to approved', () => {
  const store = createYuexiMemeStore(tempDb())
  store.learn({ term: '新梗', meaning: '待审的含义', status: 'pending' })
  assert.equal(store.approved(10).length, 0)
  const used = store.record({ term: '新梗', meaning: '待审的含义' })
  assert.equal(used.status, 'approved')
  assert.equal(store.approved(10).length, 1)
})

test('fuzzyMemeMatches catches one-character near-homophones like 傻鱼 -> 啥鱼', () => {
  assert.equal(levenshtein('傻鱼', '啥鱼'), 1)
  const hits = fuzzyMemeMatches('你这傻鱼，是不是看不到我艾特你的消息啊', ['啥鱼', '大肥鱼'], { maxDistance: 1 })
  assert.deepEqual(hits, [{ term: '啥鱼', matched: '傻鱼' }])
  // 整词已经出现就不算 fuzzy，交给字面匹配
  assert.deepEqual(fuzzyMemeMatches('啥鱼在这', ['啥鱼']), [])
  assert.deepEqual(fuzzyMemeMatches('hello world', ['啥鱼']), [])
})

test('lookup merges fuzzy hits below lexical hits', async () => {
  const fuzzyRow = { term: '啥鱼', meaning: '「傻鱼」的谐音', status: 'approved', sources: ['yueximeme'] }
  const lookup = createMemeLookup({
    sources: [],
    fuzzySearch: async () => [fuzzyRow]
  })
  const hit = await lookup.lookupText('你这傻鱼')
  assert.equal(hit.term, '啥鱼')
  assert.equal(hit.matchedBy, 'fuzzy')
})

test('diaryPrompt includes meme context only when provided', () => {
  const sources = [{ eventId: 'e1', text: '哈哈哈这也太搞笑了' }]
  assert.doesNotMatch(diaryPrompt(sources, { scope: 'private' }), /\[热梗上下文\]/)
  const withMeme = diaryPrompt(sources, { scope: 'private', memes: ['「啥鱼」：傻鱼谐音'] })
  assert.match(withMeme, /\[热梗上下文\]/)
  assert.match(withMeme, /啥鱼/)
})

test('memeCandidates also proposes ASCII meme words', () => {
  const list = memeCandidates('cheems 那个柴犬好可爱', { limit: 12 })
  assert.ok(list.includes('cheems'))
})

test('isFragmentOfKnown rejects n-gram fragments of known memes', () => {
  assert.equal(isFragmentOfKnown('妮卡', ['达妮卡', '大肥鱼']), true)
  assert.equal(isFragmentOfKnown('达妮', ['达妮卡']), true)
  assert.equal(isFragmentOfKnown('大肥鱼', ['大肥鱼']), false)
  assert.equal(isFragmentOfKnown('绝绝子', ['达妮卡']), false)
})
