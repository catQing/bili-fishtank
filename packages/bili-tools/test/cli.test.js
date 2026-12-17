import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { runCli } from '../src/cli.js'

const commentsFixture = JSON.parse(fs.readFileSync(new URL('./fixtures/comments.json', import.meta.url)))
const sessionsFixture = JSON.parse(fs.readFileSync(new URL('./fixtures/sessions.json', import.meta.url)))
const messagesFixture = JSON.parse(fs.readFileSync(new URL('./fixtures/messages.json', import.meta.url)))

const BVID = 'BV1Mr1ezGEva'
const AID = '1044400681921806345'
const MEDIA_ID = '1044400681921806346'
const FID = '1044400681921806347'
const VIDEO_OID = '117710809734696'

function captureIo() {
  let stdout = ''
  let stderr = ''
  const write = (chunk, callback) => {
    if (typeof callback === 'function') callback()
  }
  return {
    io: {
      stdout: { write: (chunk, callback) => { stdout += chunk; write(chunk, callback) } },
      stderr: { write: (chunk, callback) => { stderr += chunk; write(chunk, callback) } }
    },
    get stdout() { return stdout },
    get stderr() { return stderr }
  }
}

function tempDir(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bili-cli-test-'))
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  return dir
}

function tempCredentialPath(t) {
  return path.join(tempDir(t), 'credentials.json')
}

function writeTempCredentials(t) {
  const file = tempCredentialPath(t)
  fs.writeFileSync(file, JSON.stringify({
    sessdata: 'sessdata-test',
    bili_jct: 'csrf-test',
    buvid3: 'buvid-test',
    dede_user_id: '10001'
  }))
  return file
}

function missingCredentialPath() {
  return path.join(os.tmpdir(), `bili-missing-${process.pid}-${Date.now()}-${Math.random()}.json`)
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
  assert.match(out.stdout, /布尔选项/)
  assert.match(out.stdout, /--help/)
})

test('runCli prints usage for --help', async () => {
  const out = captureIo()
  assert.equal(await runCli(['--help'], out.io), 0)
  assert.match(out.stdout, /用法/)
})

test('runCli returns usage for the --help flag before reading credentials', async () => {
  const missing = missingCredentialPath()
  for (const argv of [['auth', '--help'], ['comments', '--help']]) {
    const out = captureIo()
    const code = await runCli([...argv, '--cookie-file', missing], out.io)
    assert.equal(code, 0, `expected usage exit for ${argv.join(' ')}`)
    assert.match(out.stdout, /用法/)
    assert.equal(out.stderr, '')
  }
})

test('runCli rejects unknown commands without reading credentials', async () => {
  const out = captureIo()
  const code = await runCli(['frobnicate', '--cookie-file', missingCredentialPath()], out.io)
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

test('runCli rejects an invalid boolean value as a usage error', async () => {
  for (const booleanArgs of [
    ['--unlike=1'],
    ['--unlike=yes'],
    ['--unlike='],
    ['--unlike', '1'],
    ['--unlike', 'yes']
  ]) {
    const out = captureIo()
    const code = await runCli(['like', '--bvid', BVID, '--dry', ...booleanArgs], out.io)
    assert.equal(code, 2, `expected usage exit for ${booleanArgs.join(' ')}`)
    assert.match(out.stderr, /用法错误/)
  }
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
  const code = await runCli(['comments', BVID, '--sort', 'hot', '--ps', '20', '--cookie-file', file], out.io)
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
  assert.equal(replyUrl.searchParams.get('ps'), '20')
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

test('runCli dm --messages prints normalized events', async (t) => {
  const file = writeTempCredentials(t)
  const calls = mockFetch(t, (url) => {
    if (url.includes('/fetch_session_msgs')) {
      return jsonResponse({ code: 0, data: messagesFixture })
    }
    throw new Error(`unexpected url: ${url}`)
  })

  const out = captureIo()
  const code = await runCli(['dm', '--messages', '--talker', '10001', '--cookie-file', file], out.io)
  assert.equal(code, 0)
  const payload = JSON.parse(out.stdout)
  assert.equal(payload.data.events.length, 1)
  assert.equal(payload.data.events[0].payload.text, '在吗')
  const url = new URL(calls[0].url)
  assert.equal(url.pathname, '/svr_sync/v1/svr_sync/fetch_session_msgs')
  assert.equal(url.searchParams.get('talker_id'), '10001')
  assert.equal(url.searchParams.get('session_type'), '1')
  assert.equal(url.searchParams.get('size'), '20')
})

test('runCli dm --messages passes --session-type and --size', async (t) => {
  const file = writeTempCredentials(t)
  const calls = mockFetch(t, (url) => {
    if (url.includes('/fetch_session_msgs')) {
      return jsonResponse({ code: 0, data: messagesFixture })
    }
    throw new Error(`unexpected url: ${url}`)
  })

  const out = captureIo()
  const code = await runCli([
    'dm', '--messages', '--talker', '10001', '--session-type', '2', '--size', '5',
    '--cookie-file', file
  ], out.io)
  assert.equal(code, 0)
  const url = new URL(calls[0].url)
  assert.equal(url.searchParams.get('talker_id'), '10001')
  assert.equal(url.searchParams.get('session_type'), '2')
  assert.equal(url.searchParams.get('size'), '5')
  assert.equal(calls.length, 1)
})

test('runCli dm --messages rejects invalid --session-type and --size', async (t) => {
  const file = writeTempCredentials(t)
  const calls = mockFetch(t, () => {
    throw new Error('validation must not fetch')
  })

  for (const extra of [
    ['--session-type', '3'],
    ['--session-type', 'nope'],
    ['--size', '0'],
    ['--size', 'nope']
  ]) {
    const out = captureIo()
    await assert.rejects(
      () => runCli([
        'dm', '--messages', '--talker', '10001', ...extra, '--cookie-file', file
      ], out.io),
      (error) => error.code === 'BAD_ARGUMENTS',
      `expected BAD_ARGUMENTS for ${extra.join(' ')}`
    )
  }
  assert.equal(calls.length, 0)
})

test('runCli thread prints normalized replies', async (t) => {
  const file = writeTempCredentials(t)
  const calls = mockFetch(t, (url) => {
    if (url.includes('/x/v2/reply/reply')) {
      return jsonResponse({ code: 0, data: commentsFixture })
    }
    throw new Error(`unexpected url: ${url}`)
  })

  const out = captureIo()
  const code = await runCli([
    'thread', '--oid', VIDEO_OID, '--root', '322299281793', '--bvid', BVID, '--cookie-file', file
  ], out.io)
  assert.equal(code, 0)
  const payload = JSON.parse(out.stdout)
  assert.equal(payload.data.events.length, 1)
  assert.equal(payload.data.events[0].payload.text, '晚安')
  const url = new URL(calls[0].url)
  assert.equal(url.pathname, '/x/v2/reply/reply')
  assert.equal(url.searchParams.get('oid'), VIDEO_OID)
  assert.equal(url.searchParams.get('root'), '322299281793')
  assert.equal(url.searchParams.get('type'), '1')
  assert.equal(url.searchParams.get('ps'), '20')
  assert.equal(url.searchParams.get('pn'), '1')
})

test('runCli dynamic-comments prints normalized events with flags', async (t) => {
  const file = writeTempCredentials(t)
  const calls = mockFetch(t, (url) => {
    if (url.includes('/x/v2/reply')) {
      return jsonResponse({ code: 0, data: commentsFixture })
    }
    throw new Error(`unexpected url: ${url}`)
  })

  const out = captureIo()
  const code = await runCli([
    'dynamic-comments', VIDEO_OID, '--type', '11', '--sort', 'time', '--ps', '20', '--pn', '2',
    '--cookie-file', file
  ], out.io)
  assert.equal(code, 0)
  const payload = JSON.parse(out.stdout)
  assert.equal(payload.data.events.length, 1)
  const url = new URL(calls[0].url)
  assert.equal(url.pathname, '/x/v2/reply')
  assert.equal(url.searchParams.get('type'), '11')
  assert.equal(url.searchParams.get('oid'), VIDEO_OID)
  assert.equal(url.searchParams.get('sort'), '0')
  assert.equal(url.searchParams.get('ps'), '20')
  assert.equal(url.searchParams.get('pn'), '2')
})

test('runCli dynamic --dry prints the dry-run body without fetching', async (t) => {
  const file = writeTempCredentials(t)
  const calls = mockFetch(t, () => {
    throw new Error('dry-run must not fetch')
  })

  const out = captureIo()
  const code = await runCli(['dynamic', '--text', 'hello', '--dry', '--cookie-file', file], out.io)
  assert.equal(code, 0)
  const payload = JSON.parse(out.stdout)
  assert.equal(payload.message, 'dry-run')
  assert.deepEqual(payload.data.body.dyn_req.content.contents, [{ raw_text: 'hello', type: 1, biz_id: '' }])
  assert.equal(calls.length, 0)
})

test('runCli dynamic --rm --id --dry prints the dry-run payload', async (t) => {
  const file = writeTempCredentials(t)
  const calls = mockFetch(t, () => {
    throw new Error('dry-run must not fetch')
  })
  const out = captureIo()
  const code = await runCli(['dynamic', '--rm', '--id', '1282793468764094471', '--dry', '--cookie-file', file], out.io)
  assert.equal(code, 0)
  const payload = JSON.parse(out.stdout)
  assert.equal(payload.message, 'dry-run')
  assert.deepEqual(payload.data, { dry: true, action: 'rm', dynamicId: '1282793468764094471' })
  assert.equal(calls.length, 0)
})

test('runCli like accepts false/true for --unlike and defaults to like', async (t) => {
  const file = writeTempCredentials(t)
  const calls = mockFetch(t, () => {
    throw new Error('dry-run must not fetch')
  })

  for (const [extra, expected] of [
    [['--unlike=false'], 1],
    [['--unlike', 'false'], 1],
    [['--unlike', 'true'], 2],
    [['--unlike'], 2]
  ]) {
    const out = captureIo()
    const code = await runCli(['like', '--bvid', BVID, '--dry', ...extra, '--cookie-file', file], out.io)
    assert.equal(code, 0)
    const payload = JSON.parse(out.stdout)
    assert.equal(payload.data.form.like, expected)
  }
  assert.equal(calls.length, 0)
})

test('runCli fav accepts false for --del and defaults to add', async (t) => {
  const file = writeTempCredentials(t)
  const calls = mockFetch(t, () => {
    throw new Error('dry-run must not fetch')
  })

  for (const [extra, key, otherKey] of [
    [['--del=false'], 'add_media_ids', 'del_media_ids'],
    [['--del', 'false'], 'add_media_ids', 'del_media_ids'],
    [['--del'], 'del_media_ids', 'add_media_ids']
  ]) {
    const out = captureIo()
    const code = await runCli(['fav', '--aid', AID, '--media', MEDIA_ID, '--dry', ...extra, '--cookie-file', file], out.io)
    assert.equal(code, 0)
    const payload = JSON.parse(out.stdout)
    assert.equal(payload.data.form[key], MEDIA_ID)
    assert.equal(payload.data.form[otherKey], undefined)
  }
  assert.equal(calls.length, 0)
})

test('runCli follow accepts false/true for --unfollow and defaults to follow', async (t) => {
  const file = writeTempCredentials(t)
  const calls = mockFetch(t, () => {
    throw new Error('dry-run must not fetch')
  })

  for (const [extra, expected] of [
    [['--unfollow=false'], 1],
    [['--unfollow', 'false'], 1],
    [['--unfollow', 'true'], 2],
    [['--unfollow'], 2]
  ]) {
    const out = captureIo()
    const code = await runCli(['follow', '--fid', FID, '--dry', ...extra, '--cookie-file', file], out.io)
    assert.equal(code, 0)
    const payload = JSON.parse(out.stdout)
    assert.equal(payload.data.form.act, expected)
  }
  assert.equal(calls.length, 0)
})

test('runCli auth login renders QR to stderr, writes credentials, and prints JSON to stdout', async (t) => {
  const file = tempCredentialPath(t)
  const calls = mockFetch(t, (url) => {
    if (url.includes('/qrcode/generate')) {
      return jsonResponse({
        code: 0,
        data: { url: 'https://example.com/qr', qrcode_key: 'key_1' }
      })
    }
    if (url.includes('/qrcode/poll')) {
      return new Response(JSON.stringify({
        code: 0,
        data: { code: 0, message: '登录成功' }
      }), {
        status: 200,
        headers: [
          ['set-cookie', 'SESSDATA=sess_1; Path=/'],
          ['set-cookie', 'bili_jct=jct_1; Path=/'],
          ['set-cookie', 'DedeUserID=10001; Path=/'],
          ['set-cookie', 'buvid3=buvid_1; Path=/']
        ]
      })
    }
    throw new Error(`unexpected url: ${url}`)
  })

  const out = captureIo()
  const code = await runCli(['auth', 'login', '--cookie-file', file], out.io)
  assert.equal(code, 0)
  const payload = JSON.parse(out.stdout)
  assert.equal(payload.ok, true)
  assert.equal(typeof payload.requestId, 'string')
  assert.ok(payload.requestId.length > 0)
  assert.equal(payload.data.mid, '10001')
  assert.doesNotMatch(out.stdout, /[█▀▄]/)
  assert.match(out.stderr, /[█▀▄]/)
  assert.equal(calls.length, 2)

  const cred = JSON.parse(fs.readFileSync(file, 'utf8'))
  assert.deepEqual(cred, {
    sessdata: 'sess_1',
    bili_jct: 'jct_1',
    buvid3: 'buvid_1',
    dede_user_id: '10001'
  })
})

test('runCli auth --login=true maps an expired QR to QR_EXPIRED with requestId', async (t) => {
  const file = tempCredentialPath(t)
  mockFetch(t, (url) => {
    if (url.includes('/qrcode/generate')) {
      return jsonResponse({
        code: 0,
        data: { url: 'https://example.com/qr', qrcode_key: 'key_1' }
      })
    }
    if (url.includes('/qrcode/poll')) {
      return jsonResponse({ code: 0, data: { code: 86038, message: '二维码已失效' } })
    }
    throw new Error(`unexpected url: ${url}`)
  })

  const out = captureIo()
  await assert.rejects(
    () => runCli(['auth', '--login=true', '--cookie-file', file], out.io),
    (error) =>
      error.code === 'QR_EXPIRED' &&
      typeof error.requestId === 'string' &&
      error.requestId.length > 0
  )
  assert.equal(out.stdout, '')
  assert.match(out.stderr, /[█▀▄]/)
  assert.equal(fs.existsSync(file), false)
})

test('runCli auth login maps missing cookies to QR_NO_COOKIES with requestId', async (t) => {
  const file = tempCredentialPath(t)
  mockFetch(t, (url) => {
    if (url.includes('/qrcode/generate')) {
      return jsonResponse({
        code: 0,
        data: { url: 'https://example.com/qr', qrcode_key: 'key_1' }
      })
    }
    if (url.includes('/qrcode/poll')) {
      return jsonResponse({ code: 0, data: { code: 0, message: '登录成功' } })
    }
    throw new Error(`unexpected url: ${url}`)
  })

  const out = captureIo()
  await assert.rejects(
    () => runCli(['auth', 'login', '--cookie-file', file], out.io),
    (error) =>
      error.code === 'QR_NO_COOKIES' &&
      typeof error.requestId === 'string' &&
      error.requestId.length > 0
  )
  assert.equal(out.stdout, '')
  assert.equal(fs.existsSync(file), false)
})

test('runCli auth login maps poll timeout to QR_TIMEOUT with requestId', async (t) => {
  const file = tempCredentialPath(t)
  const realNow = Date.now
  let now = realNow()
  Date.now = () => now
  t.after(() => {
    Date.now = realNow
  })
  mockFetch(t, (url) => {
    if (url.includes('/qrcode/generate')) {
      return jsonResponse({
        code: 0,
        data: { url: 'https://example.com/qr', qrcode_key: 'key_1' }
      })
    }
    if (url.includes('/qrcode/poll')) {
      now += 200_000
      return jsonResponse({ code: 0, data: { code: 86101, message: '未扫码' } })
    }
    throw new Error(`unexpected url: ${url}`)
  })

  const out = captureIo()
  await assert.rejects(
    () => runCli(['auth', 'login', '--cookie-file', file], out.io),
    (error) =>
      error.code === 'QR_TIMEOUT' &&
      typeof error.requestId === 'string' &&
      error.requestId.length > 0
  )
  assert.equal(out.stdout, '')
  assert.equal(fs.existsSync(file), false)
})

test('runCli rejects missing required parameters before reading credentials or fetching', async (t) => {
  const missing = missingCredentialPath()
  const calls = mockFetch(t, () => {
    throw new Error('validation must not fetch')
  })
  const cases = [
    ['comments'],
    ['dynamic-comments'],
    ['thread', '--oid', '1'],
    ['thread', '--root', '1'],
    ['dm'],
    ['dm', '--messages'],
    ['dm', '--sessions', '--messages'],
    ['dm', '--messages', '--talker'],
    ['comment', '--oid', '1'],
    ['comment', '--message', 'x'],
    ['comment', '--oid', '1', '--message='],
    ['dynamic'],
    ['like'],
    ['fav', '--aid', '1'],
    ['fav', '--media', '1'],
    ['follow']
  ]
  for (const argv of cases) {
    const out = captureIo()
    const code = await runCli([...argv, '--cookie-file', missing], out.io)
    assert.equal(code, 2, `expected usage error for ${argv.join(' ')}`)
    assert.match(out.stderr, /用法错误/, `expected usage error text for ${argv.join(' ')}`)
    assert.match(out.stderr, /用法:/)
    assert.equal(out.stdout, '')
  }
  assert.equal(calls.length, 0)
})

test('runCli rejects non-numeric pagination before fetching', async (t) => {
  const file = writeTempCredentials(t)
  const calls = mockFetch(t, () => {
    throw new Error('validation must not fetch')
  })

  for (const ps of ['nope', '']) {
    const out = captureIo()
    await assert.rejects(
      () => runCli(['comments', BVID, `--ps=${ps}`, '--cookie-file', file], out.io),
      (error) => error.code === 'BAD_ARGUMENTS',
      `expected BAD_ARGUMENTS for ps=${JSON.stringify(ps)}`
    )
  }
  assert.equal(calls.length, 0)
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

test('runCli msgfeed at prints normalized mention events', async (t) => {
  const file = writeTempCredentials(t)
  const calls = mockFetch(t, (url) => {
    assert.match(url, /\/x\/msgfeed\/at/)
    return jsonResponse({
      code: 0,
      data: {
        items: [{
          id: 1,
          user: { mid: 504642829 },
          item: {
            business_id: 1,
            uri: 'https://www.bilibili.com/video/BV1rQyAzgESx',
            subject_id: 117772751213874,
            root_id: 0,
            target_id: 0,
            source_id: 327144075648,
            source_content: '@\u5c0f\u9cb8\u9c7c\u6708\u6c50 \u8fd9\u671f\u795e\u4e86\u55b5',
            native_uri: 'bilibili://video/117772751213874?page=0&comment_root_id=327144075648'
          },
          at_time: 1797351197
        }]
      }
    })
  })
  const out = captureIo()
  const code = await runCli(['msgfeed', 'at', '--ps', '5', '--cookie-file', file], out.io)
  assert.equal(code, 0)
  const payload = JSON.parse(out.stdout)
  assert.equal(payload.ok, true)
  assert.equal(payload.data.events.length, 1)
  assert.equal(payload.data.events[0].payload.direct, true)
  assert.equal(payload.data.events[0].target.bvid, 'BV1rQyAzgESx')
  const url = new URL(calls[0].url)
  assert.equal(url.searchParams.get('ps'), '5')
  assert.equal(url.searchParams.get('pn'), '1')
})

test('runCli msgfeed requires a kind', async (t) => {
  const out = captureIo()
  const code = await runCli(['msgfeed', '--cookie-file', writeTempCredentials(t)], out.io)
  assert.equal(code, 2)
})
