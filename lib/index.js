import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { apply as applyCharacterHost } from '../packages/character-host/lib/index.js'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(HERE, '..')
const CLI = path.join(ROOT, 'dist', 'bili.mjs')

export const inject = ['sessionController', 'webServer']

export function apply(ctx) {
  ctx.provide?.('biliFishtank', { root: ROOT, cli: CLI })
  try { ctx.logger?.info?.(`[bili-fishtank] CLI: ${CLI}`) } catch {}
  applyCharacterHost(ctx, { cliPath: CLI })
}

export default { name: 'bili-fishtank', inject, apply }
