import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(HERE, '..')
const ENTRY = path.join(ROOT, 'lib', 'index.js')

function readPackage() {
  return JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'))
}

test('root package.json declares the DSH plugin entry points', () => {
  const pkg = readPackage()
  assert.equal(pkg.main, 'lib/index.js')
  assert.equal(pkg.dsh?.bundle?.patch, './cordis.patch.yml')
  assert.equal(pkg.dsh?.client?.platform, 'web')
  for (const entry of ['lib', 'cordis.patch.yml', 'packages']) {
    assert.ok(pkg.files?.includes(entry), `files must include ${entry}`)
  }
})

test('cordis.patch.yml declares the plugin id and name', () => {
  const file = path.join(ROOT, 'cordis.patch.yml')
  assert.ok(fs.existsSync(file), 'cordis.patch.yml must exist')
  const text = fs.readFileSync(file, 'utf8')
  assert.match(text, /id:\s*bili-fishtank/)
  assert.match(text, /name:\s*bili-fishtank/)
})

test('lib/index.js default export exposes name and inject', async () => {
  const { default: plugin } = await import(pathToFileURL(ENTRY).href)
  assert.equal(plugin.name, 'bili-fishtank')
  assert.ok(Array.isArray(plugin.inject))
})

test('apply provides biliFishtank with an existing CLI path', async () => {
  const { default: plugin } = await import(pathToFileURL(ENTRY).href)
  const provided = {}
  plugin.apply({
    provide(key, value) {
      provided[key] = value
    },
    logger: { info() {} }
  })
  assert.ok(provided.biliFishtank, 'biliFishtank service must be provided')
  const cli = provided.biliFishtank.cli
  assert.ok(cli.endsWith(path.join('packages', 'bili-tools', 'bin', 'bili.mjs')))
  assert.ok(fs.existsSync(cli), 'CLI entry must exist')
})

test('apply does not throw without optional host services', async () => {
  const { default: plugin } = await import(pathToFileURL(ENTRY).href)
  assert.doesNotThrow(() => plugin.apply({}))
})
