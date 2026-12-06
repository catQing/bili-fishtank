import test from 'node:test'
import assert from 'node:assert/strict'
import { reduce, initialLifeState } from '../src/engine/reducer.js'
import { applyAffinity } from '../src/engine/affinity.js'
import { classifyByRules } from '../src/engine/classifier.js'
import { composeReplyPrompt } from '../src/engine/prompt.js'

test('friendly event raises affinity and produces a relationship-aware prompt', () => {
  const event = {
    eventId: 'e1',
    type: 'comment.received',
    occurredAt: '2026-12-06T01:20:00+08:00',
    actor: { uid: '10001' },
    target: { kind: 'video', oid: '1', root: '0', parent: '0' },
    payload: { text: '你真的很可爱' }
  }
  const { state } = reduce({ life: initialLifeState(), users: {} }, event)
  const classification = classifyByRules(event.payload.text, { uid: '10001', ownerUid: '9' })
  const profile = applyAffinity(state.users['10001'], classification)
  assert.ok(profile.affinity > 55)
  const prompt = composeReplyPrompt({
    identity: '你是小鲸鱼月汐',
    state: '心情正常',
    relationship: `UID 10001 好感 ${profile.affinity}`,
    memories: ['他最近加班'],
    memes: [],
    message: event.payload.text
  })
  assert.match(prompt, /好感 5[6-9]/)
})
