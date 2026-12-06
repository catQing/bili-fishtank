import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { statisticalCandidates } from '../src/meme/filter.js'
import { canInjectMeme, memeContext } from '../src/meme/inject.js'
import { parseMemeInference } from '../src/meme/mine.js'
import { autoReview } from '../src/meme/review.js'
import { lookupMeme } from '../src/meme/wiki.js'
import { createMemeStore } from '../src/meme/store.js'

function tempFile() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fishtank-meme-'))
  return path.join(dir, 'memes.json')
}

test('statistical filter finds repeated multi-user terms', () => {
  const comments = [
    { uid: '1', text: 'yyds 太强了' },
    { uid: '2', text: 'yyds' },
    { uid: '3', text: 'yyds 真的' }
  ]
  const rows = statisticalCandidates(comments, { minFrequency: 2 })
  assert.ok(rows.some((row) => row.term === 'yyds'))
})

test('statistical filter requires user diversity and finds repeated Chinese phrases', () => {
  const comments = [
    { uid: '1', text: '这也太强了吧' },
    { uid: '2', text: '太强了' },
    { uid: '1', text: '太强了太强了' }
  ]
  const rows = statisticalCandidates(comments, { minFrequency: 2, minUsers: 2 })
  assert.ok(rows.some((row) => row.term === '太强了'))
  assert.equal(rows.some((row) => row.term === '太强了吧'), false)
})

test('high-risk or unapproved memes are never injected', () => {
  assert.equal(canInjectMeme({ status: 'pending', riskLevel: 'low' }), false)
  assert.equal(canInjectMeme({ status: 'approved', riskLevel: 'high' }), false)
  assert.equal(canInjectMeme({ status: 'approved', riskLevel: 'low' }), true)
  const text = memeContext([
    { term: 'yyds', meaning: '永远的神', usage: '夸人', riskLevel: 'low', status: 'approved' },
    { term: 'bad', meaning: 'x', riskLevel: 'high', status: 'approved' }
  ])
  assert.match(text, /yyds/)
  assert.equal(text.includes('bad'), false)
})

test('meme inference and review gate the result', () => {
  const parsed = parseMemeInference(JSON.stringify({
    is_meme: true,
    meaning: '永远的神',
    usage: '夸人',
    riskLevel: 'low',
    confidence: 0.9
  }))
  assert.equal(parsed.ok, true)
  assert.deepEqual(autoReview(parsed.value), { status: 'approved', reason: 'low-risk-high-confidence' })
  assert.equal(parseMemeInference('{"is_meme":true,"meaning":"","riskLevel":"low","confidence":0.9}').ok, false)
  assert.equal(parseMemeInference('{"is_meme":false}').ok, true)
})

test('meme store upserts by term and allows manual review', async () => {
  const store = createMemeStore(tempFile())
  const row = await store.upsert({
    term: 'yyds',
    meaning: '永远的神',
    usage: '夸人',
    riskLevel: 'medium',
    confidence: 0.5,
    sourceEventIds: ['e1']
  })
  assert.equal(row.status, 'pending')
  await store.upsert({ term: 'yyds', meaning: '永远的神', riskLevel: 'low', confidence: 0.9 })
  assert.equal((await store.list()).length, 1)
  assert.equal((await store.list())[0].status, 'approved')
  await store.review('yyds', 'rejected', 'not for her')
  assert.equal((await store.list())[0].status, 'rejected')
})

test('wiki lookup returns null on missing search or malformed completion', async () => {
  assert.equal(await lookupMeme('x', {}), null)
  assert.equal(await lookupMeme('x', { search: async () => [], complete: async () => '{}' }), null)
  const result = await lookupMeme('yyds', {
    search: async () => [{ title: 'yyds' }],
    complete: async () => '{"found":true,"meaning":"永远的神"}'
  })
  assert.equal(result.meaning, '永远的神')
})
