import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { PATH, encodeFrame, decodeFrame, bytesField } from '../src/dsh/dm-push-protocol.js'

test('DM push does not shadow the global URL constructor', () => {
  const file = new URL('../src/dsh/dm-push.js', import.meta.url)
  const text = fs.readFileSync(file, 'utf8')
  assert.doesNotMatch(text, /^const URL\s*=/m)
  assert.match(text, /^const WS_URL\s*=/m)
  assert.match(text, /new globalThis\.URL|new URL\(proxy\)/)
})

test('DM push frame round-trips auth targets and bodies', () => {
  const frame = encodeFrame('7', PATH.auth, 'AuthReq', bytesField(1, 'device-id'))
  const decoded = decodeFrame(frame)
  assert.equal(decoded.target, PATH.auth)
  assert.equal(decoded.sequence, '7')
  assert.equal(decoded.type, 'type.googleapis.com/bilibili.broadcast.v1.AuthReq')
  assert.equal(decoded.status, 0)
  assert.ok(Buffer.isBuffer(decoded.body))
})

test('DM push frame rejects malformed protobuf', () => {
  assert.throws(() => decodeFrame(Buffer.from([0x0a, 0xff])), /truncated|protobuf/i)
})
