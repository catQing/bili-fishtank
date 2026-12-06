import test from 'node:test'
import assert from 'node:assert/strict'
import { requestJson } from '../src/http-client.js'

test('returns parsed JSON and sends cookies', async () => {
  let seen
  const fetchImpl = async (url, init) => {
    seen = { url: String(url), init }
    return new Response(JSON.stringify({ code: 0, message: 'OK', data: { ok: 1 } }), {
      status: 200,
      headers: { 'content-type': 'application/json' }
    })
  }
  const out = await requestJson({
    url: 'https://api.bilibili.com/x/web-interface/nav',
    cookie: 'SESSDATA=test',
    fetchImpl
  })
  assert.equal(out.code, 0)
  assert.match(seen.init.headers.cookie, /SESSDATA=test/)
})

test('maps HTTP 412 to a retryable risk error', async () => {
  const fetchImpl = async () => new Response('blocked', { status: 412 })
  await assert.rejects(
    () => requestJson({ url: 'https://api.bilibili.com/x/web-interface/nav', fetchImpl }),
    (error) => error.code === 'RISK_CONTROL' && error.retryable === true
  )
})

test('maps Bilibili code -352 to a risk error', async () => {
  const fetchImpl = async () => new Response(JSON.stringify({ code: -352, message: 'risk' }), { status: 200 })
  await assert.rejects(
    () => requestJson({ url: 'https://api.bilibili.com/x/web-interface/nav', fetchImpl }),
    (error) => error.code === 'RISK_CONTROL'
  )
})

test('encodes query params with %20, not +', async () => {
  let seen
  const fetchImpl = async (url) => {
    seen = String(url)
    return new Response(JSON.stringify({ code: 0 }), { status: 200 })
  }
  await requestJson({
    url: 'https://api.bilibili.com/x/test',
    params: { q: 'one one', zh: '五一四' },
    fetchImpl
  })
  assert.match(seen, /q=one%20one/)
  assert.match(seen, /zh=%E4%BA%94%E4%B8%80%E5%9B%9B/)
})
