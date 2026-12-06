import test from 'node:test'
import assert from 'node:assert/strict'
import { driftMood, applyMoodImpact } from '../src/engine/mood.js'
import { planWake, isQuietHours } from '../src/engine/night-plan.js'

const MOOD = {
  valence: 0,
  energy: 0.6,
  social: 0.5,
  attachment: 0.5,
  irritation: 0.1,
  boredom: 0.3,
  hunger: 0.4
}

const at = (iso) => new Date(iso).getTime()

test('mood drift stays within bounds', () => {
  for (let i = 0; i < 100; i += 1) {
    const next = driftMood(MOOD, { now: Date.now() + i * 600000, random: () => 0.5 })
    assert.ok(next.valence >= -1 && next.valence <= 1)
    for (const key of ['energy', 'social', 'attachment', 'irritation', 'boredom', 'hunger']) {
      assert.ok(next[key] >= 0 && next[key] <= 1, key)
    }
  }
})

test('mood drift pulls toward baseline and does not mutate its input', () => {
  const mood = { ...MOOD, valence: -0.8, energy: 0.1 }
  const baseline = { ...MOOD, valence: 0.2, energy: 0.9 }
  const snapshot = structuredClone(mood)
  const next = driftMood(mood, { baseline, random: () => 0.5 })
  assert.ok(next.valence > mood.valence)
  assert.ok(next.energy > mood.energy)
  assert.deepEqual(mood, snapshot)
})

test('event sentiment moves mood without mutating the old mood', () => {
  const mood = { ...MOOD, valence: 0, irritation: 0.1, social: 0.5 }
  const friendly = applyMoodImpact(mood, { sentiment: 'friendly' })
  const hostile = applyMoodImpact(mood, { sentiment: 'hostile' })
  assert.ok(friendly.valence > mood.valence)
  assert.ok(friendly.social > mood.social)
  assert.ok(hostile.valence < mood.valence)
  assert.ok(hostile.irritation > mood.irritation)
  assert.equal(mood.valence, 0)
  for (const value of Object.values(hostile)) assert.ok(value >= -1 && value <= 1)
})

test('quiet hours cover 04:00-12:00 Shanghai time', () => {
  assert.equal(isQuietHours(at('2026-12-06T03:59:00+08:00')), false)
  assert.equal(isQuietHours(at('2026-12-06T06:00:00+08:00')), true)
  assert.equal(isQuietHours(at('2026-12-06T11:59:00+08:00')), true)
  assert.equal(isQuietHours(at('2026-12-06T12:00:00+08:00')), false)
})

test('night plan is done outside 20:00-04:00 Shanghai time', () => {
  assert.equal(planWake({ now: at('2026-12-06T19:59:00+08:00'), random: () => 0.9 }).action, 'done')
  assert.equal(planWake({ now: at('2026-12-06T04:00:00+08:00'), random: () => 0.9 }).action, 'done')
  assert.equal(planWake({ now: at('2026-12-06T12:00:00+08:00'), random: () => 0.9 }).action, 'done')
})

test('night plan can wake at both edges of the window', () => {
  assert.equal(planWake({ now: at('2026-12-06T20:00:00+08:00'), random: () => 0.9 }).action, 'wake')
  assert.equal(planWake({ now: at('2026-12-07T03:59:00+08:00'), random: () => 0.9 }).action, 'wake')
})

test('night plan skips by probability', () => {
  const plan = planWake({ now: at('2026-12-06T21:00:00+08:00'), random: () => 0.1 })
  assert.deepEqual(plan, { action: 'skip', reason: 'probability-skip' })
})

test('wake time stays inside the current segment', () => {
  const cases = [
    ['2026-12-06T20:00:00+08:00', '20:00-22:00', '2026-12-06T22:00:00+08:00'],
    ['2026-12-06T21:00:00+08:00', '20:00-22:00', '2026-12-06T22:00:00+08:00'],
    ['2026-12-06T23:59:00+08:00', '22:00-00:00', '2026-12-07T00:00:00+08:00'],
    ['2026-12-07T00:00:00+08:00', '00:00-02:00', '2026-12-07T02:00:00+08:00'],
    ['2026-12-07T03:00:00+08:00', '02:00-04:00', '2026-12-07T04:00:00+08:00']
  ]

  for (const [start, window, end] of cases) {
    const plan = planWake({ now: at(start), random: () => 0.9, mood: { energy: 0.8 } })
    assert.equal(plan.action, 'wake', start)
    assert.equal(plan.window, window, start)
    assert.ok(plan.atMs >= at(start), start)
    assert.ok(plan.atMs < at(end), start)
    assert.ok(plan.weight >= 0.05)
  }
})

test('planWake uses Shanghai time regardless of host timezone', () => {
  const plan = planWake({ now: at('2026-12-06T13:00:00Z'), random: () => 0.9 })
  assert.equal(plan.action, 'wake')
  assert.equal(plan.window, '20:00-22:00')
})
