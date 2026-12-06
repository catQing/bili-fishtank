import test from 'node:test'
import assert from 'node:assert/strict'
import { sendDm } from '../src/commands/dm-send.js'

const cookie = 'SESSDATA=s; bili_jct=jct; DedeUserID=123'

test('sendDm dry-run builds the documented form without sending', async () => {
  const result = await sendDm({ toUid: '456', message: '晚安', dry: true, cookie })
  assert.equal(result.ok, true)
  assert.equal(result.data.body['msg[sender_uid]'], '123')
  assert.equal(result.data.body['msg[receiver_id]'], '456')
  assert.equal(result.data.body['msg[content]'], '{"content":"晚安"}')
  assert.equal(result.data.body.csrf, '***')
})

test('sendDm posts the form and returns msg_key', async () => {
  let seen
  const fetchImpl = async (url, init) => {
    seen = { url: String(url), init }
    return new Response(JSON.stringify({ code: 0, data: { msg_key: 7 } }), { status: 200 })
  }
  const result = await sendDm({ toUid: '456', message: '晚安', go: true, cookie, fetchImpl })
  assert.equal(seen.url, 'https://api.vc.bilibili.com/web_im/v1/web_im/send_msg')
  assert.match(String(seen.init.body), /msg%5Bsender_uid%5D=123/)
  assert.equal(result.data.msgKey, '7')
})

test('sendDm rejects invalid input and API errors', async () => {
  await assert.rejects(() => sendDm({ toUid: '0', message: 'x', dry: true, cookie }), (error) => error.code === 'BAD_ARGUMENTS')
  await assert.rejects(() => sendDm({ toUid: '456', message: 'x'.repeat(301), dry: true, cookie }), (error) => error.code === 'BAD_ARGUMENTS')
  const fetchImpl = async () => new Response(JSON.stringify({ code: 21047, message: 'not mutual' }), { status: 200 })
  await assert.rejects(() => sendDm({ toUid: '456', message: 'x', go: true, cookie, fetchImpl }), (error) => error.code === 'DM_FAILED')
})
