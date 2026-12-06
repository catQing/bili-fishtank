import test from 'node:test'
import assert from 'node:assert/strict'
import { authStatus } from '../src/commands/auth.js'

const REQUEST_ID = /^req_[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/

const jsonResponse = (payload) =>
  new Response(JSON.stringify(payload), { status: 200 })

test('authStatus returns account info from nav', async () => {
  let seen
  const fetchImpl = async (url, init) => {
    seen = { url: String(url), init }
    return jsonResponse({
      code: 0,
      message: 'OK',
      data: {
        isLogin: true,
        mid: 10001,
        uname: '小鱼干',
        level_info: { current_level: 6 },
        wbi_img: { img_url: 'x/7cd084941338484aae1ad9425b84077c.png', sub_url: 'x/4932caff0ff746eab6f01bf08b70ac45.png' }
      }
    })
  }
  const result = await authStatus({
    cookie: 'SESSDATA=test',
    fetchImpl
  })
  assert.equal(result.ok, true)
  assert.equal(result.data.mid, 10001)
  assert.equal(result.data.uname, '小鱼干')
  assert.equal(result.data.level, 6)
  assert.equal(result.data.wbiKeys.imgKey, '7cd084941338484aae1ad9425b84077c')
  assert.equal(result.data.wbiKeys.subKey, '4932caff0ff746eab6f01bf08b70ac45')
  assert.match(result.data.wbiKeys.mixinKey, /^[0-9a-f]{32}$/)
  assert.match(result.requestId, REQUEST_ID)
  assert.match(seen.init.headers.cookie, /SESSDATA=test/)
})

test('authStatus rejects a non-login nav response', async () => {
  const fetchImpl = async () => jsonResponse({
    code: -101,
    message: '账号未登录',
    data: { isLogin: false }
  })
  await assert.rejects(
    () => authStatus({ cookie: 'SESSDATA=test', fetchImpl }),
    (error) => error.code === 'NOT_LOGGED_IN' && REQUEST_ID.test(error.requestId)
  )
})

test('authStatus rejects nav code !== 0 even when isLogin is true', async () => {
  const fetchImpl = async () => jsonResponse({
    code: -101,
    message: '账号未登录',
    data: { isLogin: true }
  })
  await assert.rejects(
    () => authStatus({ cookie: 'SESSDATA=test', fetchImpl }),
    (error) => error.code === 'NOT_LOGGED_IN' && REQUEST_ID.test(error.requestId)
  )
})

test('authStatus returns null wbiKeys when wbi_img is missing', async () => {
  const fetchImpl = async () => jsonResponse({
    code: 0,
    message: 'OK',
    data: { isLogin: true, mid: 10001, uname: '小鱼干' }
  })
  const result = await authStatus({ cookie: 'SESSDATA=test', fetchImpl })
  assert.equal(result.ok, true)
  assert.equal(result.data.level, null)
  assert.equal(result.data.wbiKeys, null)
})

test('authStatus degrades invalid wbi_img to null wbiKeys', async () => {
  const fetchImpl = async () => jsonResponse({
    code: 0,
    message: 'OK',
    data: {
      isLogin: true,
      mid: 10001,
      uname: '小鱼干',
      wbi_img: { img_url: 'x/not-a-hex-key.png', sub_url: 'x/4932caff0ff746eab6f01bf08b70ac45.png' }
    }
  })
  const result = await authStatus({ cookie: 'SESSDATA=test', fetchImpl })
  assert.equal(result.ok, true)
  assert.equal(result.data.wbiKeys, null)
})
