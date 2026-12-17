import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { validateMemory, makeMemory, recallMemories } from '../src/memory/notes.js'
import { parseMemoryCandidates } from '../src/memory/extract.js'
import { parseDiaryDecision, validateDiary } from '../src/memory/diary.js'
import { appendDiary } from '../src/memory/diary-store.js'
import { createMemoryStore } from '../src/memory/store.js'
import { planForget, applyForget } from '../src/memory/forget.js'

function tempFile() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fishtank-memory-'))
  return path.join(dir, 'memories.json')
}

const sourceEvents = [
  { eventId: 'e1', text: '我今天加班到现在，好累' },
  { eventId: 'e2', text: '不过吃了碗白饭，好多了' }
]

test('a memory without a verbatim quote is rejected', () => {
  const candidate = {
    text: '小鱼干最近经常加班',
    sourceEventIds: ['e1'],
    quotes: [{ eventId: 'e1', text: '我今天加班到现在，好累' }]
  }
  assert.equal(validateMemory(candidate, sourceEvents).ok, true)
  assert.equal(validateMemory({ ...candidate, quotes: [] }, sourceEvents).ok, false)
  assert.equal(validateMemory({ ...candidate, quotes: [{ eventId: 'e1', text: '不存在' }] }, sourceEvents).ok, false)
  assert.equal(validateMemory({ ...candidate, sourceEventIds: ['e1', 'e9'] }, sourceEvents).ok, false)
})

test('makeMemory fills the contract and is content-addressed', () => {
  const candidate = {
    text: '他最近很累',
    type: 'episodic',
    sourceEventIds: ['e1'],
    quotes: [{ eventId: 'e1', text: '好累' }]
  }
  const memory = makeMemory(candidate, { uid: '1', now: Date.parse('2026-12-06T00:00:00Z') })
  assert.match(memory.id, /^mem_/)
  assert.equal(memory.status, 'active')
  assert.equal(memory.uid, '1')
  assert.equal(memory.embeddingStatus, 'pending')
  assert.match(memory.contentHash, /^[a-f0-9]{24}$/)
  assert.equal(makeMemory(candidate, { uid: '1' }).contentHash, memory.contentHash)
})

test('memory store dedupes identical content and archives rows', async () => {
  const store = createMemoryStore(tempFile())
  const memory = makeMemory({
    text: '他喜欢白饭',
    sourceEventIds: ['e2'],
    quotes: [{ eventId: 'e2', text: '白饭' }]
  }, { uid: '1' })
  assert.equal((await store.add(memory)).added, true)
  assert.equal((await store.add({ ...memory, id: 'mem_other' })).added, false)
  assert.equal((await store.list()).length, 1)
  await store.archive(memory.id)
  assert.equal((await store.list())[0].status, 'archived')
})

test('recallMemories prefers matching, active, non-expired memories', () => {
  const rows = [
    makeMemory({ text: '他最近在加班', sourceEventIds: ['e1'], quotes: [{ eventId: 'e1', text: '加班' }] }, { uid: '1' }),
    makeMemory({ text: '他喜欢白饭', sourceEventIds: ['e2'], quotes: [{ eventId: 'e2', text: '白饭' }] }, { uid: '1' }),
    makeMemory({ text: '别人的加班', sourceEventIds: ['e1'], quotes: [{ eventId: 'e1', text: '加班' }] }, { uid: '2' })
  ]
  rows[1].status = 'archived'
  const recalled = recallMemories(rows, { uid: '1', text: '加班好累' })
  assert.deepEqual(recalled.map((item) => item.uid), ['1'])
  assert.match(recalled[0].text, /加班/)
})

test('parseMemoryCandidates keeps only validated candidates', () => {
  const raw = JSON.stringify({
    candidates: [
      { text: '有效', sourceEventIds: ['e1'], quotes: [{ eventId: 'e1', text: '加班' }] },
      { text: '无效', sourceEventIds: ['e1'], quotes: [{ eventId: 'e1', text: '编造' }] }
    ]
  })
  const result = parseMemoryCandidates(raw, [
    { id: 'e1', text: '我今天加班到现在，好累' }
  ])
  assert.equal(result.ok, true)
  assert.equal(result.candidates.length, 1)
  assert.equal(parseMemoryCandidates('nope', []).ok, false)
})

test('diary validation requires verbatim quotes and append writes a dated block', () => {
  const sources = [{ eventId: 'e1', text: '今天鱼缸有点冷' }]
  assert.equal(validateDiary({
    action: 'write',
    text: '冷得我缩了一下',
    quotes: [{ eventId: 'e1', text: '鱼缸有点冷' }]
  }, sources).ok, true)
  assert.equal(validateDiary({
    action: 'write',
    text: 'x',
    quotes: [{ eventId: 'e1', text: '编造' }]
  }, sources).ok, false)

  const file = tempFile().replace('memories.json', 'diary.md')
  appendDiary(file, { date: '2026-12-06', text: '今天很冷' })
  assert.match(fs.readFileSync(file, 'utf8'), /## 2026-12-06[\s\S]*今天很冷/)
})

test('forget planning stages stale memories and archives over capacity', () => {
  const now = Date.parse('2026-12-06T00:00:00Z')
  const rows = [
    { id: 'old', status: 'active', createdAt: '2026-01-01T00:00:00Z', importance: 0.2, confidence: 0.8 },
    { id: 'confident', status: 'active', createdAt: '2026-01-01T00:00:00Z', importance: 0.9, confidence: 0.9 },
    { id: 'fresh', status: 'active', createdAt: '2026-12-01T00:00:00Z', importance: 0.2, confidence: 0.8 }
  ]
  const actions = planForget(rows, { now, maxActive: 1 })
  assert.equal(actions.some((action) => action.id === 'old' && action.stage === 1), true)
  assert.equal(actions.some((action) => action.id === 'confident'), false)
  assert.equal(actions.some((action) => action.id === 'fresh' && action.reason === 'over-capacity'), true)
  const next = applyForget(rows, actions, now)
  assert.equal(next.find((row) => row.id === 'fresh').status, 'archived')
})

test('diary decisions require a quote and non-empty write text', () => {
  assert.equal(parseDiaryDecision('{"action":"write","text":"今天很冷","quotes":[{"eventId":"e1","text":"冷"}]}').ok, true)
  assert.equal(parseDiaryDecision('{"action":"write","text":"","quotes":[{"eventId":"e1","text":"冷"}]}').ok, false)
  assert.equal(parseDiaryDecision('{"action":"write","text":"今天很冷","quotes":[]}').ok, false)
  assert.equal(parseDiaryDecision('{"action":"skip","quotes":[]}').ok, true)
})

test('makeMemory clamps importance and records source', () => {
  const base = {
    text: '他喜欢白饭',
    type: 'preference',
    sourceEventIds: ['e1'],
    quotes: [{ eventId: 'e1', text: '白饭' }]
  }
  const high = makeMemory({ ...base, importance: 5 }, { uid: '1' })
  assert.equal(high.importance, 1)
  assert.equal(high.source, 'chat')
  const low = makeMemory({ ...base, importance: -2, source: 'life' }, { uid: '1' })
  assert.equal(low.importance, 0)
  assert.equal(low.source, 'life')
  const dflt = makeMemory(base, { uid: '1' })
  assert.equal(dflt.importance, 0.5)
})
