import test from 'node:test'
import assert from 'node:assert/strict'
import { DEFAULT_CONFIG, sanitizeConfigPatch, publicConfig } from '../src/config.js'

test('sanitizeConfigPatch normalizes valid fields', () => {
  const result = sanitizeConfigPatch({
    ownerUid: '504642829',
    selfUid: '',
    watchBvids: 'BV1Mr1ezGEva, BV1Mr1ezGEva',
    interests: '鲸鱼, 海洋',
    proactive: false,
    maxReplyPrompts: 4,
    siliconflowApiKey: 'sk-test'
  })
  assert.equal(result.ok, true)
  assert.equal(result.config.ownerUid, '504642829')
  assert.deepEqual(result.config.watchBvids, ['BV1Mr1ezGEva'])
  assert.deepEqual(result.config.interests, ['鲸鱼', '海洋'])
  assert.equal(result.config.proactive, false)
  assert.equal(result.config.maxReplyPrompts, 4)
  assert.equal(result.config.siliconflowApiKey, 'sk-test')
})

test('sanitizeConfigPatch rejects invalid fields instead of writing them', () => {
  const result = sanitizeConfigPatch({
    ownerUid: 'abc',
    watchBvids: ['not-a-bvid'],
    maxReplyPrompts: 99
  })
  assert.equal(result.ok, false)
  assert.equal(result.errors.length, 3)
  assert.equal(result.config.ownerUid, DEFAULT_CONFIG.ownerUid)
})

test('publicConfig never returns the API key', () => {
  const value = publicConfig({ ...DEFAULT_CONFIG, siliconflowApiKey: 'secret' })
  assert.equal(value.siliconflowApiKey, undefined)
  assert.equal(value.hasApiKey, true)
})
