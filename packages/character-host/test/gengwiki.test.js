import test from 'node:test'
import assert from 'node:assert/strict'
import { createGengWiki, memeCandidates } from '../src/meme/gengwiki.js'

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

test('meme candidates include a meme nested inside a sentence and skip stop words', () => {
  const candidates = memeCandidates('你这扎啤小鱼')
  assert.ok(candidates.includes('扎啤'))
  assert.ok(!memeCandidates('你好吗').includes('你好'))
})

test('gengwiki finds 扎啤 after trying the full sentence', async () => {
  const calls = []
  const fetchImpl = async (url) => {
    const query = new URL(url).searchParams.get('q')
    calls.push(query)
    if (query === '你这扎啤小鱼') return response({ payload: [] })
    if (query === '扎啤') {
      return response({ payload: [{ slug: '扎啤', title: '扎啤', summary: 'sb的意思', usage_scenario: '有人犯傻 犯蠢', heat: 709 }] })
    }
    return response({ payload: [] })
  }
  const wiki = createGengWiki({ apiKey: 'gwk_test', fetchImpl })
  const row = await wiki.lookupText('你这扎啤小鱼')
  assert.equal(row.term, '扎啤')
  assert.equal(row.meaning, 'sb的意思')
  assert.equal(row.usage, '有人犯傻 犯蠢')
  assert.ok(calls.includes('你这扎啤小鱼'))
  assert.ok(calls.includes('扎啤'))
})

test('gengwiki sends a bearer token and caches repeated lookups', async () => {
  let calls = 0
  let auth = ''
  const fetchImpl = async (_url, options) => {
    calls += 1
    auth = options.headers.authorization
    return response({ payload: [{ title: '扎啤', slug: '扎啤', summary: 'sb的意思', usage_scenario: '有人犯傻' }] })
  }
  const wiki = createGengWiki({ apiKey: 'gwk_test', fetchImpl })
  const first = await wiki.lookupText('扎啤')
  const second = await wiki.lookupText('扎啤')
  assert.equal(first.term, '扎啤')
  assert.equal(second.term, '扎啤')
  assert.equal(calls, 1)
  assert.equal(auth, 'Bearer gwk_test')
})

test('gengwiki pauses after a 429 and respects Retry-After', async () => {
  let calls = 0
  const fetchImpl = async () => {
    calls += 1
    return response({ status: 429, retryAfter: 30, payload: {} })
  }
  const wiki = createGengWiki({ apiKey: 'gwk_test', fetchImpl })
  assert.equal(await wiki.lookupText('扎啤'), null)
  assert.equal(await wiki.lookupText('另一个词'), null)
  assert.equal(calls, 1)
  assert.equal(wiki.status().paused, true)
})
