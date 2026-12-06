import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createAllLog } from '../src/logger.js'

function tempFile() {
  return path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'fishtank-log-')), 'all.log')
}

test('all.log is disabled by default and can be toggled', () => {
  const file = tempFile()
  const log = createAllLog({ file, enabled: false })
  log.info('hidden')
  assert.equal(fs.existsSync(file), false)
  log.setEnabled(true)
  log.info('visible', { n: 1 })
  const line = JSON.parse(fs.readFileSync(file, 'utf8').trim())
  assert.equal(line.message, 'visible')
  assert.equal(line.data.n, 1)
})

test('all.log redacts credentials in strings and keys', () => {
  const file = tempFile()
  const log = createAllLog({ file, enabled: true })
  log.info('cookie', {
    cookie: 'SESSDATA=secret; bili_jct=jct',
    text: 'Authorization: Bearer token123 sk-abcdefghijk',
    siliconflowApiKey: 'sk-abcdefghijk'
  })
  const line = fs.readFileSync(file, 'utf8')
  assert.equal(line.includes('secret'), false)
  assert.equal(line.includes('jct'), false)
  assert.equal(line.includes('token123'), false)
  assert.equal(line.includes('abcdefghijk'), false)
  assert.match(line, /\[REDACTED\]/)
})
