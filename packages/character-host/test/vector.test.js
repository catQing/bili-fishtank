import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { embedTexts, rerank } from '../src/memory/embedding.js'
import { openVectorStore } from '../src/memory/lance.js'
import { retrieveMemories } from '../src/memory/retrieve.js'

function tempDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'fishtank-vector-'))
}

test('embedTexts posts to SiliconFlow and returns vectors', async () => {
  let body
  const fetchImpl = async (url, init) => {
    assert.match(String(url), /\/v1\/embeddings$/)
    body = JSON.parse(init.body)
    return new Response(JSON.stringify({ data: [{ embedding: [0.1, 0.2] }, { embedding: [0.3, 0.4] }] }), { status: 200 })
  }
  const vectors = await embedTexts(['a', 'b'], { apiKey: 'k', fetchImpl })
  assert.deepEqual(vectors, [[0.1, 0.2], [0.3, 0.4]])
  assert.equal(body.model, 'BAAI/bge-m3')
})

test('rerank returns top documents with scores', async () => {
  const fetchImpl = async () => new Response(JSON.stringify({
    results: [
      { index: 1, relevance_score: 0.9, document: 'b' },
      { index: 0, relevance_score: 0.1, document: 'a' }
    ]
  }), { status: 200 })
  const rows = await rerank('q', ['a', 'b'], { apiKey: 'k', fetchImpl })
  assert.equal(rows[0].document, 'b')
})

test('embedding failures are explicit', async () => {
  await assert.rejects(() => embedTexts(['a'], {}), /SILICONFLOW_API_KEY/)
  const fetchImpl = async () => new Response('bad', { status: 500 })
  await assert.rejects(() => embedTexts(['a'], { apiKey: 'k', fetchImpl }), /embedding failed: 500/)
})

test('vector store upserts, filters, and ranks by cosine similarity', async () => {
  const store = await openVectorStore(tempDir())
  await store.upsert({ id: 'a', vector: [1, 0], text: 'a', uid: '1', scene: ['reply'], visibility: 'private', status: 'active' })
  await store.upsert({ id: 'b', vector: [0, 1], text: 'b', uid: '1', scene: ['reply'], visibility: 'private', status: 'active' })
  await store.upsert({ id: 'c', vector: [1, 0], text: 'c', uid: '2', scene: ['reply'], visibility: 'private', status: 'active' })
  const rows = await store.search([1, 0], { uid: '1', scene: 'reply', limit: 10 })
  assert.deepEqual(rows.map((row) => row.id), ['a', 'b'])
  await store.upsert({ id: 'a', vector: [0, 1], text: 'a2', uid: '1', scene: ['reply'], visibility: 'private', status: 'active' })
  const replaced = await store.search([0, 1], { uid: '1', limit: 10 })
  assert.equal(replaced.find((row) => row.id === 'a').text, 'a2')
  assert.equal(replaced.filter((row) => row.id === 'a').length, 1)
})

test('retrieveMemories uses vector candidates then rerank', async () => {
  const store = {
    async search() {
      return [
        { id: 'm1', text: '他最近加班' },
        { id: 'm2', text: '他喜欢白饭' }
      ]
    }
  }
  const rows = await retrieveMemories({
    query: '加班',
    vectorStore: store,
    embed: async () => [[1, 0]],
    rerankFn: async () => [{ document: '他喜欢白饭' }, { document: '他最近加班' }]
  })
  assert.deepEqual(rows.map((row) => row.id), ['m2', 'm1'])
})

test('retrieveMemories returns an empty list when the store has no candidates', async () => {
  const rows = await retrieveMemories({
    query: 'x',
    vectorStore: { async search() { return [] } },
    embed: async () => [[1]]
  })
  assert.deepEqual(rows, [])
})
