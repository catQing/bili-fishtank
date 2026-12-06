import test from 'node:test'
import assert from 'node:assert/strict'
import { requestJson } from '../src/http-client.js'

const API = 'https://api.bilibili.com/x/web-interface/nav'

const jsonResponse = (payload, status = 200) =>
  new Response(JSON.stringify(payload), {
    status,
    headers: { 'content-type': 'application/json' }
  })

test('returns parsed JSON and sends cookies', async () => {
  let seen
  const fetchImpl = async (url, init) => {
    seen = { url: String(url), init }
    return jsonResponse({ code: 0, message: 'OK', data: { ok: 1 } })
  }
  const out = await requestJson({
    url: API,
    cookie: 'SESSDATA=test',
    fetchImpl
  })
  assert.equal(out.code, 0)
  assert.match(seen.init.headers.cookie, /SESSDATA=test/)
})

test('sends default user-agent, referer, and accept headers', async () => {
  let seen
  const fetchImpl = async (url, init) => {
    seen = init
    return jsonResponse({ code: 0 })
  }
  await requestJson({ url: API, fetchImpl })
  assert.ok(seen.headers['user-agent'])
  assert.match(seen.headers['user-agent'], /Mozilla\/5\.0/)
  assert.equal(seen.headers.referer, 'https://www.bilibili.com/')
  assert.ok(seen.headers.accept)
  assert.match(seen.headers.accept, /application\/json/)
})

test('maps HTTP 412 to a retryable risk error', async () => {
  const fetchImpl = async () => new Response('blocked', { status: 412 })
  await assert.rejects(
    () => requestJson({ url: API, fetchImpl }),
    (error) => error.code === 'RISK_CONTROL' && error.retryable === true
  )
})

test('maps HTTP 429 to a retryable risk error', async () => {
  const fetchImpl = async () => new Response('slow down', { status: 429 })
  await assert.rejects(
    () => requestJson({ url: API, fetchImpl }),
    (error) => error.code === 'RISK_CONTROL' && error.retryable === true
  )
})

test('maps HTTP 500 JSON to HTTP_ERROR with retryable true', async () => {
  const fetchImpl = async () => jsonResponse({ code: -500, message: 'boom' }, 500)
  await assert.rejects(
    () => requestJson({ url: API, fetchImpl }),
    (error) =>
      error.code === 'HTTP_ERROR' &&
      error.retryable === true &&
      error.details.status === 500 &&
      error.details.payload.code === -500
  )
})

test('maps HTTP 404 JSON to HTTP_ERROR with retryable false', async () => {
  const fetchImpl = async () => jsonResponse({ code: -404, message: 'not found' }, 404)
  await assert.rejects(
    () => requestJson({ url: API, fetchImpl }),
    (error) =>
      error.code === 'HTTP_ERROR' &&
      error.retryable === false &&
      error.details.status === 404 &&
      error.details.payload.code === -404
  )
})

test('maps HTTP 500 HTML to HTTP_ERROR with retryable true', async () => {
  const fetchImpl = async () => new Response('<html>oops</html>', { status: 500 })
  await assert.rejects(
    () => requestJson({ url: API, fetchImpl }),
    (error) => error.code === 'HTTP_ERROR' && error.retryable === true && error.details.status === 500
  )
})

test('maps fetch rejection to a retryable NETWORK error', async () => {
  const fetchImpl = async () => {
    throw new Error('socket hang up')
  }
  await assert.rejects(
    () => requestJson({ url: API, fetchImpl }),
    (error) => error.code === 'NETWORK' && error.retryable === true
  )
})

test('maps response body read failure to a retryable NETWORK error', async () => {
  const fetchImpl = async () => ({
    status: 200,
    ok: true,
    text: async () => {
      throw new Error('aborted')
    }
  })
  await assert.rejects(
    () => requestJson({ url: API, fetchImpl }),
    (error) => error.code === 'NETWORK' && error.retryable === true && error.message === '读取响应失败'
  )
})

test('maps HTTP 200 HTML to NON_JSON with retryable false', async () => {
  const fetchImpl = async () => new Response('<html>nope</html>', { status: 200 })
  await assert.rejects(
    () => requestJson({ url: API, fetchImpl }),
    (error) => error.code === 'NON_JSON' && error.retryable === false
  )
})

for (const code of [10031, -352, -412, -799, -509, -10403]) {
  test(`maps Bilibili risk code ${code} to a risk error`, async () => {
    const fetchImpl = async () => jsonResponse({ code, message: 'risk' })
    await assert.rejects(
      () => requestJson({ url: API, fetchImpl }),
      (error) => error.code === 'RISK_CONTROL' && error.retryable === true && error.details.code === code
    )
  })
}

test('encodes query params with %20, not +', async () => {
  let seen
  const fetchImpl = async (url) => {
    seen = String(url)
    return jsonResponse({ code: 0 })
  }
  await requestJson({
    url: 'https://api.bilibili.com/x/test',
    params: { q: 'one one', zh: '五一四' },
    fetchImpl
  })
  assert.match(seen, /q=one%20one/)
  assert.match(seen, /zh=%E4%BA%94%E4%B8%80%E5%9B%9B/)
})
