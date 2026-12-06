import test from 'node:test'
import assert from 'node:assert/strict'
import { scoreVideo, pickVideo, parseInterests } from '../src/engine/interest.js'

const videos = [
  { bvid: 'BV1', title: '深海鲸鱼纪录片', desc: '', category: '纪录片' },
  { bvid: 'BV2', title: '今天打游戏', desc: '', category: '游戏' },
  { bvid: 'BV3', title: '深夜食堂', desc: '', category: '美食' }
]

test('scoreVideo prefers matching interests', () => {
  const whale = scoreVideo(videos[0], ['鲸鱼', '海洋'], { random: () => 0.5 })
  const game = scoreVideo(videos[1], ['鲸鱼', '海洋'], { random: () => 0.5 })
  assert.ok(whale > game)
})

test('pickVideo skips recently watched videos', () => {
  const picked = pickVideo(videos, { interests: ['鲸鱼'], history: ['BV1'], random: () => 0.1 })
  assert.notEqual(picked.bvid, 'BV1')
})

test('pickVideo falls back when everything was watched', () => {
  const picked = pickVideo(videos, { history: ['BV1', 'BV2', 'BV3'], random: () => 0 })
  assert.ok(picked)
})

test('parseInterests accepts a self-authored interest list and rejects bad counts', () => {
  const ok = parseInterests(JSON.stringify({ interests: ['鲸鱼', '海', '音乐', '游戏', '夜宵'] }))
  assert.equal(ok.ok, true)
  assert.equal(ok.interests.length, 5)
  assert.equal(parseInterests(JSON.stringify({ interests: ['只有一个'] })).ok, false)
  assert.equal(parseInterests('not json').ok, false)
})
