import test from 'node:test'
import assert from 'node:assert/strict'
import { decideLike } from '../src/commands/like.js'
import { dealFavorite } from '../src/commands/fav.js'
import { modifyFollow } from '../src/commands/follow.js'

const COOKIE = 'SESSDATA=sess; bili_jct=csrf-token; buvid3=buvid'
const BVID = 'BV1Mr1ezGEva'
const AID = '1044400681921806345'
const MEDIA_ID = '1044400681921806346'
const FID = '1044400681921806347'
const UNSAFE_ID = Number.MAX_SAFE_INTEGER + 1

const jsonResponse = (body) => new Response(JSON.stringify(body), { status: 200 })

function stubFetch(payload) {
  const requests = []
  const fetchImpl = async (url, init = {}) => {
    requests.push({
      url: String(url),
      method: init.method ?? 'GET',
      headers: init.headers ?? {},
      body: init.body ?? null
    })
    return jsonResponse(payload)
  }
  return { requests, fetchImpl }
}

function countingFetch() {
  const state = { calls: 0 }
  const fetchImpl = async () => {
    state.calls += 1
    throw new Error('should not fetch')
  }
  return { state, fetchImpl }
}

const formOf = (request) => Object.fromEntries(new URLSearchParams(request.body ?? ''))
const hasRequestId = (error) => typeof error.requestId === 'string' && error.requestId.length > 0

test('decideLike check maps data 0 and 1 to liked without requiring write mode or csrf', async () => {
  const cases = [
    [0, false],
    [1, true],
    ['1', true],
    [2, false],
    [null, false]
  ]
  for (const [data, liked] of cases) {
    const { requests, fetchImpl } = stubFetch({ code: 0, data })
    const result = await decideLike({ bvid: BVID, check: true, fetchImpl })
    assert.equal(result.ok, true)
    assert.equal(result.code, 0)
    assert.equal(result.message, 'OK')
    assert.equal(typeof result.requestId, 'string')
    assert.equal(result.data.liked, liked)

    assert.equal(requests.length, 1)
    const [request] = requests
    assert.equal(request.method, 'GET')
    const url = new URL(request.url)
    assert.equal(url.origin, 'https://api.bilibili.com')
    assert.equal(url.pathname, '/x/web-interface/archive/has/like')
    assert.equal(url.searchParams.get('bvid'), BVID)
    assert.equal(request.body, null)
  }
})

test('decideLike check forwards the cookie and maps non-zero codes to LIKE_CHECK_FAILED', async () => {
  const { requests, fetchImpl } = stubFetch({ code: -400, message: 'bad request' })
  await assert.rejects(
    () => decideLike({ bvid: BVID, check: true, cookie: COOKIE, fetchImpl }),
    (error) =>
      error.code === 'LIKE_CHECK_FAILED' &&
      error.details?.code === -400 &&
      error.details?.message === 'bad request' &&
      hasRequestId(error)
  )
  assert.equal(requests.length, 1)
  assert.equal(requests[0].headers.cookie, COOKIE)
})

test('decideLike check preserves RISK_CONTROL on a risk-controlled response', async () => {
  const { fetchImpl } = stubFetch({ code: -412, message: 'risk' })
  await assert.rejects(
    () => decideLike({ bvid: BVID, check: true, fetchImpl }),
    (error) => error.code === 'RISK_CONTROL' && error.retryable === true && hasRequestId(error)
  )
})

test('decideLike check rejects dry or go instead of silently ignoring them', async () => {
  const modes = [{ dry: true }, { go: true }, { dry: false }, { go: false }]
  for (const mode of modes) {
    const { state, fetchImpl } = countingFetch()
    await assert.rejects(
      () => decideLike({ bvid: BVID, check: true, cookie: COOKIE, fetchImpl, ...mode }),
      (error) => error.code === 'BAD_ARGUMENTS' && hasRequestId(error),
      `expected BAD_ARGUMENTS for check with ${JSON.stringify(mode)}`
    )
    assert.equal(state.calls, 0, `expected no fetch for check with ${JSON.stringify(mode)}`)
  }
})

test('decideLike rejects a non-boolean check before fetching', async () => {
  for (const check of ['false', 'true', 1, 0, null]) {
    const { state, fetchImpl } = countingFetch()
    await assert.rejects(
      () => decideLike({ bvid: BVID, check, fetchImpl }),
      (error) =>
        error.code === 'BAD_ARGUMENTS' &&
        error.details?.field === 'check' &&
        hasRequestId(error),
      `expected BAD_ARGUMENTS for check=${String(check)}`
    )
    assert.equal(state.calls, 0, `expected no fetch for check=${String(check)}`)
  }
})

test('decideLike rejects invalid bvid in check mode before fetching', async () => {
  for (const bvid of ['BV123', 'not-a-bv', 123, '', undefined, null]) {
    const { state, fetchImpl } = countingFetch()
    await assert.rejects(
      () => decideLike({ bvid, check: true, fetchImpl }),
      (error) =>
        error.code === 'BAD_ARGUMENTS' &&
        error.details?.field === 'bvid' &&
        hasRequestId(error),
      `expected BAD_ARGUMENTS for check bvid=${String(bvid)}`
    )
    assert.equal(state.calls, 0, `expected no check fetch for bvid=${String(bvid)}`)
  }
})

test('decideLike dry-run returns a masked form without fetching', async () => {
  for (const [like, expected] of [
    [undefined, 1],
    [true, 1],
    [false, 2]
  ]) {
    const { state, fetchImpl } = countingFetch()
    const input = { bvid: BVID, dry: true, cookie: COOKIE, fetchImpl }
    if (like !== undefined) input.like = like
    const result = await decideLike(input)
    assert.equal(result.ok, true)
    assert.equal(result.code, 0)
    assert.equal(result.message, 'dry-run')
    assert.equal(typeof result.requestId, 'string')
    assert.deepEqual(result.data, {
      dry: true,
      form: { bvid: BVID, like: expected, csrf: '***' }
    })
    assert.equal(state.calls, 0)
  }
})

test('decideLike go posts the like form and returns the resulting state', async () => {
  for (const [like, expectedAct, expectedLiked] of [
    [undefined, '1', true],
    [true, '1', true],
    [false, '2', false]
  ]) {
    const { requests, fetchImpl } = stubFetch({ code: 0 })
    const input = { bvid: BVID, go: true, cookie: COOKIE, fetchImpl }
    if (like !== undefined) input.like = like
    const result = await decideLike(input)
    assert.equal(result.ok, true)
    assert.equal(result.code, 0)
    assert.equal(result.message, 'OK')
    assert.equal(typeof result.requestId, 'string')
    assert.deepEqual(result.data, { liked: expectedLiked })

    assert.equal(requests.length, 1)
    const [request] = requests
    assert.equal(request.method, 'POST')
    const url = new URL(request.url)
    assert.equal(url.origin, 'https://api.bilibili.com')
    assert.equal(url.pathname, '/x/web-interface/archive/like')
    assert.equal(url.search, '')
    assert.equal(request.headers.cookie, COOKIE)
    assert.match(request.headers['content-type'] ?? '', /application\/x-www-form-urlencoded/)
    assert.deepEqual(formOf(request), {
      bvid: BVID,
      like: expectedAct,
      csrf: 'csrf-token'
    })
  }
})

test('decideLike rejects invalid bvid before fetching', async () => {
  for (const bvid of ['BV123', 'not-a-bv', 123, '', undefined, null]) {
    const { state, fetchImpl } = countingFetch()
    await assert.rejects(
      () => decideLike({ bvid, dry: true, cookie: COOKIE, fetchImpl }),
      (error) =>
        error.code === 'BAD_ARGUMENTS' &&
        error.details?.field === 'bvid' &&
        hasRequestId(error),
      `expected BAD_ARGUMENTS for bvid=${String(bvid)}`
    )
    assert.equal(state.calls, 0, `expected no fetch for bvid=${String(bvid)}`)
  }
})

test('decideLike rejects a non-boolean like before fetching', async () => {
  for (const like of ['false', 'true', 1, 0, null]) {
    const { state, fetchImpl } = countingFetch()
    await assert.rejects(
      () => decideLike({ bvid: BVID, dry: true, cookie: COOKIE, fetchImpl, like }),
      (error) =>
        error.code === 'BAD_ARGUMENTS' &&
        error.details?.field === 'like' &&
        hasRequestId(error),
      `expected BAD_ARGUMENTS for like=${String(like)}`
    )
    assert.equal(state.calls, 0, `expected no fetch for like=${String(like)}`)
  }
})

test('decideLike maps non-zero write codes to LIKE_FAILED', async () => {
  const { requests, fetchImpl } = stubFetch({ code: -400, message: 'bad request' })
  await assert.rejects(
    () => decideLike({ bvid: BVID, go: true, cookie: COOKIE, fetchImpl }),
    (error) =>
      error.code === 'LIKE_FAILED' &&
      error.details?.code === -400 &&
      error.details?.message === 'bad request' &&
      hasRequestId(error)
  )
  assert.equal(requests.length, 1)
})

test('decideLike preserves RISK_CONTROL on a risk-controlled write response', async () => {
  const { fetchImpl } = stubFetch({ code: -412, message: 'risk' })
  await assert.rejects(
    () => decideLike({ bvid: BVID, go: true, cookie: COOKIE, fetchImpl }),
    (error) => error.code === 'RISK_CONTROL' && error.retryable === true && hasRequestId(error)
  )
})

test('dealFavorite dry-run returns a masked form without fetching', async () => {
  const cases = [
    [undefined, 'add_media_ids'],
    [true, 'add_media_ids'],
    [false, 'del_media_ids']
  ]
  for (const [add, key] of cases) {
    const { state, fetchImpl } = countingFetch()
    const input = { aid: AID, mediaId: MEDIA_ID, dry: true, cookie: COOKIE, fetchImpl }
    if (add !== undefined) input.add = add
    const result = await dealFavorite(input)
    assert.equal(result.ok, true)
    assert.equal(result.code, 0)
    assert.equal(result.message, 'dry-run')
    assert.equal(typeof result.requestId, 'string')
    assert.deepEqual(result.data, {
      dry: true,
      form: {
        rid: AID,
        type: 2,
        csrf: '***',
        platform: 'web',
        [key]: MEDIA_ID
      }
    })
    assert.equal(state.calls, 0)
  }
})

test('dealFavorite go posts add_media_ids or del_media_ids and returns the resulting state', async () => {
  const cases = [
    [undefined, 'add_media_ids', true],
    [true, 'add_media_ids', true],
    [false, 'del_media_ids', false]
  ]
  for (const [add, key, added] of cases) {
    const { requests, fetchImpl } = stubFetch({ code: 0 })
    const input = { aid: AID, mediaId: MEDIA_ID, go: true, cookie: COOKIE, fetchImpl }
    if (add !== undefined) input.add = add
    const result = await dealFavorite(input)
    assert.equal(result.ok, true)
    assert.equal(result.code, 0)
    assert.equal(result.message, 'OK')
    assert.equal(typeof result.requestId, 'string')
    assert.deepEqual(result.data, { added })

    assert.equal(requests.length, 1)
    const [request] = requests
    assert.equal(request.method, 'POST')
    const url = new URL(request.url)
    assert.equal(url.origin, 'https://api.bilibili.com')
    assert.equal(url.pathname, '/x/v3/fav/resource/deal')
    assert.equal(url.search, '')
    assert.equal(request.headers.cookie, COOKIE)
    assert.match(request.headers['content-type'] ?? '', /application\/x-www-form-urlencoded/)

    const expected = {
      rid: AID,
      type: '2',
      csrf: 'csrf-token',
      platform: 'web',
      [key]: MEDIA_ID
    }
    assert.deepEqual(formOf(request), expected)
  }
})

test('dealFavorite trims string ids and keeps 18-19 digit ids intact', async () => {
  const { requests, fetchImpl } = stubFetch({ code: 0 })
  const result = await dealFavorite({
    aid: ` ${AID} `,
    mediaId: MEDIA_ID,
    go: true,
    cookie: COOKIE,
    fetchImpl
  })
  assert.deepEqual(result.data, { added: true })
  const form = formOf(requests[0])
  assert.equal(form.rid, AID)
  assert.equal(form.add_media_ids, MEDIA_ID)
})

test('dealFavorite rejects invalid aid and mediaId before fetching', async () => {
  const invalidIds = [0, '0', '000', -1, 1.5, 'abc', '', '   ', UNSAFE_ID, undefined, null]
  for (const [field, value] of [
    ...invalidIds.map((value) => ['aid', value]),
    ...invalidIds.map((value) => ['mediaId', value])
  ]) {
    const { state, fetchImpl } = countingFetch()
    const input = { aid: AID, mediaId: MEDIA_ID, dry: true, cookie: COOKIE, fetchImpl }
    input[field] = value
    await assert.rejects(
      () => dealFavorite(input),
      (error) =>
        error.code === 'BAD_ARGUMENTS' &&
        error.details?.field === field &&
        hasRequestId(error),
      `expected BAD_ARGUMENTS for ${field}=${String(value)}`
    )
    assert.equal(state.calls, 0, `expected no fetch for ${field}=${String(value)}`)
  }
})

test('dealFavorite rejects a non-boolean add before fetching', async () => {
  for (const add of ['false', 'true', 1, 0, null]) {
    const { state, fetchImpl } = countingFetch()
    await assert.rejects(
      () => dealFavorite({ aid: AID, mediaId: MEDIA_ID, dry: true, cookie: COOKIE, fetchImpl, add }),
      (error) =>
        error.code === 'BAD_ARGUMENTS' &&
        error.details?.field === 'add' &&
        hasRequestId(error),
      `expected BAD_ARGUMENTS for add=${String(add)}`
    )
    assert.equal(state.calls, 0, `expected no fetch for add=${String(add)}`)
  }
})

test('dealFavorite maps non-zero codes to FAVORITE_FAILED', async () => {
  const { requests, fetchImpl } = stubFetch({ code: -400, message: 'bad request' })
  await assert.rejects(
    () => dealFavorite({ aid: AID, mediaId: MEDIA_ID, go: true, cookie: COOKIE, fetchImpl }),
    (error) =>
      error.code === 'FAVORITE_FAILED' &&
      error.details?.code === -400 &&
      error.details?.message === 'bad request' &&
      hasRequestId(error)
  )
  assert.equal(requests.length, 1)
})

test('dealFavorite preserves RISK_CONTROL on a risk-controlled response', async () => {
  const { fetchImpl } = stubFetch({ code: -412, message: 'risk' })
  await assert.rejects(
    () => dealFavorite({ aid: AID, mediaId: MEDIA_ID, go: true, cookie: COOKIE, fetchImpl }),
    (error) => error.code === 'RISK_CONTROL' && error.retryable === true && hasRequestId(error)
  )
})

test('modifyFollow dry-run returns a masked form without fetching', async () => {
  for (const [follow, act] of [
    [undefined, 1],
    [true, 1],
    [false, 2]
  ]) {
    const { state, fetchImpl } = countingFetch()
    const input = { fid: FID, dry: true, cookie: COOKIE, fetchImpl }
    if (follow !== undefined) input.follow = follow
    const result = await modifyFollow(input)
    assert.equal(result.ok, true)
    assert.equal(result.code, 0)
    assert.equal(result.message, 'dry-run')
    assert.equal(typeof result.requestId, 'string')
    assert.deepEqual(result.data, {
      dry: true,
      form: { fid: FID, act, re_src: 11, csrf: '***' }
    })
    assert.equal(state.calls, 0)
  }
})

test('modifyFollow go posts the relation form and returns the resulting state', async () => {
  for (const [follow, act, following] of [
    [undefined, '1', true],
    [true, '1', true],
    [false, '2', false]
  ]) {
    const { requests, fetchImpl } = stubFetch({ code: 0 })
    const input = { fid: FID, go: true, cookie: COOKIE, fetchImpl }
    if (follow !== undefined) input.follow = follow
    const result = await modifyFollow(input)
    assert.equal(result.ok, true)
    assert.equal(result.code, 0)
    assert.equal(result.message, 'OK')
    assert.equal(typeof result.requestId, 'string')
    assert.deepEqual(result.data, { following })

    assert.equal(requests.length, 1)
    const [request] = requests
    assert.equal(request.method, 'POST')
    const url = new URL(request.url)
    assert.equal(url.origin, 'https://api.bilibili.com')
    assert.equal(url.pathname, '/x/relation/modify')
    assert.equal(url.search, '')
    assert.equal(request.headers.cookie, COOKIE)
    assert.match(request.headers['content-type'] ?? '', /application\/x-www-form-urlencoded/)
    assert.deepEqual(formOf(request), {
      fid: FID,
      act,
      re_src: '11',
      csrf: 'csrf-token'
    })
  }
})

test('modifyFollow trims string ids and keeps 18-19 digit ids intact', async () => {
  const { requests, fetchImpl } = stubFetch({ code: 0 })
  const result = await modifyFollow({ fid: ` ${FID} `, go: true, cookie: COOKIE, fetchImpl })
  assert.deepEqual(result.data, { following: true })
  assert.equal(formOf(requests[0]).fid, FID)
})

test('modifyFollow rejects invalid fid before fetching', async () => {
  for (const fid of [0, '0', '000', -1, 1.5, 'abc', '', '   ', UNSAFE_ID, undefined, null]) {
    const { state, fetchImpl } = countingFetch()
    await assert.rejects(
      () => modifyFollow({ fid, dry: true, cookie: COOKIE, fetchImpl }),
      (error) =>
        error.code === 'BAD_ARGUMENTS' &&
        error.details?.field === 'fid' &&
        hasRequestId(error),
      `expected BAD_ARGUMENTS for fid=${String(fid)}`
    )
    assert.equal(state.calls, 0, `expected no fetch for fid=${String(fid)}`)
  }
})

test('modifyFollow rejects a non-boolean follow before fetching', async () => {
  for (const follow of ['false', 'true', 1, 0, null]) {
    const { state, fetchImpl } = countingFetch()
    await assert.rejects(
      () => modifyFollow({ fid: FID, dry: true, cookie: COOKIE, fetchImpl, follow }),
      (error) =>
        error.code === 'BAD_ARGUMENTS' &&
        error.details?.field === 'follow' &&
        hasRequestId(error),
      `expected BAD_ARGUMENTS for follow=${String(follow)}`
    )
    assert.equal(state.calls, 0, `expected no fetch for follow=${String(follow)}`)
  }
})

test('modifyFollow maps non-zero codes to FOLLOW_FAILED', async () => {
  const { requests, fetchImpl } = stubFetch({ code: -400, message: 'bad request' })
  await assert.rejects(
    () => modifyFollow({ fid: FID, go: true, cookie: COOKIE, fetchImpl }),
    (error) =>
      error.code === 'FOLLOW_FAILED' &&
      error.details?.code === -400 &&
      error.details?.message === 'bad request' &&
      hasRequestId(error)
  )
  assert.equal(requests.length, 1)
})

test('modifyFollow preserves RISK_CONTROL on a risk-controlled response', async () => {
  const { fetchImpl } = stubFetch({ code: -412, message: 'risk' })
  await assert.rejects(
    () => modifyFollow({ fid: FID, go: true, cookie: COOKIE, fetchImpl }),
    (error) => error.code === 'RISK_CONTROL' && error.retryable === true && hasRequestId(error)
  )
})

test('actions require exactly one boolean dry or go', async () => {
  const modes = [
    {},
    { dry: false, go: false },
    { dry: true, go: true },
    { dry: 'false' },
    { dry: 1 },
    { go: 'true' },
    { go: 1 }
  ]
  const builders = [
    (mode) => (fetchImpl) => decideLike({ bvid: BVID, cookie: COOKIE, fetchImpl, ...mode }),
    (mode) => (fetchImpl) =>
      dealFavorite({ aid: AID, mediaId: MEDIA_ID, cookie: COOKIE, fetchImpl, ...mode }),
    (mode) => (fetchImpl) => modifyFollow({ fid: FID, cookie: COOKIE, fetchImpl, ...mode })
  ]
  for (const mode of modes) {
    for (const build of builders) {
      const { state, fetchImpl } = countingFetch()
      await assert.rejects(
        build(mode)(fetchImpl),
        (error) => error.code === 'BAD_ARGUMENTS' && hasRequestId(error),
        `expected BAD_ARGUMENTS for ${JSON.stringify(mode)}`
      )
      assert.equal(state.calls, 0, `expected no fetch for ${JSON.stringify(mode)}`)
    }
  }
})

test('actions require bili_jct in the cookie', async () => {
  for (const cookie of [undefined, '', 'SESSDATA=sess', 'bili_jct=; SESSDATA=sess']) {
    const actions = [
      (fetchImpl) => decideLike({ bvid: BVID, dry: true, cookie, fetchImpl }),
      (fetchImpl) => dealFavorite({ aid: AID, mediaId: MEDIA_ID, dry: true, cookie, fetchImpl }),
      (fetchImpl) => modifyFollow({ fid: FID, dry: true, cookie, fetchImpl })
    ]
    for (const action of actions) {
      const { state, fetchImpl } = countingFetch()
      await assert.rejects(
        () => action(fetchImpl),
        (error) =>
          error.code === 'BAD_CREDENTIALS' &&
          error.details?.field === 'bili_jct' &&
          hasRequestId(error),
        `expected BAD_CREDENTIALS for cookie=${String(cookie)}`
      )
      assert.equal(state.calls, 0)
    }
  }
})

test('actions convert write network failures to a non-retryable UNCONFIRMED with requestId', async () => {
  const fetchImpl = async () => {
    throw new TypeError('network down')
  }
  const actions = [
    () => decideLike({ bvid: BVID, go: true, cookie: COOKIE, fetchImpl }),
    () => dealFavorite({ aid: AID, mediaId: MEDIA_ID, go: true, cookie: COOKIE, fetchImpl }),
    () => modifyFollow({ fid: FID, go: true, cookie: COOKIE, fetchImpl })
  ]
  for (const action of actions) {
    await assert.rejects(
      action,
      (error) =>
        error.code === 'UNCONFIRMED' &&
        error.retryable === false &&
        hasRequestId(error) &&
        error.cause?.code === 'NETWORK'
    )
  }
})
