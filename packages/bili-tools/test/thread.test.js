import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { EventEnvelopeSchema } from '@fishtank/shared'
import { normalizeComment } from '../src/normalize.js'
import { readThread } from '../src/commands/thread.js'
import { readDynamicComments } from '../src/commands/dynamic-comments.js'

const fixture = JSON.parse(fs.readFileSync(new URL('./fixtures/thread.json', import.meta.url)))
const threadReply = fixture.replies[0]

const jsonResponse = (body) => new Response(JSON.stringify(body), { status: 200 })

function stubFetch(body) {
  const urls = []
  const fetchImpl = async (url) => {
    urls.push(String(url))
    return jsonResponse(body)
  }
  return { urls, fetchImpl }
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
  const { urls, fetchImpl } = stubFetch({ code: 0, data: fixture })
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
  assert.equal(urls.length, 1)
  const url = new URL(urls[0])
  assert.equal(url.origin, 'https://api.bilibili.com')
  assert.equal(url.pathname, '/x/v2/reply/reply')
  assert.equal(url.searchParams.get('type'), '1')
  assert.equal(url.searchParams.get('oid'), '1')
  assert.equal(url.searchParams.get('root'), '10')
  assert.equal(url.searchParams.get('ps'), '20')
  assert.equal(url.searchParams.get('pn'), '1')
})

test('readThread treats non-video types as dynamic comments', async () => {
  const { urls, fetchImpl } = stubFetch({ code: 0, data: fixture })
  const result = await readThread({ oid: '42', root: '10', type: 17, cookie: '', fetchImpl })
  assert.equal(result.data.events[0].target.kind, 'dynamic')
  assert.equal(result.data.events[0].target.type, 17)
  assert.equal(EventEnvelopeSchema.safeParse(result.data.events[0]).success, true)
  assert.equal(new URL(urls[0]).searchParams.get('type'), '17')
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

test('readThread rejects invalid arguments before fetching', async () => {
  const cases = [
    { oid: '' },
    { oid: '  ' },
    { oid: undefined },
    { root: '' },
    { root: undefined },
    { type: 1.5 },
    { type: '1' },
    { ps: 0 },
    { ps: 51 },
    { ps: 1.5 },
    { pn: 0 },
    { pn: 1.5 }
  ]
  for (const overrides of cases) {
    let calls = 0
    const fetchImpl = async () => {
      calls += 1
      return jsonResponse({ code: 0, data: fixture })
    }
    await assert.rejects(
      () => readThread({ oid: 1, root: 10, cookie: '', fetchImpl, ...overrides }),
      (error) => error.code === 'BAD_ARGUMENTS',
      `expected BAD_ARGUMENTS for ${JSON.stringify(overrides)}`
    )
    assert.equal(calls, 0)
  }
})

test('readDynamicComments requests dynamic comments with hot sort', async () => {
  const { urls, fetchImpl } = stubFetch({ code: 0, data: fixture })
  const result = await readDynamicComments({
    dynamicId: '987654321',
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
  assert.equal(urls.length, 1)
  const url = new URL(urls[0])
  assert.equal(url.origin, 'https://api.bilibili.com')
  assert.equal(url.pathname, '/x/v2/reply')
  assert.equal(url.searchParams.get('type'), '11')
  assert.equal(url.searchParams.get('oid'), '987654321')
  assert.equal(url.searchParams.get('sort'), '2')
  assert.equal(url.searchParams.get('ps'), '30')
  assert.equal(url.searchParams.get('pn'), '1')
})

test('readDynamicComments maps type 17 and sort=time to the expected params', async () => {
  const { urls, fetchImpl } = stubFetch({ code: 0, data: { replies: [] } })
  await readDynamicComments({
    dynamicId: '42',
    type: 17,
    sort: 'time',
    ps: 50,
    pn: 2,
    cookie: '',
    fetchImpl
  })
  const url = new URL(urls[0])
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

test('readDynamicComments rejects invalid arguments before fetching', async () => {
  const cases = [
    { dynamicId: '' },
    { dynamicId: '  ' },
    { dynamicId: undefined },
    { type: 1 },
    { type: 12 },
    { type: 11.5 },
    { sort: 'new' },
    { ps: 0 },
    { ps: 51 },
    { ps: 1.5 },
    { pn: 0 },
    { pn: 1.5 }
  ]
  for (const overrides of cases) {
    let calls = 0
    const fetchImpl = async () => {
      calls += 1
      return jsonResponse({ code: 0, data: fixture })
    }
    await assert.rejects(
      () => readDynamicComments({ dynamicId: '42', cookie: '', fetchImpl, ...overrides }),
      (error) => error.code === 'BAD_ARGUMENTS',
      `expected BAD_ARGUMENTS for ${JSON.stringify(overrides)}`
    )
    assert.equal(calls, 0)
  }
})
