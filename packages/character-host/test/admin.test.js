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

test('status and listing commands expose memory and meme counts', async () => {
  const services = {
    readState: async () => ({ paused: false }),
    readUsers: async () => ({}),
    readMemories: async () => [{ status: 'active' }, { status: 'archived' }],
    readMemes: async () => [{ term: 'yyds', status: 'approved' }]
  }
  const status = await adminCommand(['status'], services)
  assert.equal(status.data.memories, 1)
  assert.equal(status.data.memes, 1)
  const memories = await adminCommand(['memories'], services)
  assert.equal(memories.data.memories.length, 2)
  const memes = await adminCommand(['memes'], services)
  assert.equal(memes.data.memes[0].term, 'yyds')
})

test('approve and reject review memes by term', async () => {
  const reviewed = []
  const services = {
    reviewMeme: async (term, status) => {
      reviewed.push([term, status])
      return { term, status }
    }
  }
  assert.equal((await adminCommand(['approve', 'yyds'], services)).ok, true)
  assert.equal((await adminCommand(['reject', 'yyds'], services)).ok, true)
  assert.deepEqual(reviewed, [['yyds', 'approved'], ['yyds', 'rejected']])
  assert.equal((await adminCommand(['approve'], services)).code, 'MISSING_TERM')
  assert.equal((await adminCommand(['approve', 'nope'], { reviewMeme: async () => null })).code, 'MEME_NOT_FOUND')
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
