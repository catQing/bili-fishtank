import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { paths } from './paths.js'

const BUNDLED = fileURLToPath(new URL('../persona/default.md', import.meta.url))

export function loadPersona({ file = paths.persona, fallback = '' } = {}) {
  try {
    const text = fs.readFileSync(file, 'utf8').trim()
    if (text !== '') return text
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
  }
  const bundled = fs.readFileSync(BUNDLED, 'utf8').trim()
  const text = String(fallback ?? '').trim() || bundled
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, `${text}\n`, 'utf8')
  return text
}
