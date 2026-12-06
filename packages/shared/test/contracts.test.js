import test from 'node:test'
import assert from 'node:assert/strict'
import { ApiResultSchema, EventEnvelopeSchema } from '../src/index.js'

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
  assert.equal(EventEnvelopeSchema.safeParse(event).success, false)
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
