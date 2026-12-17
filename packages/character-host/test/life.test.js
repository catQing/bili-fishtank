import test from 'node:test'
import assert from 'node:assert/strict'
import { normalizeDrives, advanceDrives, applyDriveAction, narrateDrives, driveWants } from '../src/life/drives.js'
import { computeDailyQuotas } from '../src/life/quotas.js'

test('normalizeDrives fills defaults and clamps to [0,1]', () => {
  const d = normalizeDrives({ energy: 2, social: -1, boredom: 'x' })
  assert.equal(d.energy, 1)
  assert.equal(d.social, 0)
  assert.equal(d.boredom, 0.3)
  assert.equal(d.curiosity, 0.5)
  assert.deepEqual(normalizeDrives(null), { energy: 0.6, social: 0.5, boredom: 0.3, curiosity: 0.5 })
})

test('advanceDrives moves energy/social/boredom/curiosity over elapsed time', () => {
  const base = { energy: 0.5, social: 0.5, boredom: 0.5, curiosity: 0.5 }
  const hour = advanceDrives(base, { elapsedMs: 3600000 })
  assert.ok(Math.abs(hour.energy - 0.56) < 1e-9)
  assert.ok(Math.abs(hour.social - 0.53) < 1e-9)
  assert.ok(Math.abs(hour.boredom - 0.59) < 1e-9)
  assert.ok(Math.abs(hour.curiosity - 0.52) < 1e-9)
  assert.deepEqual(advanceDrives(base, { elapsedMs: 0 }), base)
})

test('applyDriveAction: watch lowers boredom, idle raises it', () => {
  const base = { energy: 0.5, social: 0.5, boredom: 0.5, curiosity: 0.5 }
  const watched = applyDriveAction(base, 'watch')
  assert.ok(watched.boredom < base.boredom - 0.2)
  assert.ok(watched.energy < base.energy)
  const idled = applyDriveAction(base, 'idle')
  assert.ok(idled.boredom > base.boredom)
  assert.deepEqual(applyDriveAction(base, 'unknown'), base)
})

test('narrateDrives and driveWants reflect thresholds', () => {
  const high = { energy: 0.2, social: 0.8, boredom: 0.8, curiosity: 0.9 }
  assert.match(narrateDrives(high), /有点无聊/)
  assert.match(narrateDrives(high), /想跟人说话/)
  assert.match(narrateDrives(high), /有点累/)
  assert.deepEqual(driveWants(high), ['bored', 'social', 'curious', 'tired'])
  assert.equal(narrateDrives({ energy: 0.5, social: 0.5, boredom: 0.2, curiosity: 0.5 }), '不无聊')
})

test('computeDailyQuotas resets counters across day boundaries', () => {
  const dayOf = (ms) => new Date(ms).toISOString().slice(0, 10)
  const today = '2026-12-16'
  const life = {
    engagementDay: today,
    autonomousRepliesToday: 12,
    shareDay: '2026-12-15',
    shareCount: 3,
    postsDay: today,
    postsToday: 1,
    watchedLog: [
      { watchedAt: Date.parse('2026-12-16T02:00:00Z') },
      { watchedAt: Date.parse('2026-12-15T02:00:00Z') }
    ],
    recentActions: [
      { type: 'diary', at: Date.parse('2026-12-16T03:00:00Z') },
      { type: 'diary', at: Date.parse('2026-12-15T03:00:00Z') },
      { type: 'watch', at: Date.parse('2026-12-16T03:00:00Z') }
    ]
  }
  const config = { autonomousRepliesPerDay: 200, shareDailyMax: 6, dailyMax: 1, browseMs: 3600000, diaryMs: 21600000 }
  const quotas = computeDailyQuotas({ life, config, today, dayOf })
  assert.equal(quotas.comments.used, 12)
  assert.equal(quotas.comments.max, 200)
  assert.equal(quotas.shares.used, 0)
  assert.equal(quotas.shares.max, 6)
  assert.equal(quotas.mentionShares.used, 0)
  assert.equal(quotas.mentionShares.max, 6)
  assert.equal(quotas.dmProactive.used, 0)
  assert.equal(quotas.dmProactive.max, 2)
  assert.equal(quotas.dynamics.used, 1)
  assert.equal(quotas.dynamics.max, 1)
  assert.equal(quotas.watches.used, 1)
  assert.equal(quotas.watches.max, 24)
  assert.equal(quotas.diaries.used, 1)
  assert.equal(quotas.diaries.max, 4)
})
