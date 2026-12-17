import test from 'node:test'
import assert from 'node:assert/strict'
import { parseBingResults, webSearch } from '../src/commands/web-search.js'
import { webRead } from '../src/commands/web-read.js'

const b64u = (url) => 'a1' + Buffer.from(url).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')

const SAMPLE = `<ol id="b_results">
<li class="b_algo"><h2><a href="https://www.bing.com/ck/a?!&&p=abc&u=${b64u('https://example.com/one')}&ntb=1">第一条结果</a></h2><p>第一条的摘要</p></li>
<li class="b_algo"><h2><a href="https://example.com/two">第二条 &amp; 结果</a></h2><p>第二条摘要</p></li>
<li class="b_algo"><h2><a href="${'https://www.bing.com/ck/a?u=' + b64u('https://example.com/one')}">重复的</a></h2><p>x</p></li>
</ol>`

test('parseBingResults decodes bing redirect urls and dedupes', () => {
  const rows = parseBingResults(SAMPLE, { limit: 5 })
  assert.equal(rows.length, 2)
  assert.equal(rows[0].url, 'https://example.com/one')
  assert.equal(rows[0].title, '第一条结果')
  assert.equal(rows[0].snippet, '第一条的摘要')
  assert.equal(rows[1].url, 'https://example.com/two')
  assert.equal(rows[1].title, '第二条 & 结果')
  assert.deepEqual(parseBingResults(SAMPLE, { limit: 1 }).length, 1)
  assert.deepEqual(parseBingResults('<html>nothing</html>'), [])
})

test('webSearch returns parsed results and validates query', async () => {
  const calls = []
  const fetchImpl = async (url, init) => {
    calls.push({ url, init })
    return new Response(SAMPLE, { status: 200 })
  }
  const out = await webSearch({ query: '测试 搜索', limit: 3, fetchImpl })
  assert.equal(out.ok, true)
  assert.equal(out.data.query, '测试 搜索')
  assert.equal(out.data.results.length, 2)
  assert.match(calls[0].url, /bing\.com\/search\?q=/)
  assert.match(calls[0].url, /setlang=zh-Hans/)
  assert.match(calls[0].url, /count=3/)

  await assert.rejects(() => webSearch({ query: '   ', fetchImpl }), (e) => e.code === 'BAD_ARGUMENTS')
  await assert.rejects(() => webSearch({ query: 'a'.repeat(201), fetchImpl }), (e) => e.code === 'BAD_ARGUMENTS')
})

test('webSearch maps failures', async () => {
  const empty = async () => new Response('<html>no results</html>', { status: 200 })
  await assert.rejects(() => webSearch({ query: 'x', fetchImpl: empty }), (e) => e.code === 'SEARCH_FAILED')
  const risk = async () => new Response('', { status: 429 })
  await assert.rejects(() => webSearch({ query: 'x', fetchImpl: risk }), (e) => e.code === 'RISK_CONTROL')
  const net = async () => { throw new TypeError('down') }
  await assert.rejects(() => webSearch({ query: 'x', fetchImpl: net }), (e) => e.code === 'NETWORK')
  const http = async () => new Response('oops', { status: 500 })
  await assert.rejects(() => webSearch({ query: 'x', fetchImpl: http }), (e) => e.code === 'HTTP_ERROR')
})

test('webRead reads jina markdown and enforces http/https', async () => {
  let seenUrl
  const fetchImpl = async (url) => {
    seenUrl = url
    return new Response('Title: 示例网页\n\nURL Source: https://example.com/a\n\nMarkdown Content:\n# 标题\n正文内容', { status: 200 })
  }
  const out = await webRead({ url: 'https://example.com/a', maxChars: 500, fetchImpl })
  assert.equal(out.ok, true)
  assert.equal(seenUrl, 'https://r.jina.ai/https://example.com/a')
  assert.equal(out.data.title, '示例网页')
  assert.match(out.data.text, /# 标题/)
  await assert.rejects(() => webRead({ url: 'file:///etc/passwd', fetchImpl }), (e) => e.code === 'BAD_ARGUMENTS')
  await assert.rejects(() => webRead({ url: 'not a url', fetchImpl }), (e) => e.code === 'BAD_ARGUMENTS')
})

test('webRead maps failures', async () => {
  const empty = async () => new Response('', { status: 200 })
  await assert.rejects(() => webRead({ url: 'https://example.com', fetchImpl: empty }), (e) => e.code === 'EMPTY_CONTENT')
  const risk = async () => new Response('', { status: 429 })
  await assert.rejects(() => webRead({ url: 'https://example.com', fetchImpl: risk }), (e) => e.code === 'RISK_CONTROL')
  const net = async () => { throw new TypeError('down') }
  await assert.rejects(() => webRead({ url: 'https://example.com', fetchImpl: net }), (e) => e.code === 'NETWORK')
})
