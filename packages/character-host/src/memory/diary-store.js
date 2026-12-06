import fs from 'node:fs'
import path from 'node:path'

export function appendDiary(file, { date, text }) {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  const block = `## ${date}\n\n${text.trim()}\n\n`
  fs.appendFileSync(file, block, 'utf8')
  return block
}
