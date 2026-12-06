import test from 'node:test'
import assert from 'node:assert/strict'
import { postComment } from '../src/commands/comment.js'
import { postDynamic } from '../src/commands/dynamic.js'

const COOKIE = 'SESSDATA=sess; bili_jct=csrf-token; buvid3=buvid'
const WBI_IMAGES = {
  img_url: 'https://i0.hdslb.com/bfs/wbi/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa.png',
  sub_url: 'https://i0.hdslb.com/bfs/wbi/bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb.png'
}
const NAV_OK = { code: 0, data: { isLogin: true, wbi_img: WBI_IMAGES } }
const COMMENT_OK = { code: 0, data: { rpid: '322299281793' } }
const DYNAMIC_OK = { code: 0, data: { dynamic_id: '1044400681921806345', dynamic_id_str: '1044400681921806345' } }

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
    if (target.includes('/dynamic_svr/v1/dynamic_svr/create')) return jsonResponse(dynamic)
    throw new Error(`unexpected request: ${target}`)
  }
  return { requests, fetchImpl }
}

const formOf = (request) => Object.fromEntries(new URLSearchParams(request.body ?? ''))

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

test('postComment go fetches nav, signs the body and returns rpid', async () => {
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
  assert.match(addUrl.searchParams.get('w_rid') ?? '', /^[0-9a-f]{32}$/)
  assert.match(addUrl.searchParams.get('wts') ?? '', /^\d+$/)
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

test('postComment requires exactly one of dry and go', async () => {
  for (const modes of [{}, { dry: false, go: false }, { dry: true, go: true }]) {
    const { state, fetchImpl } = countingFetch()
    await assert.rejects(
      () => postComment({ oid: 1, message: 'hi', cookie: COOKIE, fetchImpl, ...modes }),
      (error) => error.code === 'BAD_ARGUMENTS',
      `expected BAD_ARGUMENTS for ${JSON.stringify(modes)}`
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
      (error) => error.code === code && error.details?.field === field,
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
      (error) => error.code === 'BAD_CREDENTIALS',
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

test('postComment throws UNCONFIRMED when a successful response has no rpid', async () => {
  for (const comment of [{ code: 0, data: {} }, { code: 0 }, { code: 0, data: { rpid: '' } }]) {
    const { fetchImpl } = stubFetch({ comment })
    await assert.rejects(
      () => postComment({ oid: 1, message: 'hi', go: true, cookie: COOKIE, fetchImpl }),
      (error) => error.code === 'UNCONFIRMED' && typeof error.requestId === 'string',
      `expected UNCONFIRMED for ${JSON.stringify(comment)}`
    )
  }
})

test('postDynamic dry-run returns a masked body without fetching', async () => {
  const { state, fetchImpl } = countingFetch()
  const result = await postDynamic({ text: '你好', dry: true, cookie: COOKIE, fetchImpl })
  assert.equal(result.ok, true)
  assert.equal(result.code, 0)
  assert.equal(result.message, 'dry-run')
  assert.equal(typeof result.requestId, 'string')
  assert.deepEqual(result.data, {
    dry: true,
    body: {
      dynamic_id: 0,
      type: 4,
      rid: 0,
      content: '你好',
      up_choose_comment: 0,
      up_close_comment: 0,
      csrf_token: '***',
      csrf: '***'
    }
  })
  assert.equal(state.calls, 0)
})

test('postDynamic posts the form and returns a 19-digit dynamic id', async () => {
  const { requests, fetchImpl } = stubFetch()
  const result = await postDynamic({ text: '你好', go: true, cookie: COOKIE, fetchImpl })
  assert.equal(result.ok, true)
  assert.equal(result.code, 0)
  assert.equal(result.message, 'OK')
  assert.equal(typeof result.requestId, 'string')
  assert.equal(result.data.dynamicId, '1044400681921806345')
  assert.equal(requests.length, 1)

  const [request] = requests
  assert.equal(request.method, 'POST')
  const url = new URL(request.url)
  assert.equal(url.origin, 'https://api.vc.bilibili.com')
  assert.equal(url.pathname, '/dynamic_svr/v1/dynamic_svr/create')
  assert.equal(url.search, '')
  assert.equal(request.headers.referer, 'https://t.bilibili.com/')
  assert.equal(request.headers.cookie, COOKIE)
  assert.match(request.headers['content-type'] ?? '', /application\/x-www-form-urlencoded/)

  const form = formOf(request)
  assert.equal(form.dynamic_id, '0')
  assert.equal(form.type, '4')
  assert.equal(form.rid, '0')
  assert.equal(form.content, '你好')
  assert.equal(form.up_choose_comment, '0')
  assert.equal(form.up_close_comment, '0')
  assert.equal(form.csrf_token, 'csrf-token')
  assert.equal(form.csrf, 'csrf-token')
})

test('postDynamic rejects invalid text, missing csrf and missing mode', async () => {
  const cases = [
    { text: '', dry: true, cookie: COOKIE, code: 'BAD_ARGUMENTS' },
    { text: '   ', dry: true, cookie: COOKIE, code: 'BAD_ARGUMENTS' },
    { text: 'a'.repeat(301), dry: true, cookie: COOKIE, code: 'BAD_ARGUMENTS' },
    { text: 42, dry: true, cookie: COOKIE, code: 'BAD_ARGUMENTS' },
    { text: 'hi', dry: true, cookie: 'SESSDATA=sess', code: 'BAD_CREDENTIALS' },
    { text: 'hi', dry: true, cookie: undefined, code: 'BAD_CREDENTIALS' },
    { text: 'hi', cookie: COOKIE, code: 'BAD_ARGUMENTS' },
    { text: 'hi', dry: false, go: false, cookie: COOKIE, code: 'BAD_ARGUMENTS' },
    { text: 'hi', dry: true, go: true, cookie: COOKIE, code: 'BAD_ARGUMENTS' }
  ]
  for (const { code, ...input } of cases) {
    const { state, fetchImpl } = countingFetch()
    await assert.rejects(
      () => postDynamic({ ...input, fetchImpl }),
      (error) => error.code === code,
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
  assert.equal(requests.length, 1)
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

test('postDynamic throws UNCONFIRMED when no dynamic id is returned', async () => {
  for (const dynamic of [{ code: 0, data: {} }, { code: 0 }, { code: 0, data: { dynamic_id: '', dynamic_id_str: '' } }]) {
    const { fetchImpl } = stubFetch({ dynamic })
    await assert.rejects(
      () => postDynamic({ text: 'hi', go: true, cookie: COOKIE, fetchImpl }),
      (error) => error.code === 'UNCONFIRMED' && typeof error.requestId === 'string',
      `expected UNCONFIRMED for ${JSON.stringify(dynamic)}`
    )
  }
})
