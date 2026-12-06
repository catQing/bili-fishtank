import test from 'node:test'
import assert from 'node:assert/strict'
import { BiliError, hashUid, newId, newRequestId, newTraceId } from '../src/index.js'

const assertBiliError = (fn, code) => {
  assert.throws(fn, (error) => {
    assert.ok(error instanceof BiliError)
    assert.equal(error.code, code)
    return true
  })
}

test('newId prefixes the id with the given prefix', () => {
  assert.match(newId('evt'), /^evt_[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/)
})

test('newTraceId and newRequestId use their own prefixes', () => {
  assert.match(newTraceId(), /^trace_[0-9a-f-]{36}$/)
  assert.match(newRequestId(), /^req_[0-9a-f-]{36}$/)
})

test('hashUid is stable and 16 characters long', () => {
  assert.equal(hashUid(10001), hashUid('10001'))
  assert.equal(hashUid(10001), 'e443169117a184f9')
  assert.equal(hashUid(10001).length, 16)
  assert.match(hashUid(10001), /^[0-9a-f]{16}$/)
})

test('newId rejects an empty or non-string prefix', () => {
  assertBiliError(() => newId(''), 'BAD_ID_PREFIX')
  assertBiliError(() => newId(undefined), 'BAD_ID_PREFIX')
})
