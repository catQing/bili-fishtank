import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(HERE, '..')
const ENTRY = path.join(ROOT, 'lib', 'index.js')
const DIST_CLI = path.join(ROOT, 'dist', 'bili.mjs')

function readPackage() {
  return JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'))
}

test('root package.json declares the DSH host bundle entry points', () => {
  const pkg = readPackage()
  assert.match(pkg.version, /^\d+\.\d+\.\d+$/)
  const hostPkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'packages', 'character-host', 'package.json'), 'utf8'))
  assert.equal(pkg.version, hostPkg.version)
  assert.equal(pkg.main, 'lib/index.js')
  assert.equal(pkg.exports?.['.'], './lib/index.js')
  assert.equal(pkg.bin?.['bili-fishtank'], 'dist/bili.mjs')
  assert.equal(pkg.dsh?.bundle?.patch, './cordis.patch.yml')
  assert.equal(pkg.dsh?.client?.platform, 'web')
  assert.deepEqual(pkg.dsh?.client?.inject, ['@deepseek-ai/dsh-client-ui-settings'])
  assert.equal(pkg.exports?.['./client'], './lib/client.js')
  for (const entry of ['lib', 'cordis.patch.yml', 'locale', 'icon.svg', 'packages', 'dist', 'README.md']) {
    assert.ok(pkg.files?.includes(entry), `files must include ${entry}`)
  }
  assert.equal(pkg.exports?.['./locale/*.json'], './locale/*.json')
  assert.equal(pkg.exports?.['./icon'], './icon.svg')
})

test('plugin metadata locale and icon exist', () => {
  const zh = JSON.parse(fs.readFileSync(path.join(ROOT, 'locale', 'zh.json'), 'utf8'))
  const en = JSON.parse(fs.readFileSync(path.join(ROOT, 'locale', 'en.json'), 'utf8'))
  assert.ok(zh.meta?.title)
  assert.ok(zh.meta?.description)
  assert.ok(en.meta?.title)
  assert.ok(en.meta?.description)
  const icon = fs.readFileSync(path.join(ROOT, 'icon.svg'), 'utf8')
  assert.match(icon, /^<svg[\s>]/)
  assert.ok(Buffer.byteLength(icon) < 256 * 1024)
})

test('client entry registers a settings section', () => {
  const file = path.join(ROOT, 'lib', 'client.js')
  assert.ok(fs.existsSync(file), 'lib/client.js must exist')
  const text = fs.readFileSync(file, 'utf8')
  assert.match(text, /__ModuleLoader__\.load/)
  assert.match(text, /id:\s*'bili-fishtank'/)
  assert.match(text, /settings\.section/)
})

test('cordis.patch.yml declares the plugin id and name', () => {
  const file = path.join(ROOT, 'cordis.patch.yml')
  assert.ok(fs.existsSync(file), 'cordis.patch.yml must exist')
  const text = fs.readFileSync(file, 'utf8')
  assert.match(text, /id:\s*bili-fishtank/)
  assert.match(text, /name:\s*bili-fishtank/)
})

test('cordis.patch.yml declares a tool-free character preset', () => {
  const file = path.join(ROOT, 'cordis.patch.yml')
  const text = fs.readFileSync(file, 'utf8')
  assert.match(text, /id:\s*preset-yuexi/)
  assert.match(text, /name:\s*'@deepseek-ai\/dsh-agent-preset'/)
  assert.match(text, /\bid:\s*yuexi\b/)
  assert.doesNotMatch(text, /tool-fs|tool-bash|tool-pwsh|tool-web|tool-subagent/)
  assert.doesNotMatch(text, /skill-filesystem|tool-skill|agent-instructions/)
})

test('lib/index.js exposes named apply and inject exports', async () => {
  const plugin = await import(pathToFileURL(ENTRY).href)
  assert.equal(typeof plugin.apply, 'function')
  assert.ok(Array.isArray(plugin.inject))
})

test('lib/index.js default export wraps the named plugin exports', async () => {
  const plugin = await import(pathToFileURL(ENTRY).href)
  assert.equal(plugin.default?.name, 'bili-fishtank')
  assert.equal(plugin.default?.apply, plugin.apply)
  assert.equal(plugin.default?.inject, plugin.inject)
})

test('apply provides biliFishtank with an existing CLI path', async () => {
  const plugin = await import(pathToFileURL(ENTRY).href)
  const provided = {}
  plugin.apply({
    provide(key, value) {
      provided[key] = value
    },
    logger: { info() {} }
  })
  assert.ok(provided.biliFishtank, 'biliFishtank service must be provided')
  assert.ok(fs.existsSync(provided.biliFishtank.root), 'plugin root must exist')
  const cli = provided.biliFishtank.cli
  assert.ok(cli.endsWith(path.join('dist', 'bili.mjs')))
  assert.ok(fs.existsSync(cli), 'CLI entry must exist')
})

test('apply does not throw without optional host services', async () => {
  const plugin = await import(pathToFileURL(ENTRY).href)
  assert.doesNotThrow(() => plugin.apply({}))
})

test('dist/bili.mjs bundle exists and is non-empty', () => {
  assert.ok(fs.existsSync(DIST_CLI), 'dist/bili.mjs must exist')
  assert.ok(fs.statSync(DIST_CLI).size > 0, 'dist/bili.mjs must not be empty')
})

test('dist/bili.mjs is self-contained and runs help outside the workspace', () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bili-bundle-'))
  try {
    const tempCli = path.join(tempDir, 'bili.mjs')
    fs.copyFileSync(DIST_CLI, tempCli)
    const stdout = execFileSync(process.execPath, [tempCli, 'help'], {
      cwd: tempDir,
      env: { ...process.env, NODE_PATH: '' },
      encoding: 'utf8'
    })
    assert.match(stdout, /用法: bili <command> \[options\]/, 'help must print the usage banner')
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true })
  }
})
