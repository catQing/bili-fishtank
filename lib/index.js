import path from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(HERE, '..')
const CLI = path.join(ROOT, 'packages', 'bili-tools', 'bin', 'bili.mjs')

export const inject = []

export function apply(ctx) {
  ctx.provide?.('biliFishtank', { root: ROOT, cli: CLI })
  try { ctx.logger?.info?.(`[bili-fishtank] CLI: ${CLI}`) } catch {}
}

export default { name: 'bili-fishtank', inject, apply }
