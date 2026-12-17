import test from 'node:test'
import assert from 'node:assert/strict'
import { DEFAULT_CONFIG, sanitizeConfigPatch, publicConfig } from '../src/config.js'

test('sanitizeConfigPatch normalizes valid fields', () => {
  const result = sanitizeConfigPatch({
    ownerUid: '10001',
    selfUid: '',
    watchBvids: 'BV1Mr1ezGEva, BV1Mr1ezGEva',
    proactive: false,
    maxReplyPrompts: 4,
    siliconflowApiKey: 'sk-test'
  })
  assert.equal(result.ok, true)
  assert.equal(result.config.ownerUid, '10001')
  assert.deepEqual(result.config.watchBvids, ['BV1Mr1ezGEva'])
  assert.equal(result.config.proactive, false)
  assert.equal(result.config.maxReplyPrompts, 4)
  assert.equal(result.config.siliconflowApiKey, 'sk-test')
})

test('sanitizeConfigPatch rejects invalid fields instead of writing them', () => {
  const result = sanitizeConfigPatch({
    ownerUid: 'abc',
    watchBvids: ['not-a-bvid'],
    maxReplyPrompts: 999
  })
  assert.equal(result.ok, false)
  assert.equal(result.errors.length, 3)
  assert.equal(result.config.ownerUid, DEFAULT_CONFIG.ownerUid)
})

test('session routing defaults to the clean split path', () => {
  assert.equal(DEFAULT_CONFIG.sessionMode, 'split')
  assert.equal(DEFAULT_CONFIG.legacySessionId, 'xiaojingyu-yuexi-v3')
  assert.equal(DEFAULT_CONFIG.userSessionPrefix, 'yuexi')
  assert.equal(DEFAULT_CONFIG.agentPreset, 'yuexi')
  assert.equal(DEFAULT_CONFIG.dmReplyDailyMaxPerUser, 10)
  assert.equal(DEFAULT_CONFIG.maxDmAgeMs, 600000)
  assert.equal(DEFAULT_CONFIG.maxCommentAgeMs, 21600000)
  assert.equal(DEFAULT_CONFIG.ownerChatSessionId, 'yuexi-owner')
  assert.equal(DEFAULT_CONFIG.watchSessionId, 'yuexi-watch')
  assert.match(DEFAULT_CONFIG.sessionCwd, /YueXi$/)
  assert.match(DEFAULT_CONFIG.commentSessionCwd, /YueXi\-comments$/)
  assert.equal(DEFAULT_CONFIG.maxReplyPrompts, 200)
  assert.equal(DEFAULT_CONFIG.maxReplyEvents, 200)
  assert.equal(DEFAULT_CONFIG.autonomousRepliesPerDay, 200)
  assert.equal(DEFAULT_CONFIG.modelProvider, 'google')
  assert.equal(DEFAULT_CONFIG.model, 'gemini-3.5-flash-lite')
})

test('sanitizeConfigPatch accepts a legacy rollback switch and model override', () => {
  const result = sanitizeConfigPatch({
    sessionMode: 'legacy',
    agentPreset: 'standard',
    modelProvider: 'google',
    model: 'gemini-4-argon'
  })
  assert.equal(result.ok, true)
  assert.equal(result.config.sessionMode, 'legacy')
  assert.equal(result.config.agentPreset, 'standard')
  assert.equal(result.config.model, 'gemini-4-argon')
})

test('sanitizeConfigPatch rejects an unknown session mode', () => {
  const result = sanitizeConfigPatch({ sessionMode: 'both' })
  assert.equal(result.ok, false)
  assert.match(result.errors.join('\n'), /sessionMode/)
})

test('publicConfig never returns the API key', () => {
  const value = publicConfig({ ...DEFAULT_CONFIG, siliconflowApiKey: 'secret' })
  assert.equal(value.siliconflowApiKey, undefined)
  assert.equal(value.hasApiKey, true)
})

test('maxMentionAgeMs is configurable and defaults to 24h', () => {
  assert.equal(DEFAULT_CONFIG.maxMentionAgeMs, 86400000)
  const ok = sanitizeConfigPatch({ maxMentionAgeMs: 3600000 })
  assert.equal(ok.ok, true)
  assert.equal(ok.config.maxMentionAgeMs, 3600000)
  const bad = sanitizeConfigPatch({ maxMentionAgeMs: 1 })
  assert.equal(bad.ok, false)
})
