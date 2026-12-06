import test from 'node:test'
import assert from 'node:assert/strict'
import { BOOLEAN_FLAGS, VALUE_BOOLEAN_FLAGS, parseArgs } from '../src/cli-args.js'

test('parses command, flags, and positional args', () => {
  const parsed = parseArgs(['comments', 'BV1xx411c7mD', '--sort', 'hot', '--ps', '20', '--json'])
  assert.equal(parsed.command, 'comments')
  assert.deepEqual(parsed.positional, ['BV1xx411c7mD'])
  assert.equal(parsed.flags.sort, 'hot')
  assert.equal(parsed.flags.ps, '20')
  assert.equal(parsed.flags.json, true)
})

test('returns an empty shape for empty argv', () => {
  assert.deepEqual(parseArgs([]), { command: undefined, flags: {}, positional: [] })
})

test('declares the CLI boolean flags', () => {
  assert.deepEqual(
    [...BOOLEAN_FLAGS].sort(),
    ['check', 'del', 'dry', 'go', 'help', 'json', 'login', 'messages', 'sessions', 'unfollow', 'unlike']
  )
})

test('declares which boolean flags accept a spaced value', () => {
  assert.deepEqual(
    [...VALUE_BOOLEAN_FLAGS].sort(),
    ['del', 'login', 'unfollow', 'unlike']
  )
  for (const flag of VALUE_BOOLEAN_FLAGS) {
    assert.ok(BOOLEAN_FLAGS.has(flag))
  }
})

test('value-bearing boolean flags consume a literal true/false', () => {
  for (const flag of VALUE_BOOLEAN_FLAGS) {
    const truthy = parseArgs(['comments', `--${flag}`, 'true', 'BV1xx411c7mD'])
    assert.equal(truthy.flags[flag], true)
    assert.deepEqual(truthy.positional, ['BV1xx411c7mD'])

    const falsy = parseArgs(['comments', `--${flag}`, 'false', 'BV1xx411c7mD'])
    assert.equal(falsy.flags[flag], false)
    assert.deepEqual(falsy.positional, ['BV1xx411c7mD'])

    const after = parseArgs(['comments', 'BV1xx411c7mD', `--${flag}`])
    assert.equal(after.flags[flag], true)
    assert.deepEqual(after.positional, ['BV1xx411c7mD'])
  }
})

test('pure boolean flags never consume a following positional', () => {
  for (const flag of BOOLEAN_FLAGS) {
    if (VALUE_BOOLEAN_FLAGS.has(flag)) continue
    const parsed = parseArgs(['comments', `--${flag}`, 'BV1xx411c7mD'])
    assert.equal(parsed.flags[flag], true)
    assert.deepEqual(parsed.positional, ['BV1xx411c7mD'])
  }

  const enabled = parseArgs(['comments', '--json', 'BV1xx411c7mD'])
  assert.equal(enabled.flags.json, true)
  assert.deepEqual(enabled.positional, ['BV1xx411c7mD'])

  const disabled = parseArgs(['comments', '--json=false', 'BV1xx411c7mD'])
  assert.equal(disabled.flags.json, false)
  assert.deepEqual(disabled.positional, ['BV1xx411c7mD'])

  const dry = parseArgs(['comments', '--dry', 'false'])
  assert.equal(dry.flags.dry, true)
  assert.deepEqual(dry.positional, ['false'])
})

test('value-bearing boolean flags reject other following tokens', () => {
  for (const flag of VALUE_BOOLEAN_FLAGS) {
    for (const value of ['1', 'yes', 'TRUE', 'BV1xx411c7mD']) {
      assert.throws(
        () => parseArgs(['comments', `--${flag}`, value]),
        (error) => error.code === 'BAD_ARGUMENTS',
        `expected BAD_ARGUMENTS for --${flag} ${value}`
      )
    }
  }
})

test('treats a trailing boolean flag as true', () => {
  const parsed = parseArgs(['auth', '--json'])
  assert.deepEqual(parsed.flags, { json: true })
  assert.deepEqual(parsed.positional, [])
})

test('supports --key=value alongside positional args', () => {
  const parsed = parseArgs(['comments', '--sort=hot', '--ps=20', '--json', 'BV1xx411c7mD'])
  assert.equal(parsed.flags.sort, 'hot')
  assert.equal(parsed.flags.ps, '20')
  assert.equal(parsed.flags.json, true)
  assert.deepEqual(parsed.positional, ['BV1xx411c7mD'])
})

test('supports --key=value for path-like values', () => {
  const parsed = parseArgs(['auth', '--cookie-file=C:\\creds.json'])
  assert.equal(parsed.flags['cookie-file'], 'C:\\creds.json')
  assert.deepEqual(parsed.positional, [])
})

test('boolean flags accept explicit true/false with =', () => {
  const parsed = parseArgs([
    'like', '--unlike=false', '--del=false', '--unfollow=false', '--login=true', '--dry=true'
  ])
  assert.equal(parsed.flags.unlike, false)
  assert.equal(parsed.flags.del, false)
  assert.equal(parsed.flags.unfollow, false)
  assert.equal(parsed.flags.login, true)
  assert.equal(parsed.flags.dry, true)
})

test('boolean flags reject any other = value with BAD_ARGUMENTS', () => {
  for (const token of ['--unlike=1', '--del=', '--unfollow=yes', '--unlike=TRUE', '--sessions=0']) {
    assert.throws(
      () => parseArgs(['dm', token]),
      (error) => error.code === 'BAD_ARGUMENTS',
      `expected BAD_ARGUMENTS for ${token}`
    )
  }
})

test('keeps positional args after a flag/value pair', () => {
  const parsed = parseArgs(['comments', '--sort', 'hot', 'BV1xx411c7mD'])
  assert.equal(parsed.flags.sort, 'hot')
  assert.deepEqual(parsed.positional, ['BV1xx411c7mD'])
})

test('a value flag followed by another flag stays true', () => {
  const parsed = parseArgs(['comments', '--sort', '--json', 'BV1xx411c7mD'])
  assert.equal(parsed.flags.sort, true)
  assert.equal(parsed.flags.json, true)
  assert.deepEqual(parsed.positional, ['BV1xx411c7mD'])
})

test('locks behavior: bare -- becomes a boolean flag with an empty name', () => {
  const parsed = parseArgs(['comments', '--'])
  assert.deepEqual(parsed.flags, { '': true })
  assert.deepEqual(parsed.positional, [])
})
