import test from 'node:test'
import assert from 'node:assert/strict'
import { initialLifeState, reduce } from '../src/engine/reducer.js'
import { initialUserProfile } from '../src/store/state.js'

function commentEvent(overrides = {}) {
  return {
    eventId: 'e1',
    type: 'comment.received',
    occurredAt: '2026-12-06T01:20:00+08:00',
    actor: { uid: '10001' },
    target: { kind: 'video', oid: '1', root: '0', parent: '0' },
    payload: { text: '晚安', likes: 1 },
    ...overrides
  }
}

test('comment.received updates the user profile once', () => {
  const state = { life: initialLifeState(), users: {} }
  const event = {
    eventId: 'e1',
    type: 'comment.received',
    occurredAt: '2026-12-06T01:20:00+08:00',
    actor: { uid: '10001' },
    target: { kind: 'video', oid: '1', root: '0', parent: '0' },
    payload: { text: '晚安', likes: 1 }
  }
  const first = reduce(state, event)
  const second = reduce(first.state, event)
  assert.equal(first.state.users['10001'].interactions, 1)
  assert.equal(second.state.users['10001'].interactions, 1)
  assert.equal(first.effects.length, 1)
})

test('duplicate eventId neither increments interactions nor emits effects twice', () => {
  const state = { life: initialLifeState(), users: {} }
  const event = commentEvent()
  const first = reduce(state, event)
  const second = reduce(first.state, event)
  assert.equal(first.state.users['10001'].interactions, 1)
  assert.equal(second.state.users['10001'].interactions, 1)
  assert.deepEqual(second.effects, [])
  assert.equal(second.state.life.processedEvents.filter((id) => id === 'e1').length, 1)
})

test('dm.received emits ClassifyAndReply and unrelated event types do not', () => {
  const state = { life: initialLifeState(), users: {} }
  const dm = reduce(state, commentEvent({
    eventId: 'e2',
    type: 'dm.received',
    target: { kind: 'dm', oid: '1' }
  }))
  assert.equal(dm.effects.length, 1)
  assert.equal(dm.effects[0].type, 'ClassifyAndReply')
  assert.equal(dm.effects[0].payload.eventId, 'e2')
  assert.equal(dm.effects[0].payload.uid, '10001')
  assert.equal(dm.effects[0].payload.text, '晚安')

  const other = reduce(state, commentEvent({ eventId: 'e3', type: 'profile.observed' }))
  assert.deepEqual(other.effects, [])
})

test('event without actor.uid creates no profile and still dedupes', () => {
  const state = { life: initialLifeState(), users: {} }
  const event = commentEvent({ eventId: 'e4', actor: undefined })
  const first = reduce(state, event)
  assert.deepEqual(first.state.users, {})
  const second = reduce(first.state, event)
  assert.deepEqual(second.state.users, {})
  assert.deepEqual(second.effects, [])
  assert.deepEqual(second.state.life.processedEvents, ['e4'])
})

test('reduce does not mutate the input state', () => {
  const state = {
    life: initialLifeState(),
    users: { '10001': { ...initialUserProfile('10001'), affinity: 70, topics: ['加班'] } }
  }
  const snapshot = structuredClone(state)
  reduce(state, commentEvent())
  assert.deepEqual(state, snapshot)
})

test('unknown users get default profile fields and existing users keep prior fields', () => {
  const state = { life: initialLifeState(), users: {} }
  const first = reduce(state, commentEvent({ eventId: 'e5' }))
  assert.deepEqual(first.state.users['10001'], {
    ...initialUserProfile('10001'),
    interactions: 1,
    lastSeen: '2026-12-06T01:20:00+08:00'
  })

  const seeded = {
    life: initialLifeState(),
    users: { '10001': { ...initialUserProfile('10001'), affinity: 88, trust: 0.9, tier: 'close' } }
  }
  const second = reduce(seeded, commentEvent({ eventId: 'e6' }))
  assert.equal(second.state.users['10001'].affinity, 88)
  assert.equal(second.state.users['10001'].trust, 0.9)
  assert.equal(second.state.users['10001'].tier, 'close')
  assert.equal(second.state.users['10001'].interactions, 1)
})

test('processed event ids are capped at the last 5000', () => {
  const life = initialLifeState()
  life.processedEvents = Array.from({ length: 5000 }, (_, index) => `old-${index}`)
  const next = reduce({ life, users: {} }, commentEvent({ eventId: 'fresh' }))
  assert.equal(next.state.life.processedEvents.length, 5000)
  assert.equal(next.state.life.processedEvents.at(-1), 'fresh')
  assert.equal(next.state.life.processedEvents.includes('old-0'), false)
})
