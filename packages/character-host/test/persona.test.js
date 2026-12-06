import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { loadPersona } from '../src/persona.js'

function tempFile() {
  return path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'fishtank-persona-')), 'persona.md')
}

test('loadPersona creates a bundled persona on first run', () => {
  const file = tempFile()
  const text = loadPersona({ file })
  assert.match(text, /小鲸鱼月汐/)
  assert.equal(fs.readFileSync(file, 'utf8').trim(), text)
})

test('loadPersona keeps a user-edited persona', () => {
  const file = tempFile()
  fs.writeFileSync(file, '这是主人改过的人设\n')
  assert.equal(loadPersona({ file }), '这是主人改过的人设')
})

test('loadPersona uses a legacy identity as the initial persona', () => {
  const file = tempFile()
  assert.equal(loadPersona({ file, fallback: '旧版身份' }), '旧版身份')
  assert.equal(fs.readFileSync(file, 'utf8').trim(), '旧版身份')
})
