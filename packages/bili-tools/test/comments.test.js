import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { EventEnvelopeSchema } from '@fishtank/shared'
import { normalizeComment } from '../src/normalize.js'
import { readVideoComments } from '../src/commands/comments.js'

const fixture = JSON.parse(fs.readFileSync(new URL('./fixtures/comments.json', import.meta.url)))
const validReply = fixture.replies[0]
const base = { oid: '117710809734696', bvid: 'BV1Mr1ezGEva', type: 1, traceId: 'trace_1' }

const jsonResponse = (body) => new Response(JSON.stringify(body), { status: 200 })

function stubFetch({ aid = 117710809734696, replyData = fixture, viewBody = null, replyBody = null } = {}) {
  const urls = []
  const fetchImpl = async (url) => {
    urls.push(String(url))
    if (String(url).includes('/view')) {
      return jsonResponse(viewBody ?? { code: 0, data: { aid } })
    }
    return jsonResponse(replyBody ?? { code: 0, data: replyData })
  }
  return { urls, fetchImpl }
}

test('normalizes a Bilibili comment into a comment.received event', () => {
  const event = normalizeComment(validReply, base)
  assert.equal(event.type, 'comment.received')
  assert.equal(event.actor.uid, '10001')
  assert.equal(event.target.kind, 'video')
  assert.equal(event.target.oid, '117710809734696')
  assert.equal(event.target.root, '0')
  assert.equal(event.payload.text, '晚安')
  assert.equal(event.dedupeKey, 'bilibili:comment:117710809734696:322299281793')
  assert.equal(event.rawRef, null)
  assert.equal(EventEnvelopeSchema.safeParse(event).success, true)
})

test('normalizeComment honors an explicit kind', () => {
  const event = normalizeComment(validReply, {
    oid: '117710809734696',
    kind: 'dynamic',
    traceId: 'trace_1'
  })
  assert.equal(event.target.kind, 'dynamic')
  assert.equal(event.target.bvid, undefined)
  assert.equal(EventEnvelopeSchema.safeParse(event).success, true)
})

test('normalizeComment rejects missing or invalid required fields', () => {
  const cases = [
    ['rpid', { ...validReply, rpid: undefined }],
    ['ctime', { ...validReply, ctime: undefined }],
    ['ctime', { ...validReply, ctime: 'soon' }],
    ['mid', { ...validReply, mid: undefined, member: { uname: '小鱼干' } }]
  ]
  for (const [field, raw] of cases) {
    assert.throws(
      () => normalizeComment(raw, base),
      (error) => error.code === 'BAD_COMMENT' && error.details?.field === field,
      `expected BAD_COMMENT for ${field}`
    )
  }
  assert.throws(
    () => normalizeComment(validReply, { ...base, oid: undefined }),
    (error) => error.code === 'BAD_COMMENT' && error.details?.field === 'oid'
  )
  assert.throws(
    () => normalizeComment(validReply, { ...base, traceId: '  ' }),
    (error) => error.code === 'BAD_COMMENT' && error.details?.field === 'traceId'
  )
  assert.throws(
    () => normalizeComment(null, base),
    (error) => error.code === 'BAD_COMMENT'
  )
})

test('normalizeComment accepts mid 0 and falls back to zero likes for non-numeric values', () => {
  const event = normalizeComment({ ...validReply, mid: 0, like: 'lots' }, base)
  assert.equal(event.actor.uid, '0')
  assert.equal(event.payload.likes, 0)
  assert.equal(EventEnvelopeSchema.safeParse(event).success, true)
})

test('normalizeComment clamps receivedAt to a future ctime', () => {
  const ctime = Math.floor(Date.now() / 1000) + 3600
  const event = normalizeComment({ ...validReply, ctime }, base)
  assert.equal(event.receivedAt, event.occurredAt)
  assert.equal(EventEnvelopeSchema.safeParse(event).success, true)
})

test('readVideoComments resolves aid, forwards reply params and normalizes replies', async () => {
  const { urls, fetchImpl } = stubFetch()
  const result = await readVideoComments({ bvid: 'BV1Mr1ezGEva', cookie: 'SESSDATA=x', fetchImpl })
  assert.equal(result.ok, true)
  assert.equal(result.data.aid, '117710809734696')
  assert.equal(result.data.skipped, 0)
  assert.equal(result.data.events.length, 1)
  const [event] = result.data.events
  assert.equal(event.payload.text, '晚安')
  assert.equal(event.rawRef, null)
  assert.equal(EventEnvelopeSchema.safeParse(event).success, true)
  assert.equal(urls.length, 2)
  const viewUrl = new URL(urls[0])
  assert.equal(viewUrl.pathname, '/x/web-interface/view')
  assert.equal(viewUrl.searchParams.get('bvid'), 'BV1Mr1ezGEva')
  const replyUrl = new URL(urls[1])
  assert.equal(replyUrl.pathname, '/x/v2/reply')
  assert.equal(replyUrl.searchParams.get('type'), '1')
  assert.equal(replyUrl.searchParams.get('oid'), '117710809734696')
  assert.equal(replyUrl.searchParams.get('sort'), '2')
  assert.equal(replyUrl.searchParams.get('ps'), '20')
  assert.equal(replyUrl.searchParams.get('pn'), '1')
})

test('readVideoComments maps sort=time to 0 and forwards ps/pn', async () => {
  const { urls, fetchImpl } = stubFetch()
  await readVideoComments({ bvid: 'BV1Mr1ezGEva', sort: 'time', ps: 20, pn: 2, cookie: '', fetchImpl })
  const replyUrl = new URL(urls[1])
  assert.equal(replyUrl.searchParams.get('sort'), '0')
  assert.equal(replyUrl.searchParams.get('ps'), '20')
  assert.equal(replyUrl.searchParams.get('pn'), '2')
})

test('readVideoComments throws VIDEO_INFO_FAILED on a bad view response', async () => {
  const fetchImpl = async () => jsonResponse({ code: -404, message: 'not found' })
  await assert.rejects(
    () => readVideoComments({ bvid: 'BV1Mr1ezGEva', cookie: 'SESSDATA=x', fetchImpl }),
    (error) => error.code === 'VIDEO_INFO_FAILED' && typeof error.requestId === 'string'
  )
})

test('readVideoComments preserves RISK_CONTROL on a risk-controlled view response', async () => {
  const fetchImpl = async () => jsonResponse({ code: -412, message: 'risk' })
  await assert.rejects(
    () => readVideoComments({ bvid: 'BV1Mr1ezGEva', cookie: 'SESSDATA=x', fetchImpl }),
    (error) =>
      error.code === 'RISK_CONTROL' &&
      error.retryable === true &&
      typeof error.requestId === 'string'
  )
})

test('readVideoComments throws COMMENTS_FAILED with details on a bad reply response', async () => {
  const { fetchImpl } = stubFetch({ replyBody: { code: -400, message: 'bad request' } })
  await assert.rejects(
    () => readVideoComments({ bvid: 'BV1Mr1ezGEva', cookie: 'SESSDATA=x', fetchImpl }),
    (error) =>
      error.code === 'COMMENTS_FAILED' &&
      error.details?.code === -400 &&
      error.details?.message === 'bad request' &&
      typeof error.requestId === 'string'
  )
})

test('readVideoComments preserves RISK_CONTROL on a risk-controlled reply response', async () => {
  const { fetchImpl } = stubFetch({ replyBody: { code: -412, message: 'risk' } })
  await assert.rejects(
    () => readVideoComments({ bvid: 'BV1Mr1ezGEva', cookie: 'SESSDATA=x', fetchImpl }),
    (error) =>
      error.code === 'RISK_CONTROL' &&
      error.retryable === true &&
      typeof error.requestId === 'string'
  )
})

test('readVideoComments returns no events when the reply list is absent', async () => {
  for (const data of [null, {}]) {
    const { fetchImpl } = stubFetch({ replyData: data })
    const result = await readVideoComments({ bvid: 'BV1Mr1ezGEva', cookie: '', fetchImpl })
    assert.deepEqual(result.data.events, [])
    assert.equal(result.data.skipped, 0)
  }
})

test('readVideoComments skips an unnormalizable reply and counts it', async () => {
  const { fetchImpl } = stubFetch({ replyData: { replies: [null, validReply] } })
  const result = await readVideoComments({ bvid: 'BV1Mr1ezGEva', cookie: '', fetchImpl })
  assert.equal(result.data.events.length, 1)
  assert.equal(result.data.skipped, 1)
  assert.equal(result.data.events[0].payload.text, '晚安')
})

test('readVideoComments rejects invalid bvid before fetching', async () => {
  for (const bvid of ['not-a-bvid', 'BV123', 'av12345', 123]) {
    let calls = 0
    const fetchImpl = async () => {
      calls += 1
      return jsonResponse({ code: 0, data: { aid: 1 } })
    }
    await assert.rejects(
      () => readVideoComments({ bvid, cookie: '', fetchImpl }),
      (error) => error.code === 'BAD_ARGUMENTS' && error.details?.field === 'bvid',
      `expected BAD_ARGUMENTS for bvid=${String(bvid)}`
    )
    assert.equal(calls, 0)
  }
})

test('readVideoComments rejects invalid sort, ps and pn before fetching', async () => {
  const cases = [{ sort: 'new' }, { ps: 0 }, { ps: 21 }, { ps: 1.5 }, { pn: 0 }, { pn: 1.5 }]
  for (const overrides of cases) {
    let calls = 0
    const fetchImpl = async () => {
      calls += 1
      return jsonResponse({ code: 0, data: { aid: 1 } })
    }
    await assert.rejects(
      () => readVideoComments({ bvid: 'BV1Mr1ezGEva', cookie: '', fetchImpl, ...overrides }),
      (error) => error.code === 'BAD_ARGUMENTS',
      `expected BAD_ARGUMENTS for ${JSON.stringify(overrides)}`
    )
    assert.equal(calls, 0)
  }
})
