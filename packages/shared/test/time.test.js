import test from 'node:test'
import assert from 'node:assert/strict'
import { BiliError, localDayKey, toIso } from '../src/index.js'

const assertBiliError = (fn, code) => {
  assert.throws(fn, (error) => {
    assert.ok(error instanceof BiliError)
    assert.equal(error.code, code)
    return true
  })
}

test('formats seconds as Asia/Shanghai ISO time', () => {
  assert.equal(toIso(1702204169), '2023-12-10T18:29:29+08:00')
})

test('formats the Shanghai midnight boundary', () => {
  assert.equal(toIso(1702224000), '2023-12-11T00:00:00+08:00')
})

test('rejects invalid timestamps instead of silently returning 1970', () => {
  for (const value of [null, undefined, '', 'abc', NaN, Infinity, -Infinity]) {
    assertBiliError(() => toIso(value), 'BAD_TIMESTAMP')
  }
})

test('localDayKey uses the Asia/Shanghai calendar day', () => {
  assert.equal(localDayKey(new Date('2023-12-10T16:30:00Z')), '2023-12-11')
  // 午夜边界：15:59:59Z 仍是 12-10，16:00:00Z 进入 12-11。
  assert.equal(localDayKey(new Date('2023-12-10T15:59:59Z')), '2023-12-10')
  assert.equal(localDayKey(new Date('2023-12-10T16:00:00Z')), '2023-12-11')
})

test('localDayKey rejects non-Date and invalid Date values', () => {
  for (const value of [null, '2023-12-10', 1702204169000, new Date('invalid')]) {
    assertBiliError(() => localDayKey(value), 'BAD_DATE')
  }
})
