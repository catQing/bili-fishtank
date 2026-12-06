import test from 'node:test'
import assert from 'node:assert/strict'
import { createRunBili } from '../src/engine/run-bili.js'

test('runBili spawns the CLI and parses its JSON envelope', async () => {
  const calls = []
  const run = createRunBili('D:/cli.mjs', {
    execFileImpl: (file, args, options, callback) => {
      calls.push({ file, args, options })
      callback(null, '{"ok":true,"code":0,"data":{"rpid":"1"}}')
    }
  })
  const result = await run(['comment', '--dry'])
  assert.equal(result.ok, true)
  assert.equal(result.data.rpid, '1')
  assert.equal(calls[0].file, process.execPath)
  assert.deepEqual(calls[0].args.slice(1), ['comment', '--dry'])
})

test('runBili parses JSON from a non-zero CLI exit', async () => {
  const run = createRunBili('D:/cli.mjs', {
    execFileImpl: (file, args, options, callback) => {
      const error = new Error('exit 1')
      error.stdout = '{"ok":false,"code":"COMMENT_FAILED","message":"no"}'
      callback(error, error.stdout)
    }
  })
  const result = await run(['comment'])
  assert.equal(result.ok, false)
  assert.equal(result.code, 'COMMENT_FAILED')
})

test('runBili reports malformed output without throwing', async () => {
  const run = createRunBili('D:/cli.mjs', {
    execFileImpl: (file, args, options, callback) => callback(null, 'not json')
  })
  const result = await run(['help'])
  assert.equal(result.ok, false)
  assert.equal(result.code, 'BAD_CLI_OUTPUT')
})
