import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { runCli } from '../src/cli.js'

function captureIo() {
  let stdout = ''
  let stderr = ''
  return {
    io: {
      stdout: { write: (chunk) => { stdout += chunk } },
      stderr: { write: (chunk) => { stderr += chunk } }
    },
    get stdout() { return stdout },
    get stderr() { return stderr }
  }
}

test('runCli prints usage for empty argv', async () => {
  const out = captureIo()
  assert.equal(await runCli([], out.io), 0)
  assert.match(out.stdout, /用法/)
})

test('runCli prints usage for help', async () => {
  const out = captureIo()
  assert.equal(await runCli(['help'], out.io), 0)
  assert.match(out.stdout, /用法/)
})

test('runCli prints usage for --help', async () => {
  const out = captureIo()
  assert.equal(await runCli(['--help'], out.io), 0)
  assert.match(out.stdout, /用法/)
})

test('runCli rejects unknown commands without reading credentials', async () => {
  const out = captureIo()
  const missing = path.join(os.tmpdir(), `bili-missing-${process.pid}-${Date.now()}.json`)
  const code = await runCli(['frobnicate', '--cookie-file', missing], out.io)
  assert.equal(code, 2)
  assert.match(out.stderr, /未知命令/)
  assert.doesNotMatch(out.stderr, /NO_CREDENTIALS|凭据/)
})

test('runCli rejects a bare --cookie-file with a usage error', async () => {
  const out = captureIo()
  const code = await runCli(['auth', '--cookie-file'], out.io)
  assert.equal(code, 2)
  assert.match(out.stderr, /用法错误|参数错误/)
})

test('runCli auth prints account JSON and returns 0', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bili-cli-test-'))
  const file = path.join(dir, 'credentials.json')
  fs.writeFileSync(file, JSON.stringify({ sessdata: 'test', bili_jct: 'csrf' }))
  const originalFetch = globalThis.fetch
  globalThis.fetch = async () => new Response(JSON.stringify({
    code: 0,
    message: 'OK',
    data: { isLogin: true, mid: 10001, uname: '小鱼干' }
  }), { status: 200 })
  t.after(() => {
    globalThis.fetch = originalFetch
    fs.rmSync(dir, { recursive: true, force: true })
  })

  const out = captureIo()
  const code = await runCli(['auth', '--cookie-file', file], out.io)
  assert.equal(code, 0)
  const payload = JSON.parse(out.stdout)
  assert.equal(payload.ok, true)
  assert.equal(payload.data.mid, 10001)
  assert.equal(payload.data.uname, '小鱼干')
})
