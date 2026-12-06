import test from 'node:test'
import assert from 'node:assert/strict'
import { startQrLogin, pollQrLogin } from '../src/commands/qr-login.js'

test('startQrLogin returns url and qrcode_key', async () => {
  const fetchImpl = async () => new Response(JSON.stringify({
    code: 0,
    data: { url: 'https://example.com/qr', qrcode_key: 'key_1' }
  }), { status: 200 })
  const result = await startQrLogin({ fetchImpl })
  assert.equal(result.qrcodeKey, 'key_1')
  assert.equal(result.url, 'https://example.com/qr')
})

test('pollQrLogin returns cookies on success', async () => {
  const fetchImpl = async () => new Response(JSON.stringify({
    code: 0,
    data: { code: 0, message: '登录成功' }
  }), {
    status: 200,
    headers: [
      ['set-cookie', 'SESSDATA=sess_1; Path=/'],
      ['set-cookie', 'bili_jct=jct_1; Path=/'],
      ['set-cookie', 'DedeUserID=10001; Path=/']
    ]
  })
  const result = await pollQrLogin({ qrcodeKey: 'key_1', fetchImpl })
  assert.equal(result.done, true)
  assert.equal(result.cookies.SESSDATA, 'sess_1')
  assert.equal(result.cookies.bili_jct, 'jct_1')
})

test('pollQrLogin reports an expired QR code', async () => {
  const fetchImpl = async () => new Response(JSON.stringify({
    code: 0,
    data: { code: 86038, message: '二维码已失效' }
  }), { status: 200 })
  const result = await pollQrLogin({ qrcodeKey: 'key_1', fetchImpl, intervalMs: 1 })
  assert.equal(result.done, false)
  assert.equal(result.expired, true)
})

test('pollQrLogin retries after a transient network error', async () => {
  let calls = 0
  const fetchImpl = async () => {
    calls += 1
    if (calls === 1) throw new Error('temporary network error')
    return new Response(JSON.stringify({
      code: 0,
      data: { code: 0, message: '登录成功' }
    }), {
      status: 200,
      headers: [['set-cookie', 'SESSDATA=sess_1; Path=/']]
    })
  }
  const result = await pollQrLogin({ qrcodeKey: 'key_1', fetchImpl, intervalMs: 1 })
  assert.equal(result.done, true)
  assert.equal(result.cookies.SESSDATA, 'sess_1')
})
