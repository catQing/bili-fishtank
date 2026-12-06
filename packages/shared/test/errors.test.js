import test from 'node:test'
import assert from 'node:assert/strict'
import { BiliError, isRetryable } from '../src/index.js'

test('BiliError extends Error and carries structured fields', () => {
  const cause = new Error('network down')
  const error = new BiliError('RISK_CONTROL', 'HTTP 412', {
    retryable: true,
    details: { status: 412 },
    cause
  })
  assert.ok(error instanceof Error)
  assert.ok(error instanceof BiliError)
  assert.equal(error.name, 'BiliError')
  assert.equal(error.message, 'HTTP 412')
  assert.equal(error.code, 'RISK_CONTROL')
  assert.equal(error.retryable, true)
  assert.deepEqual(error.details, { status: 412 })
  assert.equal(error.cause, cause)
})

test('BiliError defaults retryable, details, and cause', () => {
  const error = new BiliError('BAD_INPUT', 'bad input')
  assert.equal(error.retryable, false)
  assert.equal(error.details, null)
  assert.equal(error.cause, null)
})

test('isRetryable returns a boolean for BiliError, plain errors, and null', () => {
  assert.equal(isRetryable(new BiliError('X', 'x', { retryable: true })), true)
  assert.equal(isRetryable(new BiliError('X', 'x')), false)
  assert.equal(isRetryable(new Error('boom')), false)
  assert.equal(isRetryable(null), false)
  assert.equal(typeof isRetryable(undefined), 'boolean')
  assert.equal(typeof isRetryable('oops'), 'boolean')
})
