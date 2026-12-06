import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { EventEnvelopeSchema, hashUid, toIso } from '@fishtank/shared'
import { listSessions, normalizeDmMessage, readMessages } from '../src/commands/dm.js'

const sessionsFixture = JSON.parse(fs.readFileSync(new URL('./fixtures/sessions.json', import.meta.url)))
const messagesFixture = JSON.parse(fs.readFileSync(new URL('./fixtures/messages.json', import.meta.url)))
const validMessage = messagesFixture.messages[0]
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

test('normalizeDmMessage normalizes a text message into a dm.received event', () => {
  const event = normalizeDmMessage(validMessage, { traceId: 'trace_dm' })
  assert.equal(event.type, 'dm.received')
  assert.equal(event.schemaVersion, 1)
  assert.equal(event.source, 'bilibili')
  assert.equal(event.actor.uid, '10001')
  assert.equal(event.actor.nameHash, hashUid('10001'))
  assert.deepEqual(event.target, { kind: 'dm', oid: '10002', type: 1 })
  assert.deepEqual(event.payload, { msgKey: '7001', text: '在吗', msgType: 1 })
  assert.equal(event.dedupeKey, 'bilibili:dm:7001')
  assert.equal(event.rawRef, null)
  assert.equal(event.traceId, 'trace_dm')
  assert.equal(event.occurredAt, toIso(1796467200))
  assert.equal(EventEnvelopeSchema.safeParse(event).success, true)
})

test('normalizeDmMessage falls back to msg_seqno and keeps plain text content', () => {
  const withoutKey = { ...validMessage }
  delete withoutKey.msg_key
  const event = normalizeDmMessage(
    { ...withoutKey, msg_seqno: 8002, content: '  纯文本  ' },
    { traceId: 'trace_dm' }
  )
  assert.equal(event.payload.msgKey, '8002')
  assert.equal(event.payload.text, '纯文本')
  assert.equal(event.dedupeKey, 'bilibili:dm:8002')
  assert.equal(EventEnvelopeSchema.safeParse(event).success, true)
})

test('normalizeDmMessage rejects missing or invalid required fields', () => {
  const cases = [
    ['msg_key', { ...validMessage, msg_key: undefined }],
    ['msg_key', { ...validMessage, msg_key: '   ' }],
    ['timestamp', { ...validMessage, timestamp: undefined }],
    ['timestamp', { ...validMessage, timestamp: 'soon' }],
    ['timestamp', { ...validMessage, timestamp: 0 }],
    ['timestamp', { ...validMessage, timestamp: OVERSIZED }],
    ['sender_uid', { ...validMessage, sender_uid: -1 }],
    ['sender_uid', { ...validMessage, sender_uid: '10001' }],
    ['receiver_id', { ...validMessage, receiver_id: 0 }],
    ['receiver_id', { ...validMessage, receiver_id: -5 }],
    ['receiver_id', { ...validMessage, receiver_id: '10002' }],
    ['msg_type', { ...validMessage, msg_type: 1.5 }],
    ['msg_type', { ...validMessage, msg_type: '1' }]
  ]
  for (const [field, raw] of cases) {
    assert.throws(
      () => normalizeDmMessage(raw, { traceId: 'trace_dm' }),
      (error) => error.code === 'BAD_DM_MESSAGE' && error.details?.field === field,
      `expected BAD_DM_MESSAGE for ${field}`
    )
  }
  assert.throws(
    () => normalizeDmMessage(null, { traceId: 'trace_dm' }),
    (error) => error.code === 'BAD_DM_MESSAGE'
  )
  assert.throws(
    () => normalizeDmMessage(validMessage, { traceId: '  ' }),
    (error) => error.code === 'BAD_DM_MESSAGE' && error.details?.field === 'traceId'
  )
})

test('normalizeDmMessage accepts sender_uid 0 for system messages', () => {
  const event = normalizeDmMessage({ ...validMessage, sender_uid: 0 }, { traceId: 'trace_dm' })
  assert.equal(event.actor.uid, '0')
  assert.equal(EventEnvelopeSchema.safeParse(event).success, true)
})

test('listSessions requests the session list with the expected params', async () => {
  const { requests, fetchImpl } = stubFetch({ code: 0, data: sessionsFixture })
  const result = await listSessions({ cookie: 'SESSDATA=x', size: 50, fetchImpl })
  assert.equal(result.ok, true)
  assert.equal(result.code, 0)
  assert.equal(result.message, 'OK')
  assert.equal(typeof result.requestId, 'string')
  assert.deepEqual(result.data.sessions, sessionsFixture.session_list)
  assert.equal(requests.length, 1)
  assert.equal(requests[0].headers.cookie, 'SESSDATA=x')
  assert.equal(requests[0].headers.referer, 'https://message.bilibili.com/')
  const url = new URL(requests[0].url)
  assert.equal(url.origin, 'https://api.vc.bilibili.com')
  assert.equal(url.pathname, '/session_svr/v1/session_svr/get_sessions')
  assert.equal(url.searchParams.get('session_type'), '4')
  assert.equal(url.searchParams.get('size'), '50')
  assert.equal(url.searchParams.get('mobi_app'), 'web')
})

test('listSessions defaults size to 20 and returns no sessions when absent', async () => {
  const { requests, fetchImpl } = stubFetch({ code: 0, data: null })
  const result = await listSessions({ cookie: '', fetchImpl })
  assert.deepEqual(result.data.sessions, [])
  assert.equal(new URL(requests[0].url).searchParams.get('size'), '20')
})

test('listSessions throws SESSIONS_FAILED with details on a bad response', async () => {
  const { fetchImpl } = stubFetch({ code: -400, message: 'bad request' })
  await assert.rejects(
    () => listSessions({ cookie: '', fetchImpl }),
    (error) =>
      error.code === 'SESSIONS_FAILED' &&
      error.details?.code === -400 &&
      error.details?.message === 'bad request' &&
      typeof error.requestId === 'string'
  )
})

test('listSessions preserves RISK_CONTROL on a risk-controlled response', async () => {
  const { fetchImpl } = stubFetch({ code: -412, message: 'risk' })
  await assert.rejects(
    () => listSessions({ cookie: '', fetchImpl }),
    (error) =>
      error.code === 'RISK_CONTROL' &&
      error.retryable === true &&
      typeof error.requestId === 'string'
  )
})

test('listSessions rejects an invalid size before fetching', async () => {
  for (const size of [0, 101, 1.5, '20']) {
    let calls = 0
    const fetchImpl = async () => {
      calls += 1
      return jsonResponse({ code: 0, data: sessionsFixture })
    }
    await assert.rejects(
      () => listSessions({ cookie: '', size, fetchImpl }),
      (error) => error.code === 'BAD_ARGUMENTS' && error.details?.field === 'size',
      `expected BAD_ARGUMENTS for size=${String(size)}`
    )
    assert.equal(calls, 0, `expected no fetch for size=${String(size)}`)
  }
})

test('readMessages requests messages and normalizes them', async () => {
  const { requests, fetchImpl } = stubFetch({ code: 0, data: messagesFixture })
  const result = await readMessages({ talkerId: 10001, cookie: 'SESSDATA=x', fetchImpl })
  assert.equal(result.ok, true)
  assert.equal(result.code, 0)
  assert.equal(result.message, 'OK')
  assert.equal(typeof result.requestId, 'string')
  assert.equal(result.data.events.length, 1)
  assert.equal(result.data.skipped, 0)
  const [event] = result.data.events
  assert.equal(event.type, 'dm.received')
  assert.equal(event.actor.uid, '10001')
  assert.equal(event.target.oid, '10002')
  assert.equal(event.payload.text, '在吗')
  assert.equal(EventEnvelopeSchema.safeParse(event).success, true)
  assert.equal(requests.length, 1)
  assert.equal(requests[0].headers.cookie, 'SESSDATA=x')
  assert.equal(requests[0].headers.referer, 'https://message.bilibili.com/')
  const url = new URL(requests[0].url)
  assert.equal(url.origin, 'https://api.vc.bilibili.com')
  assert.equal(url.pathname, '/svr_sync/v1/svr_sync/fetch_session_msgs')
  assert.equal(url.searchParams.get('talker_id'), '10001')
  assert.equal(url.searchParams.get('session_type'), '1')
  assert.equal(url.searchParams.get('size'), '20')
  assert.equal(url.searchParams.get('mobi_app'), 'web')
})

test('readMessages forwards explicit sessionType and size', async () => {
  const { requests, fetchImpl } = stubFetch({ code: 0, data: { messages: [] } })
  await readMessages({ talkerId: 10001, sessionType: 2, size: 2000, cookie: '', fetchImpl })
  const url = new URL(requests[0].url)
  assert.equal(url.searchParams.get('talker_id'), '10001')
  assert.equal(url.searchParams.get('session_type'), '2')
  assert.equal(url.searchParams.get('size'), '2000')
  assert.equal(url.searchParams.get('mobi_app'), 'web')
})

test('readMessages preserves a 19-digit talkerId string in the URL', async () => {
  const talkerId = '1044400681921806345'
  const { requests, fetchImpl } = stubFetch({ code: 0, data: messagesFixture })
  const result = await readMessages({ talkerId, cookie: '', fetchImpl })
  assert.equal(result.data.events.length, 1)
  assert.equal(new URL(requests[0].url).searchParams.get('talker_id'), talkerId)
})

test('readMessages skips an unnormalizable message and counts it', async () => {
  const { fetchImpl } = stubFetch({ code: 0, data: { messages: [null, validMessage] } })
  const result = await readMessages({ talkerId: 10001, cookie: '', fetchImpl })
  assert.equal(result.data.events.length, 1)
  assert.equal(result.data.skipped, 1)
  assert.equal(result.data.events[0].payload.text, '在吗')
})

test('readMessages returns no events when messages are absent or not an array', async () => {
  for (const data of [null, {}, { messages: 'nope' }, { messages: 42 }]) {
    const { fetchImpl } = stubFetch({ code: 0, data })
    const result = await readMessages({ talkerId: 10001, cookie: '', fetchImpl })
    assert.deepEqual(result.data.events, [])
    assert.equal(result.data.skipped, 0)
  }
})

test('readMessages throws MESSAGES_FAILED with details on a bad response', async () => {
  const { fetchImpl } = stubFetch({ code: -400, message: 'bad request' })
  await assert.rejects(
    () => readMessages({ talkerId: 10001, cookie: '', fetchImpl }),
    (error) =>
      error.code === 'MESSAGES_FAILED' &&
      error.details?.code === -400 &&
      error.details?.message === 'bad request' &&
      typeof error.requestId === 'string'
  )
})

test('readMessages preserves RISK_CONTROL on a risk-controlled response', async () => {
  const { fetchImpl } = stubFetch({ code: -412, message: 'risk' })
  await assert.rejects(
    () => readMessages({ talkerId: 10001, cookie: '', fetchImpl }),
    (error) =>
      error.code === 'RISK_CONTROL' &&
      error.retryable === true &&
      typeof error.requestId === 'string'
  )
})

test('readMessages rejects invalid talkerId, sessionType and size before fetching', async () => {
  const cases = [
    ['talkerId', 0],
    ['talkerId', '0'],
    ['talkerId', -1],
    ['talkerId', 1.5],
    ['talkerId', 'abc'],
    ['talkerId', ''],
    ['talkerId', OVERSIZED],
    ['sessionType', 0],
    ['sessionType', 3],
    ['sessionType', '1'],
    ['sessionType', 1.5],
    ['size', 0],
    ['size', 2001],
    ['size', 1.5],
    ['size', '20']
  ]
  for (const [field, value] of cases) {
    let calls = 0
    const fetchImpl = async () => {
      calls += 1
      return jsonResponse({ code: 0, data: messagesFixture })
    }
    await assert.rejects(
      () => readMessages({ talkerId: 10001, cookie: '', fetchImpl, [field]: value }),
      (error) => error.code === 'BAD_ARGUMENTS' && error.details?.field === field,
      `expected BAD_ARGUMENTS for ${field}=${String(value)}`
    )
    assert.equal(calls, 0, `expected no fetch for ${field}=${String(value)}`)
  }
})
