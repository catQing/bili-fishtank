import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createYuexiMemeStore } from '../src/meme/yueximeme.js'

function tempStore() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fishtank-yueximeme-'))
  return createYuexiMemeStore(path.join(dir, 'yueximeme.db'))
}

const meme = {
  term: '扎啤',
  slug: '扎啤',
  meaning: '灭霸校园二创里的谐音调侃',
  usage: '关系好的人互相打趣',
  tone: '语气轻',
  aliases: ['扎啤灭霸'],
  tags: ['谐音梗'],
  keywords: ['傻逼'],
  sources: ['gengwiki', 'cnmeme'],
  sourceVideo: { bvid: 'BV1234n6zEdK', title: '灭霸校园' },
  url: 'https://gengwiki.com/m/扎啤'
}

test('yueximeme records a used meme and increments usage', () => {
  const store = tempStore()
  const first = store.record(meme, Date.parse('2026-12-07T12:00:00Z'))
  assert.equal(first.term, '扎啤')
  assert.equal(first.usedCount, 1)
  assert.deepEqual(first.aliases, ['扎啤灭霸'])
  assert.equal(first.sourceVideo.bvid, 'BV1234n6zEdK')

  const second = store.record(meme, Date.parse('2026-12-07T13:00:00Z'))
  assert.equal(second.usedCount, 2)
  assert.equal(store.get('扎啤').usedCount, 2)
})

test('yueximeme can be searched by title or alias and listed', () => {
  const store = tempStore()
  store.record(meme)
  assert.equal(store.get('扎啤').term, '扎啤')
  assert.equal(store.get('扎啤灭霸').term, '扎啤')
  const listed = store.list({ q: '谐音', limit: 10 })
  assert.equal(listed.total, 1)
  assert.equal(listed.items[0].term, '扎啤')
})

test('yueximeme removes entries', () => {
  const store = tempStore()
  store.record(meme)
  store.remove('扎啤')
  assert.equal(store.get('扎啤'), null)
  assert.equal(store.list({}).total, 0)
})
