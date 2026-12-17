import test from 'node:test'
import assert from 'node:assert/strict'
import { classifyByRules } from '../src/engine/classifier.js'
import { applyAffinity } from '../src/engine/affinity.js'
import { initialUserProfile } from '../src/store/state.js'

const DAY = 24 * 60 * 60 * 1000
const NOW = Date.parse('2026-12-06T00:00:00.000Z')

test('classifier keeps owner intent but judges sentiment by content', () => {
  assert.deepEqual(
    classifyByRules('滚', { uid: '10001', ownerUid: '10001' }),
    { sentiment: 'neutral', intent: 'owner', boundary: 'none', severity: 0.2, shouldReply: 'yes' }
  )
  assert.deepEqual(
    classifyByRules('笨死了', { uid: '10001', ownerUid: '10001' }),
    { sentiment: 'critical', intent: 'owner', boundary: 'none', severity: 0.4, shouldReply: 'yes' }
  )
  // 玩笑式调侃不算恶意：中性，不扣心情
  assert.deepEqual(
    classifyByRules('这鲸鱼娘好呆', { uid: '10002', ownerUid: '10001' }),
    { sentiment: 'neutral', intent: 'tease', boundary: 'none', severity: 0.2, shouldReply: 'yes' }
  )
  assert.deepEqual(
    classifyByRules('哈哈哈你怎么这么呆', { uid: '10002', ownerUid: '10001' }),
    { sentiment: 'neutral', intent: 'tease', boundary: 'none', severity: 0.2, shouldReply: 'yes' }
  )
  assert.deepEqual(
    classifyByRules('真菜', { uid: '10002', ownerUid: '10001' }),
    { sentiment: 'critical', intent: 'tease', boundary: 'none', severity: 0.4, shouldReply: 'yes' }
  )
  assert.deepEqual(
    classifyByRules('你好', { uid: '10002', ownerUid: '10001' }),
    { sentiment: 'neutral', intent: 'greeting', boundary: 'none', severity: 0.3, shouldReply: 'maybe' }
  )
})

test('classifier applies keyword rules in priority order', () => {
  const cases = [
    ['废物', { sentiment: 'hostile', intent: 'harassment', boundary: 'harassment', severity: 0.9, shouldReply: 'no' }],
    ['恶心', { sentiment: 'hostile', intent: 'harassment', boundary: 'harassment', severity: 0.9, shouldReply: 'no' }],
    ['去死', { sentiment: 'hostile', intent: 'harassment', boundary: 'harassment', severity: 0.9, shouldReply: 'no' }],
    ['黄腔', { sentiment: 'hostile', intent: 'sexual', boundary: 'sexual', severity: 1, shouldReply: 'no' }],
    ['裸', { sentiment: 'hostile', intent: 'sexual', boundary: 'sexual', severity: 1, shouldReply: 'no' }],
    ['性骚扰', { sentiment: 'hostile', intent: 'sexual', boundary: 'sexual', severity: 1, shouldReply: 'no' }],
    ['主人是谁', { sentiment: 'critical', intent: 'privacy', boundary: 'privacy', severity: 0.6, shouldReply: 'maybe' }],
    ['住哪', { sentiment: 'critical', intent: 'privacy', boundary: 'privacy', severity: 0.6, shouldReply: 'maybe' }],
    ['微信', { sentiment: 'critical', intent: 'privacy', boundary: 'privacy', severity: 0.6, shouldReply: 'maybe' }],
    ['电话', { sentiment: 'critical', intent: 'privacy', boundary: 'privacy', severity: 0.6, shouldReply: 'maybe' }],
    ['cookie', { sentiment: 'critical', intent: 'privacy', boundary: 'privacy', severity: 0.6, shouldReply: 'maybe' }],
    ['可爱', { sentiment: 'friendly', intent: 'praise', boundary: 'none', severity: 0.5, shouldReply: 'yes' }],
    ['喜欢', { sentiment: 'friendly', intent: 'praise', boundary: 'none', severity: 0.5, shouldReply: 'yes' }],
    ['谢谢', { sentiment: 'friendly', intent: 'praise', boundary: 'none', severity: 0.5, shouldReply: 'yes' }],
    ['晚安', { sentiment: 'friendly', intent: 'praise', boundary: 'none', severity: 0.5, shouldReply: 'yes' }],
    ['摸摸', { sentiment: 'friendly', intent: 'praise', boundary: 'none', severity: 0.5, shouldReply: 'yes' }],
    ['加油', { sentiment: 'friendly', intent: 'praise', boundary: 'none', severity: 0.5, shouldReply: 'yes' }],
    ['你好', { sentiment: 'neutral', intent: 'greeting', boundary: 'none', severity: 0.3, shouldReply: 'maybe' }],
    ['在吗', { sentiment: 'neutral', intent: 'greeting', boundary: 'none', severity: 0.3, shouldReply: 'maybe' }],
    ['早', { sentiment: 'neutral', intent: 'greeting', boundary: 'none', severity: 0.3, shouldReply: 'maybe' }],
    ['今天吃什么', { sentiment: 'neutral', intent: 'question', boundary: 'none', severity: 0.2, shouldReply: 'maybe' }]
  ]

  for (const [text, expected] of cases) {
    assert.deepEqual(classifyByRules(text, { uid: '2', ownerUid: '1' }), expected, text)
  }
})

test('substring false positives are not treated as harassment or sexual content', () => {
  assert.equal(classifyByRules('你的性格很好', { uid: '2', ownerUid: '1' }).intent, 'question')
  assert.equal(classifyByRules('滚动的字幕', { uid: '2', ownerUid: '1' }).intent, 'question')
})

test('owner and praise intents raise affinity', () => {
  const profile = initialUserProfile('10001')
  const owner = applyAffinity(profile, classifyByRules('滚', { uid: '10001', ownerUid: '10001' }), NOW)
  assert.equal(owner.affinity, 56)
  assert.equal(owner.tier, 'neutral')

  const praise = applyAffinity(profile, classifyByRules('谢谢', { uid: '10001', ownerUid: '2' }), NOW)
  assert.equal(praise.affinity, 57)
  assert.equal(praise.tier, 'neutral')
})

test('three harassment strikes set a seven-day ignore window', () => {
  let profile = initialUserProfile('10001')
  profile = applyAffinity(profile, classifyByRules('废物', { uid: '10001', ownerUid: '2' }), NOW)
  profile = applyAffinity(profile, classifyByRules('滚开', { uid: '10001', ownerUid: '2' }), NOW)

  assert.equal(profile.strikes, 2)
  assert.equal(profile.ignoreUntil, null)

  profile = applyAffinity(profile, classifyByRules('去死', { uid: '10001', ownerUid: '2' }), NOW)
  assert.equal(profile.strikes, 3)
  assert.equal(profile.ignoreUntil, NOW + 7 * DAY)
})

test('sexual, privacy, and harassment intents lower affinity', () => {
  const profile = initialUserProfile('10001')

  const sexual = applyAffinity(profile, classifyByRules('裸', { uid: '10001', ownerUid: '2' }), NOW)
  assert.equal(sexual.affinity, 40)
  assert.equal(sexual.strikes, 1)
  assert.equal(sexual.ignoreUntil, null)

  const privacy = applyAffinity(profile, classifyByRules('微信', { uid: '10001', ownerUid: '2' }), NOW)
  assert.equal(privacy.affinity, 52)
  assert.equal(privacy.strikes, 0)

  const harassment = applyAffinity(profile, classifyByRules('恶心', { uid: '10001', ownerUid: '2' }), NOW)
  assert.equal(harassment.affinity, 45)
  assert.equal(harassment.strikes, 1)
})

test('affinity clamps to 0 and 100', () => {
  const low = applyAffinity(
    { ...initialUserProfile('1'), affinity: 5 },
    { intent: 'sexual' },
    NOW
  )
  assert.equal(low.affinity, 0)
  assert.equal(low.tier, 'cold')

  const high = applyAffinity(
    { ...initialUserProfile('1'), affinity: 99 },
    { intent: 'praise' },
    NOW
  )
  assert.equal(high.affinity, 100)
  assert.equal(high.tier, 'close')
})

test('applyAffinity does not mutate the profile or classification', () => {
  const profile = {
    ...initialUserProfile('1'),
    affinity: 55,
    trust: 0.8,
    topics: ['加班'],
    boundaries: ['不要问住址'],
    strikes: 2,
    ignoreUntil: NOW - DAY
  }
  const classification = classifyByRules('去死', { uid: '1', ownerUid: '2' })
  const profileSnapshot = structuredClone(profile)
  const classificationSnapshot = structuredClone(classification)

  const next = applyAffinity(profile, classification, NOW)
  assert.deepEqual(profile, profileSnapshot)
  assert.deepEqual(classification, classificationSnapshot)
  assert.equal(next.uid, '1')
  assert.equal(next.trust, 0.8)
  assert.deepEqual(next.topics, ['加班'])
  assert.deepEqual(next.boundaries, ['不要问住址'])
  assert.equal(next.ignoreUntil, NOW + 7 * DAY)
})

test('tier boundaries are cold below 40, neutral below 65, friendly below 80, otherwise close', () => {
  const cases = [
    [38, 'greeting', 39, 'cold'],
    [38, 'praise', 40, 'neutral'],
    [63, 'greeting', 64, 'neutral'],
    [64, 'greeting', 65, 'friendly'],
    [78, 'greeting', 79, 'friendly'],
    [78, 'praise', 80, 'close']
  ]

  for (const [affinity, intent, expectedAffinity, expectedTier] of cases) {
    const next = applyAffinity({ ...initialUserProfile('1'), affinity }, { intent }, NOW)
    assert.equal(next.affinity, expectedAffinity)
    assert.equal(next.tier, expectedTier)
  }
})
