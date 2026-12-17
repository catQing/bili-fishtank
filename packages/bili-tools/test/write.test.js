import test from 'node:test'
import assert from 'node:assert/strict'
import { postComment } from '../src/commands/comment.js'
import { postDynamic, removeDynamic } from '../src/commands/dynamic.js'

const COOKIE = 'SESSDATA=sess; bili_jct=csrf-token; buvid3=buvid'
const NAV_OK = { code: 0, data: { isLogin: true } }
const COMMENT_OK = { code: 0, data: { rpid: '322299281793' } }
const UNSAFE_ID = Number.MAX_SAFE_INTEGER + 1
const DYNAMIC_ID = '1044400681921806345'
const DYNAMIC_OK = { code: 0, data: { dyn_id_str: DYNAMIC_ID, dyn_id: UNSAFE_ID } }

const jsonResponse = (body) => new Response(JSON.stringify(body), { status: 200 })

function stubFetch({ nav = NAV_OK, comment = COMMENT_OK, dynamic = DYNAMIC_OK } = {}) {
  const requests = []
  const fetchImpl = async (url, init = {}) => {
    const target = String(url)
    requests.push({
      url: target,
      method: init.method ?? 'GET',
      headers: init.headers ?? {},
      body: init.body ?? null
    })
    if (target.includes('/x/web-interface/nav')) return jsonResponse(nav)
    if (target.includes('/x/v2/reply/add')) return jsonResponse(comment)
    if (target.includes('/x/dynamic/feed/create/dyn')) return jsonResponse(dynamic)
    throw new Error(`unexpected request: ${target}`)
  }
  return { requests, fetchImpl }
}

// comment 的写失败需要 nav 成功后再触发；dynamic 只有一次写请求。
function stubCommentFailure(failure) {
  const state = { calls: 0 }
  const fetchImpl = async (url) => {
    state.calls += 1
    if (String(url).includes('/x/web-interface/nav')) return jsonResponse(NAV_OK)
    return failure()
  }
  return { state, fetchImpl }
}

const formOf = (request) => Object.fromEntries(new URLSearchParams(request.body ?? ''))
const isUnconfirmed = (error) =>
  error.code === 'UNCONFIRMED' &&
  error.retryable === false &&
  typeof error.requestId === 'string'

function countingFetch() {
  const state = { calls: 0 }
  const fetchImpl = async () => {
    state.calls += 1
    throw new Error('should not fetch')
  }
  return { state, fetchImpl }
}

test('postComment dry-run returns a masked body without fetching', async () => {
  const { state, fetchImpl } = countingFetch()
  const result = await postComment({
    oid: '117710809734696',
    bvid: 'BV1Mr1ezGEva',
    message: '晚安',
    root: '10',
    parent: '11',
    dry: true,
    cookie: COOKIE,
    fetchImpl
  })
  assert.equal(result.ok, true)
  assert.equal(result.code, 0)
  assert.equal(result.message, 'dry-run')
  assert.equal(typeof result.requestId, 'string')
  assert.deepEqual(result.data, {
    dry: true,
    body: {
      type: '1',
      oid: '117710809734696',
      message: '晚安',
      plat: '1',
      csrf: '***',
      root: '10',
      parent: '11'
    }
  })
  assert.equal(state.calls, 0)
})

test('postComment go fetches nav and posts the form without WBI parameters', async () => {
  const { requests, fetchImpl } = stubFetch()
  const result = await postComment({
    oid: '117710809734696',
    bvid: 'BV1Mr1ezGEva',
    message: '晚安',
    go: true,
    cookie: COOKIE,
    fetchImpl
  })
  assert.equal(result.ok, true)
  assert.equal(result.code, 0)
  assert.equal(result.message, 'OK')
  assert.equal(typeof result.requestId, 'string')
  assert.equal(result.data.rpid, '322299281793')
  assert.equal(requests.length, 2)

  const [nav, add] = requests
  assert.equal(new URL(nav.url).pathname, '/x/web-interface/nav')
  assert.equal(nav.headers.cookie, COOKIE)

  const addUrl = new URL(add.url)
  assert.equal(add.method, 'POST')
  assert.equal(addUrl.origin, 'https://api.bilibili.com')
  assert.equal(addUrl.pathname, '/x/v2/reply/add')
  assert.equal(addUrl.search, '')
  assert.equal(addUrl.searchParams.has('w_rid'), false)
  assert.equal(addUrl.searchParams.has('wts'), false)
  assert.equal(add.headers.referer, 'https://www.bilibili.com/video/BV1Mr1ezGEva/')
  assert.equal(add.headers.cookie, COOKIE)
  assert.match(add.headers['content-type'] ?? '', /application\/x-www-form-urlencoded/)

  const form = formOf(add)
  assert.equal(form.type, '1')
  assert.equal(form.oid, '117710809734696')
  assert.equal(form.message, '晚安')
  assert.equal(form.plat, '1')
  assert.equal(form.csrf, 'csrf-token')
  assert.equal(form.root, undefined)
  assert.equal(form.parent, undefined)
})

test('postComment falls back to the homepage referer and forwards root/parent', async () => {
  const { requests, fetchImpl } = stubFetch()
  await postComment({
    oid: '42',
    message: '回复',
    type: 17,
    root: '10',
    parent: '11',
    go: true,
    cookie: COOKIE,
    fetchImpl
  })
  assert.equal(requests[1].headers.referer, 'https://www.bilibili.com/')
  const form = formOf(requests[1])
  assert.equal(form.type, '17')
  assert.equal(form.root, '10')
  assert.equal(form.parent, '11')
})

test('postComment requires exactly one boolean dry or go', async () => {
  const modes = [
    {},
    { dry: false, go: false },
    { dry: true, go: true },
    { dry: 'false' },
    { dry: 1 },
    { go: 'true' },
    { go: 1 },
    { dry: false, go: 'true' }
  ]
  for (const mode of modes) {
    const { state, fetchImpl } = countingFetch()
    await assert.rejects(
      () => postComment({ oid: 1, message: 'hi', cookie: COOKIE, fetchImpl, ...mode }),
      (error) => error.code === 'BAD_ARGUMENTS' && typeof error.requestId === 'string',
      `expected BAD_ARGUMENTS for ${JSON.stringify(mode)}`
    )
    assert.equal(state.calls, 0)
  }
})

test('postComment rejects invalid fields before fetching', async () => {
  const cases = [
    ['message', '', 'BAD_ARGUMENTS'],
    ['message', '   ', 'BAD_ARGUMENTS'],
    ['message', 'a'.repeat(1001), 'BAD_ARGUMENTS'],
    ['message', 42, 'BAD_ARGUMENTS'],
    ['oid', 0, 'BAD_ARGUMENTS'],
    ['oid', 'abc', 'BAD_ARGUMENTS'],
    ['oid', 1.5, 'BAD_ARGUMENTS'],
    ['bvid', 'BV123', 'BAD_ARGUMENTS'],
    ['bvid', 123, 'BAD_ARGUMENTS'],
    ['type', '1', 'BAD_ARGUMENTS'],
    ['type', 2, 'BAD_ARGUMENTS'],
    ['type', 1.5, 'BAD_ARGUMENTS'],
    ['root', 0, 'BAD_ARGUMENTS'],
    ['root', 'abc', 'BAD_ARGUMENTS'],
    ['parent', -1, 'BAD_ARGUMENTS']
  ]
  for (const [field, value, code] of cases) {
    const { state, fetchImpl } = countingFetch()
    await assert.rejects(
      () => postComment({ oid: 1, message: 'hi', dry: true, cookie: COOKIE, fetchImpl, [field]: value }),
      (error) => error.code === code && error.details?.field === field && typeof error.requestId === 'string',
      `expected ${code} for ${field}=${String(value)}`
    )
    assert.equal(state.calls, 0, `expected no fetch for ${field}=${String(value)}`)
  }
})

test('postComment requires bili_jct in the cookie', async () => {
  for (const cookie of [undefined, '', 'SESSDATA=sess', 'bili_jct=; SESSDATA=sess']) {
    const { state, fetchImpl } = countingFetch()
    await assert.rejects(
      () => postComment({ oid: 1, message: 'hi', dry: true, cookie, fetchImpl }),
      (error) =>
        error.code === 'BAD_CREDENTIALS' &&
        error.details?.field === 'bili_jct' &&
        typeof error.requestId === 'string',
      `expected BAD_CREDENTIALS for cookie=${String(cookie)}`
    )
    assert.equal(state.calls, 0)
  }
})

test('postComment throws NOT_LOGGED_IN when nav is not logged in', async () => {
  const navBodies = [
    { code: -101, message: 'not login' },
    { code: 0, data: { isLogin: false } }
  ]
  for (const nav of navBodies) {
    const { requests, fetchImpl } = stubFetch({ nav })
    await assert.rejects(
      () => postComment({ oid: 1, message: 'hi', go: true, cookie: COOKIE, fetchImpl }),
      (error) => error.code === 'NOT_LOGGED_IN' && typeof error.requestId === 'string'
    )
    assert.equal(requests.length, 1)
  }
})

test('postComment maps non-zero codes to COMMENT_FAILED', async () => {
  const { requests, fetchImpl } = stubFetch({ comment: { code: -400, message: 'bad request' } })
  await assert.rejects(
    () => postComment({ oid: 1, message: 'hi', go: true, cookie: COOKIE, fetchImpl }),
    (error) =>
      error.code === 'COMMENT_FAILED' &&
      error.details?.code === -400 &&
      error.details?.message === 'bad request' &&
      typeof error.requestId === 'string'
  )
  assert.equal(requests.length, 2)
})

test('postComment preserves RISK_CONTROL on a risk-controlled comment response', async () => {
  const { fetchImpl } = stubFetch({ comment: { code: -412, message: 'risk' } })
  await assert.rejects(
    () => postComment({ oid: 1, message: 'hi', go: true, cookie: COOKIE, fetchImpl }),
    (error) =>
      error.code === 'RISK_CONTROL' &&
      error.retryable === true &&
      typeof error.requestId === 'string'
  )
})

test('postComment prefers rpid_str over rpid and falls back when rpid_str is blank', async () => {
  const preferred = stubFetch({
    comment: { code: 0, data: { rpid_str: DYNAMIC_ID, rpid: 123 } }
  })
  const first = await postComment({
    oid: 1,
    message: 'hi',
    go: true,
    cookie: COOKIE,
    fetchImpl: preferred.fetchImpl
  })
  assert.equal(first.data.rpid, DYNAMIC_ID)

  const fallback = stubFetch({ comment: { code: 0, data: { rpid_str: '', rpid: '456' } } })
  const second = await postComment({
    oid: 1,
    message: 'hi',
    go: true,
    cookie: COOKIE,
    fetchImpl: fallback.fetchImpl
  })
  assert.equal(second.data.rpid, '456')
})

test('postComment throws UNCONFIRMED for missing or invalid receipt ids', async () => {
  const commentBodies = [
    { code: 0, data: {} },
    { code: 0 },
    { code: 0, data: { rpid: 0 } },
    { code: 0, data: { rpid: '   ' } },
    { code: 0, data: { rpid: 'abc' } },
    { code: 0, data: { rpid: 1.5 } },
    { code: 0, data: { rpid: UNSAFE_ID } }
  ]
  for (const comment of commentBodies) {
    const { fetchImpl } = stubFetch({ comment })
    await assert.rejects(
      () => postComment({ oid: 1, message: 'hi', go: true, cookie: COOKIE, fetchImpl }),
      isUnconfirmed,
      `expected UNCONFIRMED for ${JSON.stringify(comment)}`
    )
  }
})

test('postComment converts write network failures to a non-retryable UNCONFIRMED', async () => {
  const { state, fetchImpl } = stubCommentFailure(() => {
    throw new TypeError('network down')
  })
  await assert.rejects(
    () => postComment({ oid: 1, message: 'hi', go: true, cookie: COOKIE, fetchImpl }),
    (error) => isUnconfirmed(error) && error.cause?.code === 'NETWORK'
  )
  assert.equal(state.calls, 2)
})

test('postComment converts write 5xx failures to a non-retryable UNCONFIRMED', async () => {
  const { state, fetchImpl } = stubCommentFailure(() => new Response('oops', { status: 500 }))
  await assert.rejects(
    () => postComment({ oid: 1, message: 'hi', go: true, cookie: COOKIE, fetchImpl }),
    (error) => isUnconfirmed(error) && error.cause?.code === 'HTTP_ERROR' && error.cause?.retryable === true
  )
  assert.equal(state.calls, 2)
})

test('postDynamic dry-run returns the structured contents body without fetching', async () => {
  const { state, fetchImpl } = countingFetch()
  const result = await postDynamic({ text: '你好', dry: true, cookie: COOKIE, fetchImpl })
  assert.equal(result.ok, true)
  assert.equal(result.code, 0)
  assert.equal(result.message, 'dry-run')
  assert.equal(typeof result.requestId, 'string')
  assert.deepEqual(result.data.body, {
    dyn_req: {
      content: { contents: [{ raw_text: '你好', type: 1, biz_id: '' }] },
      scene: 1,
      meta: { app_meta: { from: 'create.dynamic.web', mobi_app: 'web' } }
    }
  })
  assert.equal(state.calls, 0)
})

test('postDynamic posts JSON contents to the new create/dyn API and prefers a 19-digit dyn_id_str', async () => {
  const { requests, fetchImpl } = stubFetch()
  const result = await postDynamic({ text: '你好', go: true, cookie: COOKIE, fetchImpl })
  assert.equal(result.ok, true)
  assert.equal(result.code, 0)
  assert.equal(result.message, 'OK')
  assert.equal(typeof result.requestId, 'string')
  assert.equal(result.data.dynamicId, DYNAMIC_ID)
  assert.notEqual(String(DYNAMIC_OK.data.dyn_id), DYNAMIC_ID)
  const createReq = requests.find((r) => r.url.includes('/x/dynamic/feed/create/dyn'))
  assert.ok(createReq, 'should call create/dyn')
  assert.equal(createReq.method, 'POST')
  const url = new URL(createReq.url)
  assert.equal(url.origin, 'https://api.bilibili.com')
  assert.equal(url.pathname, '/x/dynamic/feed/create/dyn')
  assert.match(url.search, /csrf=csrf-token/)
  assert.equal(createReq.headers.referer, 'https://t.bilibili.com/')
  assert.equal(createReq.headers.cookie, COOKIE)
  assert.match(createReq.headers['content-type'] ?? '', /application\/json/)
  assert.deepEqual(JSON.parse(createReq.body), {
    dyn_req: {
      content: { contents: [{ raw_text: '你好', type: 1, biz_id: '' }] },
      scene: 1,
      meta: { app_meta: { from: 'create.dynamic.web', mobi_app: 'web' } }
    }
  })
})

test('postDynamic adds a structured @ node when atMid/atName are given', async () => {
  const { requests, fetchImpl } = stubFetch()
  const result = await postDynamic({ text: '看这个', atMid: '504642829', atName: '清寒Nay', go: true, cookie: COOKIE, fetchImpl })
  assert.equal(result.ok, true)
  const createReq = requests.find((r) => r.url.includes('/x/dynamic/feed/create/dyn'))
  const body = JSON.parse(createReq.body)
  assert.deepEqual(body.dyn_req.content.contents, [
    { raw_text: '看这个\n', type: 1, biz_id: '' },
    { raw_text: '@清寒Nay ', type: 2, biz_id: '504642829' }
  ])
})

test('postDynamic can mention without text and rejects a missing atName', async () => {
  const { requests, fetchImpl } = stubFetch()
  const out = await postDynamic({ text: '', atMid: '504642829', atName: '清寒Nay', go: true, cookie: COOKIE, fetchImpl })
  assert.equal(out.ok, true)
  const createReq = requests.find((r) => r.url.includes('/x/dynamic/feed/create/dyn'))
  const body = JSON.parse(createReq.body)
  assert.deepEqual(body.dyn_req.content.contents, [{ raw_text: '@清寒Nay ', type: 2, biz_id: '504642829' }])
  await assert.rejects(
    () => postDynamic({ text: 'hi', atMid: '504642829', atName: '  ', dry: true, cookie: COOKIE, fetchImpl }),
    (error) => error.code === 'BAD_ARGUMENTS'
  )
  await assert.rejects(
    () => postDynamic({ text: 'hi', atMid: 'abc', atName: 'x', dry: true, cookie: COOKIE, fetchImpl }),
    (error) => error.code === 'BAD_ARGUMENTS'
  )
})

test('postDynamic falls back to a safe dyn_id when dyn_id_str is blank', async () => {
  const { fetchImpl } = stubFetch({ dynamic: { code: 0, data: { dyn_id_str: '', dyn_id: 123 } } })
  const result = await postDynamic({ text: 'hi', go: true, cookie: COOKIE, fetchImpl })
  assert.equal(result.data.dynamicId, '123')
})

test('postDynamic rejects invalid text, csrf and modes before fetching', async () => {
  const cases = [
    { text: '', dry: true, cookie: COOKIE, code: 'BAD_ARGUMENTS' },
    { text: '   ', dry: true, cookie: COOKIE, code: 'BAD_ARGUMENTS' },
    { text: 'a'.repeat(301), dry: true, cookie: COOKIE, code: 'BAD_ARGUMENTS' },
    { text: 42, dry: true, cookie: COOKIE, code: 'BAD_ARGUMENTS' },
    { text: 'hi', dry: true, cookie: 'SESSDATA=sess', code: 'BAD_CREDENTIALS' },
    { text: 'hi', dry: true, cookie: undefined, code: 'BAD_CREDENTIALS' },
    { text: 'hi', cookie: COOKIE, code: 'BAD_ARGUMENTS' },
    { text: 'hi', dry: false, go: false, cookie: COOKIE, code: 'BAD_ARGUMENTS' },
    { text: 'hi', dry: true, go: true, cookie: COOKIE, code: 'BAD_ARGUMENTS' },
    { text: 'hi', dry: 'true', cookie: COOKIE, code: 'BAD_ARGUMENTS' },
    { text: 'hi', go: 1, cookie: COOKIE, code: 'BAD_ARGUMENTS' }
  ]
  for (const { code, ...input } of cases) {
    const { state, fetchImpl } = countingFetch()
    await assert.rejects(
      () => postDynamic({ ...input, fetchImpl }),
      (error) => error.code === code && typeof error.requestId === 'string',
      `expected ${code} for ${JSON.stringify(input)}`
    )
    assert.equal(state.calls, 0, `expected no fetch for ${JSON.stringify(input)}`)
  }
})

test('postDynamic maps non-zero codes to DYNAMIC_FAILED', async () => {
  const { requests, fetchImpl } = stubFetch({ dynamic: { code: -400, message: 'bad request' } })
  await assert.rejects(
    () => postDynamic({ text: 'hi', go: true, cookie: COOKIE, fetchImpl }),
    (error) =>
      error.code === 'DYNAMIC_FAILED' &&
      error.details?.code === -400 &&
      error.details?.message === 'bad request' &&
      typeof error.requestId === 'string'
  )
  assert.equal(requests.filter((r) => r.url.includes('/x/dynamic/feed/create/dyn')).length, 1)
})

test('postDynamic preserves RISK_CONTROL on a risk-controlled response', async () => {
  const { fetchImpl } = stubFetch({ dynamic: { code: -412, message: 'risk' } })
  await assert.rejects(
    () => postDynamic({ text: 'hi', go: true, cookie: COOKIE, fetchImpl }),
    (error) =>
      error.code === 'RISK_CONTROL' &&
      error.retryable === true &&
      typeof error.requestId === 'string'
  )
})

test('postDynamic throws UNCONFIRMED for missing or invalid receipt ids', async () => {
  const dynamicBodies = [
    { code: 0, data: {} },
    { code: 0 },
    { code: 0, data: { dyn_id: 0 } },
    { code: 0, data: { dyn_id_str: '   ' } },
    { code: 0, data: { dyn_id_str: 'abc' } },
    { code: 0, data: { dyn_id_str: '0' } },
    { code: 0, data: { dyn_id: UNSAFE_ID } },
    { code: 0, data: { dyn_id_str: '', dyn_id: UNSAFE_ID } }
  ]
  for (const dynamic of dynamicBodies) {
    const { fetchImpl } = stubFetch({ dynamic })
    await assert.rejects(
      () => postDynamic({ text: 'hi', go: true, cookie: COOKIE, fetchImpl }),
      isUnconfirmed,
      `expected UNCONFIRMED for ${JSON.stringify(dynamic)}`
    )
  }
})

test('postDynamic converts write network failures to a non-retryable UNCONFIRMED', async () => {
  const fetchImpl = async () => {
    throw new TypeError('network down')
  }
  await assert.rejects(
    () => postDynamic({ text: 'hi', go: true, cookie: COOKIE, fetchImpl }),
    (error) => isUnconfirmed(error) && error.cause?.code === 'NETWORK'
  )
})

test('postDynamic converts write 5xx failures to a non-retryable UNCONFIRMED', async () => {
  const fetchImpl = async () => new Response('oops', { status: 500 })
  await assert.rejects(
    () => postDynamic({ text: 'hi', go: true, cookie: COOKIE, fetchImpl }),
    (error) => isUnconfirmed(error) && error.cause?.code === 'HTTP_ERROR' && error.cause?.retryable === true
  )
})

test('postDynamic keeps non-retryable 4xx HTTP errors', async () => {
  const fetchImpl = async () => new Response('bad', { status: 400 })
  await assert.rejects(
    () => postDynamic({ text: 'hi', go: true, cookie: COOKIE, fetchImpl }),
    (error) =>
      error.code === 'HTTP_ERROR' &&
      error.retryable === false &&
      typeof error.requestId === 'string'
  )
})

test('removeDynamic dry-run needs no fetch and validates input', async () => {
  const { state, fetchImpl } = countingFetch()
  const out = await removeDynamic({ dynamicId: '1282793468764094471', dry: true, cookie: COOKIE, fetchImpl })
  assert.equal(out.ok, true)
  assert.equal(out.message, 'dry-run')
  assert.deepEqual(out.data, { dry: true, action: 'rm', dynamicId: '1282793468764094471' })
  assert.equal(state.calls, 0)
  await assert.rejects(() => removeDynamic({ dynamicId: '', dry: true, cookie: COOKIE, fetchImpl }), (e) => e.code === 'BAD_ARGUMENTS')
  await assert.rejects(() => removeDynamic({ dynamicId: 'abc', go: true, cookie: COOKIE, fetchImpl }), (e) => e.code === 'BAD_ARGUMENTS')
  await assert.rejects(() => removeDynamic({ dynamicId: '1', go: true, cookie: 'SESSDATA=x', fetchImpl }), (e) => e.code === 'BAD_CREDENTIALS')
  await assert.rejects(() => removeDynamic({ dynamicId: '1', cookie: COOKIE, fetchImpl }), (e) => e.code === 'BAD_ARGUMENTS')
})

test('removeDynamic posts multipart form to rm_dynamic', async () => {
  const requests = []
  const fetchImpl = async (url, init = {}) => {
    requests.push({ url: String(url), init })
    return jsonResponse({ code: 0, message: 'OK', data: {} })
  }
  const out = await removeDynamic({ dynamicId: '1282793468764094471', go: true, cookie: COOKIE, fetchImpl })
  assert.equal(out.ok, true)
  assert.equal(out.message, 'OK')
  assert.equal(requests.length, 1)
  const [req] = requests
  assert.match(req.url, /rm_dynamic/)
  assert.equal(req.init.method, 'POST')
  assert.ok(req.init.body instanceof FormData)
  assert.equal(req.init.body.get('dynamic_id'), '1282793468764094471')
  assert.equal(req.init.body.get('csrf'), 'csrf-token')
  assert.equal(req.init.body.get('csrf_token'), 'csrf-token')
})

test('removeDynamic treats 500404 as already deleted and maps other failures', async () => {
  const already = async () => jsonResponse({ code: 500404, message: '已经删除过该动态' })
  const out = await removeDynamic({ dynamicId: '1', go: true, cookie: COOKIE, fetchImpl: already })
  assert.equal(out.ok, true)
  assert.equal(out.message, 'already-deleted')
  assert.equal(out.data.alreadyDeleted, true)

  const failed = async () => jsonResponse({ code: 500406, message: '动态不是自己的' })
  await assert.rejects(
    () => removeDynamic({ dynamicId: '1', go: true, cookie: COOKIE, fetchImpl: failed }),
    (e) => e.code === 'DYNAMIC_DELETE_FAILED' && e.details?.code === 500406
  )

  const risk = async () => new Response('', { status: 412 })
  await assert.rejects(
    () => removeDynamic({ dynamicId: '1', go: true, cookie: COOKIE, fetchImpl: risk }),
    (e) => e.code === 'RISK_CONTROL' && e.retryable === true
  )

  const net = async () => { throw new TypeError('net down') }
  await assert.rejects(
    () => removeDynamic({ dynamicId: '1', go: true, cookie: COOKIE, fetchImpl: net }),
    (e) => e.code === 'UNCONFIRMED' && e.cause?.code === 'NETWORK'
  )
})
