import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createQr, pollQr, authStatus, writeCredentials, readCredentials } from '../src/dsh/qr-login.js'

function tempFile() {
  return path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'fishtank-qr-')), 'credentials.json')
}

test('createQr returns a scannable data URL', async () => {
  const fetchImpl = async () => new Response(JSON.stringify({
    code: 0,
    data: { url: 'https://passport.bilibili.com/h5-app/passport/login/scan', qrcode_key: 'k1' }
  }), { status: 200 })
  const result = await createQr({ fetchImpl })
  assert.equal(result.qrcodeKey, 'k1')
  assert.match(result.dataUrl, /^data:image\/png;base64,/)
  assert.ok(result.expiresAt > Date.now())
})

test('pollQr writes credentials on success', async () => {
  const file = tempFile()
  const fetchImpl = async () => {
    const response = new Response(JSON.stringify({ data: { code: 0 } }), { status: 200 })
    response.headers.getSetCookie = () => [
      'SESSDATA=sess; Path=/',
      'bili_jct=jct; Path=/',
      'buvid3=bv; Path=/',
      'DedeUserID=12345; Path=/'
    ]
    return response
  }
  const result = await pollQr('k1', { fetchImpl, file })
  assert.equal(result.status, 'success')
  assert.equal(result.mid, '12345')
  const cred = readCredentials(file)
  assert.equal(cred.sessdata, 'sess')
  assert.equal(cred.bili_jct, 'jct')
})

test('pollQr distinguishes expired and waiting', async () => {
  const expired = await pollQr('k', {
    file: tempFile(),
    fetchImpl: async () => new Response(JSON.stringify({ data: { code: 86038 } }), { status: 200 })
  })
  assert.equal(expired.status, 'expired')
  const waiting = await pollQr('k', {
    file: tempFile(),
    fetchImpl: async () => new Response(JSON.stringify({ data: { code: 86101 } }), { status: 200 })
  })
  assert.equal(waiting.status, 'waiting')
})

test('authStatus reads the saved cookie and reports the account', async () => {
  const file = tempFile()
  writeCredentials({ SESSDATA: 's', bili_jct: 'j', buvid3: 'b', DedeUserID: '9' }, file)
  const result = await authStatus({
    file,
    fetchImpl: async () => new Response(JSON.stringify({
      code: 0,
      data: { isLogin: true, mid: 9, uname: '月汐', level_info: { current_level: 2 } }
    }), { status: 200 })
  })
  assert.equal(result.loggedIn, true)
  assert.equal(result.mid, 9)
  assert.equal(result.uname, '月汐')
  assert.equal((await authStatus({ file: tempFile(), fetchImpl: async () => new Response('{}', { status: 200 }) })).loggedIn, false)
})
