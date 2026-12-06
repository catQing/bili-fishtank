import test from 'node:test'
import assert from 'node:assert/strict'
import { PATH, encodeFrame, decodeFrame, bytesField } from '../src/dsh/dm-push-protocol.js'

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
