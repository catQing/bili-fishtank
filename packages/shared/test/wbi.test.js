import test from 'node:test'
import assert from 'node:assert/strict'
import { signWbi } from '../src/index.js'

test('signs the documented WBI example', () => {
  const images = {
    img_url: 'https://i0.hdslb.com/bfs/wbi/7cd084941338484aae1ad9425b84077c.png',
    sub_url: 'https://i0.hdslb.com/bfs/wbi/4932caff0ff746eab6f01bf08b70ac45.png'
  }
  const signed = signWbi({ foo: '114', bar: '514', zab: 1919810 }, images, 1702204169 * 1000)
  assert.equal(signed.wts, 1702204169)
  assert.equal(signed.w_rid, '8f6f2b5b3d485fe1886cec6a0be8c5d4')
})

test('encodes spaces as %20 and uppercase hex', () => {
  const images = {
    img_url: 'https://i0.hdslb.com/bfs/wbi/7cd084941338484aae1ad9425b84077c.png',
    sub_url: 'https://i0.hdslb.com/bfs/wbi/4932caff0ff746eab6f01bf08b70ac45.png'
  }
  const signed = signWbi({ foo: 'one one four', bar: '五一四', baz: 1919810 }, images, 1702204169 * 1000)
  assert.match(signed.query, /foo=one%20one%20four/)
  assert.match(signed.query, /bar=%E4%BA%94%E4%B8%80%E5%9B%9B/)
})

const WBI_IMAGES = {
  img_url: 'https://i0.hdslb.com/bfs/wbi/7cd084941338484aae1ad9425b84077c.png',
  sub_url: 'https://i0.hdslb.com/bfs/wbi/4932caff0ff746eab6f01bf08b70ac45.png'
}

test('strips !\'()* before signing', () => {
  const filtered = signWbi({ foo: "a!'()*b" }, WBI_IMAGES, 1702204169 * 1000)
  const plain = signWbi({ foo: 'ab' }, WBI_IMAGES, 1702204169 * 1000)
  assert.equal(filtered.w_rid, plain.w_rid)
  assert.equal(filtered.query, plain.query)
})

test('locks the exact query and w_rid for spaces and Chinese', () => {
  const signed = signWbi({ foo: 'one one four', bar: '五一四', baz: 1919810 }, WBI_IMAGES, 1702204169 * 1000)
  assert.equal(
    signed.query,
    'bar=%E4%BA%94%E4%B8%80%E5%9B%9B&baz=1919810&foo=one%20one%20four&wts=1702204169&w_rid=04e50b58980e3e3cee8cbc0cc4c1c530'
  )
  assert.equal(signed.w_rid, '04e50b58980e3e3cee8cbc0cc4c1c530')
})
