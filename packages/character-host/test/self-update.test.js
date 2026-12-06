import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { installUpdate } from '../src/engine/self-update.js'

function makeInstalled() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'fishtank-installed-'))
  fs.mkdirSync(path.join(root, 'lib'), { recursive: true })
  fs.mkdirSync(path.join(root, 'node_modules'), { recursive: true })
  fs.writeFileSync(path.join(root, 'package.json'), JSON.stringify({ name: 'bili-fishtank', version: '0.8.0' }))
  fs.writeFileSync(path.join(root, 'lib', 'old.js'), 'old')
  fs.writeFileSync(path.join(root, 'node_modules', 'keep.txt'), 'keep')
  return root
}

test('installUpdate replaces package files and preserves node_modules', async () => {
  const root = makeInstalled()
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'fishtank-install-test-'))
  const result = await installUpdate({
    installedRoot: root,
    repoUrl: 'https://example.invalid/repo.git',
    tempRoot,
    runCommand: async (command, args) => {
      if (args[0] === 'clone') {
        const target = args[args.length - 1]
        fs.mkdirSync(path.join(target, 'lib'), { recursive: true })
        fs.writeFileSync(path.join(target, 'package.json'), JSON.stringify({ name: 'bili-fishtank', version: '0.9.0' }))
        fs.writeFileSync(path.join(target, 'lib', 'new.js'), 'new')
        fs.writeFileSync(path.join(target, 'cordis.patch.yml'), 'patch')
        return ''
      }
      if (args.includes('rev-parse')) return 'abc123'
      throw new Error('unexpected command')
    }
  })

  assert.equal(result.updated, true)
  assert.equal(result.version, '0.9.0')
  assert.equal(result.commit, 'abc123')
  assert.equal(result.restartRequired, true)
  assert.equal(JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).version, '0.9.0')
  assert.equal(fs.existsSync(path.join(root, 'lib', 'old.js')), false)
  assert.equal(fs.readFileSync(path.join(root, 'lib', 'new.js'), 'utf8'), 'new')
  assert.equal(fs.readFileSync(path.join(root, 'node_modules', 'keep.txt'), 'utf8'), 'keep')
})

test('installUpdate refuses a missing installation', async () => {
  await assert.rejects(() => installUpdate({
    installedRoot: path.join(os.tmpdir(), 'does-not-exist'),
    repoUrl: 'x'
  }), /找不到已安装的插件目录/)
})
