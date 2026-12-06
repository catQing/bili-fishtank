import test from 'node:test'
import assert from 'node:assert/strict'
import { parseArgs } from '../src/cli-args.js'

test('parses command, flags, and positional args', () => {
  const parsed = parseArgs(['comments', 'BV1xx411c7mD', '--sort', 'hot', '--ps', '30', '--json'])
  assert.equal(parsed.command, 'comments')
  assert.deepEqual(parsed.positional, ['BV1xx411c7mD'])
  assert.equal(parsed.flags.sort, 'hot')
  assert.equal(parsed.flags.ps, '30')
  assert.equal(parsed.flags.json, true)
})

test('returns an empty shape for empty argv', () => {
  assert.deepEqual(parseArgs([]), { command: undefined, flags: {}, positional: [] })
})

test('treats a trailing boolean flag as true', () => {
  const parsed = parseArgs(['auth', '--json'])
  assert.deepEqual(parsed.flags, { json: true })
  assert.deepEqual(parsed.positional, [])
})

test('locks behavior: a value-less flag followed by a positional consumes it', () => {
  // Task 5 must pass --json after positional args, or this token becomes the flag value.
  const parsed = parseArgs(['comments', '--json', 'BV1xx411c7mD'])
  assert.equal(parsed.flags.json, 'BV1xx411c7mD')
  assert.deepEqual(parsed.positional, [])
})

test('keeps positional args after a flag/value pair', () => {
  const parsed = parseArgs(['comments', '--sort', 'hot', 'BV1xx411c7mD'])
  assert.equal(parsed.flags.sort, 'hot')
  assert.deepEqual(parsed.positional, ['BV1xx411c7mD'])
})

test('locks behavior: bare -- becomes a boolean flag with an empty name', () => {
  const parsed = parseArgs(['comments', '--'])
  assert.deepEqual(parsed.flags, { '': true })
  assert.deepEqual(parsed.positional, [])
})
