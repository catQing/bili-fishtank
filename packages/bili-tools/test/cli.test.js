import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { runCli } from '../src/cli.js'

const commentsFixture = JSON.parse(fs.readFileSync(new URL('./fixtures/comments.json', import.meta.url)))
const sessionsFixture = JSON.parse(fs.readFileSync(new URL('./fixtures/sessions.json', import.meta.url)))

const BVID = 'BV1Mr1ezGEva'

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

function writeTempCredentials(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bili-cli-test-'))
  const file = path.join(dir, 'credentials.json')
  fs.writeFileSync(file, JSON.stringify({
    sessdata: 'sessdata-test',
    bili_jct: 'csrf-test',
    buvid3: 'buvid-test',
    dede_user_id: '10001'
  }))
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  return file
}

function mockFetch(t, handler) {
  const originalFetch = globalThis.fetch
  const calls = []
  globalThis.fetch = async (url, init = {}) => {
    const target = String(url)
    calls.push({ url: target, init })
    return handler(target, init)
  }
  t.after(() => {
    globalThis.fetch = originalFetch
  })
  return calls
}

const jsonResponse = (body) => new Response(JSON.stringify(body), { status: 200 })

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
  assert.match(out.stderr, /用法/)
  assert.doesNotMatch(out.stderr, /NO_CREDENTIALS|凭据文件不存在|凭据文件无法读取|凭据缺少/)
})

test('runCli rejects a bare --cookie-file with a usage error', async () => {
  const out = captureIo()
  const code = await runCli(['auth', '--cookie-file'], out.io)
  assert.equal(code, 2)
  assert.match(out.stderr, /用法错误|参数错误/)
})

test('runCli rejects an empty --cookie-file with a usage error', async () => {
  const out = captureIo()
  const code = await runCli(['auth', '--cookie-file='], out.io)
  assert.equal(code, 2)
  assert.match(out.stderr, /用法错误|参数错误/)
})

test('runCli auth status prints account JSON and returns 0', async (t) => {
  const file = writeTempCredentials(t)
  mockFetch(t, () => jsonResponse({
    code: 0,
    message: 'OK',
    data: { isLogin: true, mid: 10001, uname: '小鱼干' }
  }))

  const out = captureIo()
  const code = await runCli(['auth', 'status', '--cookie-file', file], out.io)
  assert.equal(code, 0)
  const payload = JSON.parse(out.stdout)
  assert.equal(payload.ok, true)
  assert.equal(payload.data.mid, 10001)
  assert.equal(payload.data.uname, '小鱼干')
})

test('runCli comments resolves the video and prints normalized events', async (t) => {
  const file = writeTempCredentials(t)
  const calls = mockFetch(t, (url) => {
    if (url.includes('/x/web-interface/view')) {
      return jsonResponse({ code: 0, data: { aid: 117710809734696 } })
    }
    if (url.includes('/x/v2/reply')) {
      return jsonResponse({ code: 0, data: commentsFixture })
    }
    throw new Error(`unexpected url: ${url}`)
  })

  const out = captureIo()
  const code = await runCli(['comments', BVID, '--sort', 'hot', '--ps', '30', '--cookie-file', file], out.io)
  assert.equal(code, 0)
  const payload = JSON.parse(out.stdout)
  assert.equal(payload.ok, true)
  assert.equal(payload.data.aid, '117710809734696')
  assert.equal(payload.data.events.length, 1)
  assert.equal(payload.data.events[0].payload.text, '晚安')
  assert.equal(calls.length, 2)
  const replyUrl = new URL(calls[1].url)
  assert.equal(replyUrl.pathname, '/x/v2/reply')
  assert.equal(replyUrl.searchParams.get('oid'), '117710809734696')
  assert.equal(replyUrl.searchParams.get('sort'), '2')
  assert.equal(replyUrl.searchParams.get('ps'), '30')
})

test('runCli comment --dry prints the dry-run body without fetching', async (t) => {
  const file = writeTempCredentials(t)
  const calls = mockFetch(t, () => {
    throw new Error('dry-run must not fetch')
  })

  const out = captureIo()
  const code = await runCli([
    'comment', '--oid', '1', '--message', 'x', '--dry', '--cookie-file', file
  ], out.io)
  assert.equal(code, 0)
  const payload = JSON.parse(out.stdout)
  assert.equal(payload.ok, true)
  assert.equal(payload.message, 'dry-run')
  assert.equal(payload.data.dry, true)
  assert.equal(payload.data.body.oid, '1')
  assert.equal(payload.data.body.message, 'x')
  assert.equal(calls.length, 0)
})

test('runCli dm --sessions prints sessions', async (t) => {
  const file = writeTempCredentials(t)
  const calls = mockFetch(t, (url) => {
    assert.match(url, /get_sessions/)
    return jsonResponse({ code: 0, data: sessionsFixture })
  })

  const out = captureIo()
  const code = await runCli(['dm', '--sessions', '--cookie-file', file], out.io)
  assert.equal(code, 0)
  const payload = JSON.parse(out.stdout)
  assert.equal(payload.ok, true)
  assert.deepEqual(payload.data.sessions, sessionsFixture.session_list)
  assert.equal(calls.length, 1)
})

test('runCli dispatches when --json precedes the bvid positional', async (t) => {
  const file = writeTempCredentials(t)
  const calls = mockFetch(t, (url) => {
    if (url.includes('/x/web-interface/view')) {
      return jsonResponse({ code: 0, data: { aid: 117710809734696 } })
    }
    if (url.includes('/x/v2/reply')) {
      return jsonResponse({ code: 0, data: commentsFixture })
    }
    throw new Error(`unexpected url: ${url}`)
  })

  const out = captureIo()
  const code = await runCli(['comments', '--json', BVID, '--cookie-file', file], out.io)
  assert.equal(code, 0)
  const payload = JSON.parse(out.stdout)
  assert.equal(payload.ok, true)
  assert.equal(payload.data.events.length, 1)
  const viewUrl = new URL(calls[0].url)
  assert.equal(viewUrl.pathname, '/x/web-interface/view')
  assert.equal(viewUrl.searchParams.get('bvid'), BVID)
})
