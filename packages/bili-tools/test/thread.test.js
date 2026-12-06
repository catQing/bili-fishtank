import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { EventEnvelopeSchema } from '@fishtank/shared'
import { normalizeComment } from '../src/normalize.js'
import { readThread } from '../src/commands/thread.js'
import { readDynamicComments } from '../src/commands/dynamic-comments.js'

const fixture = JSON.parse(fs.readFileSync(new URL('./fixtures/thread.json', import.meta.url)))
const threadReply = fixture.replies[0]
const OVERSIZED = Number.MAX_SAFE_INTEGER + 1

const jsonResponse = (body) => new Response(JSON.stringify(body), { status: 200 })

function stubFetch(body) {
  const requests = []
  const fetchImpl = async (url, init) => {
    requests.push({ url: String(url), headers: init?.headers ?? {} })
    return jsonResponse(body)
  }
  return { requests, fetchImpl }
}

test('normalizeComment normalizes root and parent for a thread reply', () => {
  const event = normalizeComment(threadReply, {
    oid: '1',
    type: 1,
    traceId: 'trace_thread',
    kind: 'video'
  })
  assert.equal(event.actor.uid, '10002')
  assert.equal(event.target.oid, '1')
  assert.equal(event.target.root, '1')
  assert.equal(event.target.parent, '1')
  assert.equal(event.target.type, 1)
  assert.equal(event.payload.rpid, '2')
  assert.equal(event.payload.text, '回复')
  assert.equal(EventEnvelopeSchema.safeParse(event).success, true)
})

test('readThread requests thread replies and normalizes them', async () => {
  const { requests, fetchImpl } = stubFetch({ code: 0, data: fixture })
  const result = await readThread({
    oid: 1,
    root: 10,
    bvid: 'BV1Mr1ezGEva',
    cookie: 'SESSDATA=x',
    fetchImpl
  })
  assert.equal(result.ok, true)
  assert.equal(result.code, 0)
  assert.equal(result.message, 'OK')
  assert.equal(typeof result.requestId, 'string')
  assert.equal(result.data.events.length, 1)
  assert.equal(result.data.skipped, 0)
  const [event] = result.data.events
  assert.equal(event.target.kind, 'video')
  assert.equal(event.target.bvid, 'BV1Mr1ezGEva')
  assert.equal(event.target.root, '1')
  assert.equal(event.target.parent, '1')
  assert.equal(EventEnvelopeSchema.safeParse(event).success, true)
  assert.equal(requests.length, 1)
  assert.equal(requests[0].headers.cookie, 'SESSDATA=x')
  const url = new URL(requests[0].url)
  assert.equal(url.origin, 'https://api.bilibili.com')
  assert.equal(url.pathname, '/x/v2/reply/reply')
  assert.equal(url.searchParams.get('type'), '1')
  assert.equal(url.searchParams.get('oid'), '1')
  assert.equal(url.searchParams.get('root'), '10')
  assert.equal(url.searchParams.get('ps'), '20')
  assert.equal(url.searchParams.get('pn'), '1')
})

test('readThread treats non-video types as dynamic comments', async () => {
  const { requests, fetchImpl } = stubFetch({ code: 0, data: fixture })
  const result = await readThread({ oid: '42', root: '10', type: 17, cookie: '', fetchImpl })
  assert.equal(result.data.events[0].target.kind, 'dynamic')
  assert.equal(result.data.events[0].target.type, 17)
  assert.equal(EventEnvelopeSchema.safeParse(result.data.events[0]).success, true)
  assert.equal(new URL(requests[0].url).searchParams.get('type'), '17')
})

test('readThread trims numeric string ids before requesting', async () => {
  const { requests, fetchImpl } = stubFetch({ code: 0, data: fixture })
  const result = await readThread({ oid: ' 42 ', root: ' 10 ', cookie: '', fetchImpl })
  assert.equal(result.data.events[0].target.oid, '42')
  const url = new URL(requests[0].url)
  assert.equal(url.searchParams.get('oid'), '42')
  assert.equal(url.searchParams.get('root'), '10')
})

test('readThread preserves an oversized numeric string oid', async () => {
  const { requests, fetchImpl } = stubFetch({ code: 0, data: fixture })
  const oid = '1044400681921806345'
  const result = await readThread({ oid, root: '1', type: 17, cookie: '', fetchImpl })
  assert.equal(result.data.events[0].target.oid, oid)
  assert.equal(result.data.events[0].target.kind, 'dynamic')
  const url = new URL(requests[0].url)
  assert.equal(url.searchParams.get('oid'), oid)
  assert.equal(url.searchParams.get('root'), '1')
  assert.equal(url.searchParams.get('type'), '17')
})

test('readThread throws THREAD_FAILED with details on a bad response', async () => {
  const { fetchImpl } = stubFetch({ code: -400, message: 'bad request' })
  await assert.rejects(
    () => readThread({ oid: 1, root: 10, cookie: '', fetchImpl }),
    (error) =>
      error.code === 'THREAD_FAILED' &&
      error.details?.code === -400 &&
      error.details?.message === 'bad request' &&
      typeof error.requestId === 'string'
  )
})

test('readThread maps a null payload to THREAD_FAILED', async () => {
  const { fetchImpl } = stubFetch(null)
  await assert.rejects(
    () => readThread({ oid: 1, root: 10, cookie: '', fetchImpl }),
    (error) =>
      error.code === 'THREAD_FAILED' &&
      error.details?.code === null &&
      typeof error.requestId === 'string'
  )
})

test('readThread preserves RISK_CONTROL on a risk-controlled response', async () => {
  const { fetchImpl } = stubFetch({ code: -412, message: 'risk' })
  await assert.rejects(
    () => readThread({ oid: 1, root: 10, cookie: '', fetchImpl }),
    (error) =>
      error.code === 'RISK_CONTROL' &&
      error.retryable === true &&
      typeof error.requestId === 'string'
  )
})

test('readThread skips an unnormalizable reply and counts it', async () => {
  const { fetchImpl } = stubFetch({ code: 0, data: { replies: [null, threadReply] } })
  const result = await readThread({ oid: 1, root: 10, cookie: '', fetchImpl })
  assert.equal(result.data.events.length, 1)
  assert.equal(result.data.skipped, 1)
  assert.equal(result.data.events[0].payload.text, '回复')
})

test('readThread and readDynamicComments return no events when replies are absent', async () => {
  for (const data of [null, {}]) {
    const threadFetch = stubFetch({ code: 0, data })
    const thread = await readThread({ oid: 1, root: 10, cookie: '', fetchImpl: threadFetch.fetchImpl })
    assert.deepEqual(thread.data.events, [])
    assert.equal(thread.data.skipped, 0)
    const dynamicFetch = stubFetch({ code: 0, data })
    const dynamic = await readDynamicComments({
      dynamicId: '42',
      cookie: '',
      fetchImpl: dynamicFetch.fetchImpl
    })
    assert.deepEqual(dynamic.data.events, [])
    assert.equal(dynamic.data.skipped, 0)
  }
})

test('readThread and readDynamicComments ignore non-array reply lists', async () => {
  for (const replies of ['nope', 42]) {
    const threadFetch = stubFetch({ code: 0, data: { replies } })
    const thread = await readThread({ oid: 1, root: 10, cookie: '', fetchImpl: threadFetch.fetchImpl })
    assert.deepEqual(thread.data.events, [])
    assert.equal(thread.data.skipped, 0)
    const dynamicFetch = stubFetch({ code: 0, data: { replies } })
    const dynamic = await readDynamicComments({
      dynamicId: '42',
      cookie: '',
      fetchImpl: dynamicFetch.fetchImpl
    })
    assert.deepEqual(dynamic.data.events, [])
    assert.equal(dynamic.data.skipped, 0)
  }
})

test('readThread rejects invalid oid and root before fetching', async () => {
  const cases = [
    ['oid', 0],
    ['oid', '0'],
    ['oid', '000'],
    ['oid', -1],
    ['oid', 1.5],
    ['oid', 'abc'],
    ['oid', ''],
    ['oid', '   '],
    ['oid', OVERSIZED],
    ['root', 0],
    ['root', '0'],
    ['root', '000'],
    ['root', -1],
    ['root', 1.5],
    ['root', 'abc'],
    ['root', ''],
    ['root', '   '],
    ['root', OVERSIZED]
  ]
  for (const [field, value] of cases) {
    let calls = 0
    const fetchImpl = async () => {
      calls += 1
      return jsonResponse({ code: 0, data: fixture })
    }
    await assert.rejects(
      () => readThread({ oid: 1, root: 10, cookie: '', fetchImpl, [field]: value }),
      (error) => error.code === 'BAD_ARGUMENTS' && error.details?.field === field,
      `expected BAD_ARGUMENTS for ${field}=${String(value)}`
    )
    assert.equal(calls, 0, `expected no fetch for ${field}=${String(value)}`)
  }
})

test('readThread rejects invalid type, bvid, ps and pn before fetching', async () => {
  const cases = [
    ['type', 1.5],
    ['type', '1'],
    ['type', 0],
    ['type', 2],
    ['type', 10],
    ['type', 12],
    ['bvid', 'BV123'],
    ['bvid', 'not-a-bv'],
    ['bvid', 123],
    ['ps', 0],
    ['ps', 51],
    ['ps', 1.5],
    ['pn', 0],
    ['pn', 1.5]
  ]
  for (const [field, value] of cases) {
    let calls = 0
    const fetchImpl = async () => {
      calls += 1
      return jsonResponse({ code: 0, data: fixture })
    }
    await assert.rejects(
      () => readThread({ oid: 1, root: 10, cookie: '', fetchImpl, [field]: value }),
      (error) => error.code === 'BAD_ARGUMENTS' && error.details?.field === field,
      `expected BAD_ARGUMENTS for ${field}=${String(value)}`
    )
    assert.equal(calls, 0, `expected no fetch for ${field}=${String(value)}`)
  }
})

test('readDynamicComments requests dynamic comments with hot sort', async () => {
  const { requests, fetchImpl } = stubFetch({ code: 0, data: fixture })
  const result = await readDynamicComments({
    dynamicId: ' 987654321 ',
    cookie: 'SESSDATA=x',
    fetchImpl
  })
  assert.equal(result.ok, true)
  assert.equal(result.code, 0)
  assert.equal(result.message, 'OK')
  assert.equal(typeof result.requestId, 'string')
  assert.equal(result.data.events.length, 1)
  assert.equal(result.data.skipped, 0)
  const [event] = result.data.events
  assert.equal(event.target.kind, 'dynamic')
  assert.equal(event.target.oid, '987654321')
  assert.equal(event.target.type, 11)
  assert.equal(EventEnvelopeSchema.safeParse(event).success, true)
  assert.equal(requests.length, 1)
  assert.equal(requests[0].headers.cookie, 'SESSDATA=x')
  const url = new URL(requests[0].url)
  assert.equal(url.origin, 'https://api.bilibili.com')
  assert.equal(url.pathname, '/x/v2/reply')
  assert.equal(url.searchParams.get('type'), '11')
  assert.equal(url.searchParams.get('oid'), '987654321')
  assert.equal(url.searchParams.get('sort'), '2')
  assert.equal(url.searchParams.get('ps'), '30')
  assert.equal(url.searchParams.get('pn'), '1')
})

test('readDynamicComments accepts a 19-digit dynamic id', async () => {
  const { requests, fetchImpl } = stubFetch({ code: 0, data: fixture })
  const dynamicId = '1044400681921806345'
  const result = await readDynamicComments({ dynamicId, cookie: '', fetchImpl })
  assert.equal(result.data.events[0].target.oid, dynamicId)
  assert.equal(new URL(requests[0].url).searchParams.get('oid'), dynamicId)
})

test('readDynamicComments maps type 17 and sort=time to the expected params', async () => {
  const { requests, fetchImpl } = stubFetch({ code: 0, data: { replies: [] } })
  await readDynamicComments({
    dynamicId: '42',
    type: 17,
    sort: 'time',
    ps: 50,
    pn: 2,
    cookie: '',
    fetchImpl
  })
  const url = new URL(requests[0].url)
  assert.equal(url.searchParams.get('type'), '17')
  assert.equal(url.searchParams.get('oid'), '42')
  assert.equal(url.searchParams.get('sort'), '0')
  assert.equal(url.searchParams.get('ps'), '50')
  assert.equal(url.searchParams.get('pn'), '2')
})

test('readDynamicComments throws DYNAMIC_COMMENTS_FAILED with details on a bad response', async () => {
  const { fetchImpl } = stubFetch({ code: -400, message: 'bad request' })
  await assert.rejects(
    () => readDynamicComments({ dynamicId: '42', cookie: '', fetchImpl }),
    (error) =>
      error.code === 'DYNAMIC_COMMENTS_FAILED' &&
      error.details?.code === -400 &&
      error.details?.message === 'bad request' &&
      typeof error.requestId === 'string'
  )
})

test('readDynamicComments maps a null payload to DYNAMIC_COMMENTS_FAILED', async () => {
  const { fetchImpl } = stubFetch(null)
  await assert.rejects(
    () => readDynamicComments({ dynamicId: '42', cookie: '', fetchImpl }),
    (error) =>
      error.code === 'DYNAMIC_COMMENTS_FAILED' &&
      error.details?.code === null &&
      typeof error.requestId === 'string'
  )
})

test('readDynamicComments preserves RISK_CONTROL on a risk-controlled response', async () => {
  const { fetchImpl } = stubFetch({ code: -412, message: 'risk' })
  await assert.rejects(
    () => readDynamicComments({ dynamicId: '42', cookie: '', fetchImpl }),
    (error) =>
      error.code === 'RISK_CONTROL' &&
      error.retryable === true &&
      typeof error.requestId === 'string'
  )
})

test('readDynamicComments skips an unnormalizable reply and counts it', async () => {
  const { fetchImpl } = stubFetch({ code: 0, data: { replies: [null, threadReply] } })
  const result = await readDynamicComments({ dynamicId: '42', cookie: '', fetchImpl })
  assert.equal(result.data.events.length, 1)
  assert.equal(result.data.skipped, 1)
  assert.equal(result.data.events[0].payload.text, '回复')
})

test('readDynamicComments rejects invalid dynamicId before fetching', async () => {
  const cases = [0, '0', '000', -1, 1.5, 'abc', '', '   ', OVERSIZED]
  for (const dynamicId of cases) {
    let calls = 0
    const fetchImpl = async () => {
      calls += 1
      return jsonResponse({ code: 0, data: fixture })
    }
    await assert.rejects(
      () => readDynamicComments({ dynamicId, cookie: '', fetchImpl }),
      (error) => error.code === 'BAD_ARGUMENTS' && error.details?.field === 'dynamicId',
      `expected BAD_ARGUMENTS for dynamicId=${String(dynamicId)}`
    )
    assert.equal(calls, 0, `expected no fetch for dynamicId=${String(dynamicId)}`)
  }
})

test('readDynamicComments rejects invalid type, sort, ps and pn before fetching', async () => {
  const cases = [
    ['type', 1],
    ['type', 10],
    ['type', 12],
    ['type', 11.5],
    ['type', '11'],
    ['sort', 'new'],
    ['ps', 0],
    ['ps', 51],
    ['ps', 1.5],
    ['pn', 0],
    ['pn', 1.5]
  ]
  for (const [field, value] of cases) {
    let calls = 0
    const fetchImpl = async () => {
      calls += 1
      return jsonResponse({ code: 0, data: fixture })
    }
    await assert.rejects(
      () => readDynamicComments({ dynamicId: '42', cookie: '', fetchImpl, [field]: value }),
      (error) => error.code === 'BAD_ARGUMENTS' && error.details?.field === field,
      `expected BAD_ARGUMENTS for ${field}=${String(value)}`
    )
    assert.equal(calls, 0, `expected no fetch for ${field}=${String(value)}`)
  }
})
