import test from 'node:test'
import assert from 'node:assert/strict'
import { describeMood, watchCommentChance, moodCause, formatRelationship, formatMemory, formatDialogue, rememberDialogue, STYLE_RULES } from '../src/engine/expression.js'

test('mood is described as a feeling, not raw numbers', () => {
  const text = describeMood({ valence: 0.7, energy: 0.8, social: 0.8, irritation: 0, boredom: 0.2, hunger: 0.2 }, '刚被夸了一下')
  assert.match(text, /心情挺好/)
  assert.match(text, /刚被夸了一下/)
  assert.equal(/\d\.\d/.test(text), false)
})

test('negative and low-energy moods have different descriptions', () => {
  assert.match(describeMood({ valence: -0.4, energy: 0.6 }), /有点闷/)
  assert.match(describeMood({ valence: 0.1, energy: 0.2 }), /有点困/)
  assert.match(describeMood({ valence: 0.1, energy: 0.6, irritation: 0.8 }), /炸毛/)
})

test('relationship, memory, and dialogue are rendered as concrete context', () => {
  assert.match(formatRelationship({ tier: 'close', affinity: 72, interactions: 5 }), /挺亲近/)
  assert.match(formatMemory({ text: '他最近加班', quotes: [{ text: '加班到现在' }] }), /原话：“加班到现在”/)
  const profile = {}
  rememberDialogue(profile, 'user', '今天好累')
  rememberDialogue(profile, 'assistant', '那就先歇会儿')
  assert.match(formatDialogue(profile.dialogue), /TA：今天好累/)
  assert.match(formatDialogue(profile.dialogue), /你：那就先歇会儿/)
})

test('dialogue retention is bounded', () => {
  const profile = {}
  for (let i = 0; i < 30; i += 1) rememberDialogue(profile, 'user', `m${i}`)
  assert.equal(profile.dialogue.length, 12)
  assert.equal(profile.dialogue.at(-1).text, 'm29')
})

test('style rules explicitly reject assistant habits', () => {
  assert.match(STYLE_RULES, /不要客服\/心理咨询腔/)
  assert.match(STYLE_RULES, /不要每次写成/)
  assert.match(STYLE_RULES, /不要每段都升华/)
  assert.equal(moodCause({ intent: 'praise' }), '刚被夸了一下')
})

test('watching comments are active by default and quieter when mood is bad', () => {
  const good = watchCommentChance({ valence: 0.7, energy: 0.8, social: 0.8, irritation: 0, boredom: 0.2 })
  const bad = watchCommentChance({ valence: -0.6, energy: 0.2, social: 0.1, irritation: 0.8, boredom: 0.5 })
  assert.ok(good > 0.7)
  assert.ok(bad < good)
  assert.ok(bad >= 0.05)
  assert.ok(good <= 0.95)
})
