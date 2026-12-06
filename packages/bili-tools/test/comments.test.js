import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { EventEnvelopeSchema } from '@fishtank/shared'
import { normalizeComment } from '../src/normalize.js'
import { readVideoComments } from '../src/commands/comments.js'

const fixture = JSON.parse(fs.readFileSync(new URL('./fixtures/comments.json', import.meta.url)))

test('normalizes a Bilibili comment into a comment.received event', () => {
  const event = normalizeComment(fixture.replies[0], {
    oid: '117710809734696',
    bvid: 'BV1Mr1ezGEva',
    type: 1,
    traceId: 'trace_1'
  })
  assert.equal(event.type, 'comment.received')
  assert.equal(event.actor.uid, '10001')
  assert.equal(event.target.oid, '117710809734696')
  assert.equal(event.target.root, '0')
  assert.equal(event.payload.text, '晚安')
  assert.equal(event.dedupeKey, 'bilibili:comment:117710809734696:322299281793')
  assert.equal(EventEnvelopeSchema.safeParse(event).success, true)
})

test('readVideoComments resolves aid and normalizes replies', async () => {
  const fetchImpl = async (url) => {
    if (String(url).includes('/view')) {
      return new Response(JSON.stringify({ code: 0, data: { aid: 117710809734696 } }), { status: 200 })
    }
    return new Response(JSON.stringify({ code: 0, data: fixture }), { status: 200 })
  }
  const result = await readVideoComments({ bvid: 'BV1Mr1ezGEva', cookie: 'SESSDATA=x', fetchImpl })
  assert.equal(result.ok, true)
  assert.equal(result.data.aid, '117710809734696')
  assert.equal(result.data.events.length, 1)
  assert.equal(result.data.events[0].payload.text, '晚安')
})

test('readVideoComments throws VIDEO_INFO_FAILED on a bad view response', async () => {
  const fetchImpl = async () => new Response(JSON.stringify({ code: -404, message: 'not found' }), { status: 200 })
  await assert.rejects(
    () => readVideoComments({ bvid: 'BV1Mr1ezGEva', cookie: 'SESSDATA=x', fetchImpl }),
    (error) => error.code === 'VIDEO_INFO_FAILED'
  )
})

test('readVideoComments throws COMMENTS_FAILED on a bad reply response', async () => {
  let calls = 0
  const fetchImpl = async () => {
    calls += 1
    if (calls === 1) return new Response(JSON.stringify({ code: 0, data: { aid: 1 } }), { status: 200 })
    return new Response(JSON.stringify({ code: -400, message: 'bad request' }), { status: 200 })
  }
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
  let calls = 0
  const fetchImpl = async () => {
    calls += 1
    if (calls === 1) return new Response(JSON.stringify({ code: 0, data: { aid: 1 } }), { status: 200 })
    return new Response(JSON.stringify({ code: -412, message: 'risk' }), { status: 200 })
  }
  await assert.rejects(
    () => readVideoComments({ bvid: 'BV1Mr1ezGEva', cookie: 'SESSDATA=x', fetchImpl }),
    (error) => error.code === 'RISK_CONTROL' && error.retryable === true
  )
})
