import test from 'node:test'
import assert from 'node:assert/strict'
import { ApiOkSchema, ApiResultSchema, EVENT_TYPES, EventEnvelopeSchema } from '../src/index.js'

test('accepts a minimal comment.received event', () => {
  const event = {
    schemaVersion: 1,
    eventId: 'evt_1',
    type: 'comment.received',
    source: 'bilibili',
    occurredAt: '2026-12-06T01:20:00+08:00',
    receivedAt: '2026-12-06T01:20:03+08:00',
    actor: { uid: '10001' },
    target: { kind: 'video', oid: '117710809734696', root: '0', parent: '0' },
    payload: { text: '晚安', likes: 3 },
    dedupeKey: 'bilibili:comment:117710809734696:322299281793',
    traceId: 'trace_1'
  }
  assert.equal(EventEnvelopeSchema.safeParse(event).success, true)
})

test('rejects an event without dedupeKey', () => {
  const event = {
    schemaVersion: 1,
    eventId: 'evt_1',
    type: 'comment.received',
    source: 'bilibili',
    occurredAt: '2026-12-06T01:20:00+08:00',
    receivedAt: '2026-12-06T01:20:03+08:00',
    actor: { uid: '10001' },
    target: { kind: 'video', oid: '1', root: '0', parent: '0' },
    payload: {},
    traceId: 'trace_1'
  }
  const result = EventEnvelopeSchema.safeParse(event)
  assert.equal(result.success, false)
  assert.ok(result.error.issues.some((issue) => issue.path[0] === 'dedupeKey'))
})

test('accepts an error ApiResult', () => {
  const result = {
    ok: false,
    code: 'RISK_CONTROL',
    message: 'HTTP 412',
    retryable: true,
    requestId: 'req_1'
  }
  assert.equal(ApiResultSchema.safeParse(result).success, true)
})

test('accepts an error ApiResult with details null', () => {
  const result = ApiResultSchema.safeParse({
    ok: false,
    code: 'RISK_CONTROL',
    message: 'HTTP 412',
    retryable: true,
    requestId: 'req_1',
    details: null
  })
  assert.equal(result.success, true)
})

test('accepts an ok ApiResult and defaults message to OK', () => {
  const result = ApiOkSchema.safeParse({
    ok: true,
    code: 0,
    requestId: 'req_1',
    data: { text: '晚安' }
  })
  assert.equal(result.success, true)
  assert.equal(result.data.message, 'OK')
})

test('rejects an ok ApiResult without data', () => {
  const result = ApiOkSchema.safeParse({
    ok: true,
    code: 0,
    requestId: 'req_1'
  })
  assert.equal(result.success, false)
})

test('rejects an ok ApiResult with an empty requestId', () => {
  const result = ApiOkSchema.safeParse({
    ok: true,
    code: 0,
    requestId: '',
    data: {}
  })
  assert.equal(result.success, false)
})

test('accepts rawRef null or omitted in an event', () => {
  const event = {
    schemaVersion: 1,
    eventId: 'evt_1',
    type: 'comment.received',
    source: 'bilibili',
    occurredAt: '2026-12-06T01:20:00+08:00',
    receivedAt: '2026-12-06T01:20:03+08:00',
    actor: { uid: '10001' },
    target: { kind: 'video', oid: '1', root: '0', parent: '0' },
    payload: {},
    dedupeKey: 'bilibili:comment:1:1',
    traceId: 'trace_1'
  }
  assert.equal(EventEnvelopeSchema.safeParse(event).success, true)
  assert.equal(EventEnvelopeSchema.safeParse({ ...event, rawRef: null }).success, true)
})

test('rejects an event whose receivedAt is earlier than occurredAt', () => {
  const event = {
    schemaVersion: 1,
    eventId: 'evt_1',
    type: 'comment.received',
    source: 'bilibili',
    occurredAt: '2026-12-06T01:20:03+08:00',
    receivedAt: '2026-12-06T01:20:00+08:00',
    actor: { uid: '10001' },
    target: { kind: 'video', oid: '1', root: '0', parent: '0' },
    payload: {},
    dedupeKey: 'bilibili:comment:1:1',
    traceId: 'trace_1'
  }
  const result = EventEnvelopeSchema.safeParse(event)
  assert.equal(result.success, false)
  assert.ok(result.error.issues.some((issue) => issue.path[0] === 'receivedAt'))
})

test('exports 13 event types', () => {
  assert.equal(EVENT_TYPES.length, 13)
})
