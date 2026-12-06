import test from 'node:test'
import assert from 'node:assert/strict'
import { adminCommand } from '../src/cli/admin.js'

test('status returns current state summary', async () => {
  const result = await adminCommand(['status'], {
    readState: async () => ({ mood: { valence: 0.1 }, dailyPublicActions: 0 }),
    readUsers: async () => ({ 10001: {}, 10002: {} })
  })
  assert.equal(result.ok, true)
  assert.equal(result.data.dailyPublicActions, 0)
  assert.equal(result.data.users, 2)
})

test('pause and resume toggle the persisted flag', async () => {
  const writes = []
  const services = {
    readState: async () => ({}),
    readUsers: async () => ({}),
    writePaused: async (value) => writes.push(value)
  }
  assert.equal((await adminCommand(['pause'], services)).data.paused, true)
  assert.equal((await adminCommand(['resume'], services)).data.paused, false)
  assert.deepEqual(writes, [true, false])
})

test('unknown commands return an error envelope', async () => {
  const result = await adminCommand(['nope'], {})
  assert.equal(result.ok, false)
  assert.equal(result.code, 'UNKNOWN_COMMAND')
})
