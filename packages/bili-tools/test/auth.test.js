import test from 'node:test'
import assert from 'node:assert/strict'
import { authStatus } from '../src/commands/auth.js'

test('authStatus returns account info from nav', async () => {
  const fetchImpl = async () => new Response(JSON.stringify({
    code: 0,
    message: 'OK',
    data: { isLogin: true, mid: 10001, uname: '小鱼干', wbi_img: { img_url: 'x/7cd084941338484aae1ad9425b84077c.png', sub_url: 'x/4932caff0ff746eab6f01bf08b70ac45.png' } }
  }), { status: 200 })
  const result = await authStatus({
    cookie: 'SESSDATA=test',
    fetchImpl
  })
  assert.equal(result.ok, true)
  assert.equal(result.data.mid, 10001)
  assert.equal(result.data.uname, '小鱼干')
})

test('authStatus rejects a non-login nav response', async () => {
  const fetchImpl = async () => new Response(JSON.stringify({
    code: -101,
    message: '账号未登录',
    data: { isLogin: false }
  }), { status: 200 })
  await assert.rejects(
    () => authStatus({ cookie: 'SESSDATA=test', fetchImpl }),
    (error) => error.code === 'NOT_LOGGED_IN'
  )
})
