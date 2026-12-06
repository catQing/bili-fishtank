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
