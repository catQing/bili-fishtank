import { BiliError } from '@fishtank/shared'

// 布尔 flag 可消费后面的字面量 true/false；其余后随 token 报错，避免歧义。
export const BOOLEAN_FLAGS = new Set([
  'json',
  'dry',
  'go',
  'check',
  'sessions',
  'messages',
  'unlike',
  'del',
  'unfollow',
  'login',
  'help'
])

export function parseArgs(argv) {
  const [command, ...rest] = argv
  const flags = {}
  const positional = []
  for (let i = 0; i < rest.length; i += 1) {
    const token = rest[i]
    if (!token.startsWith('--')) {
      positional.push(token)
      continue
    }
    const body = token.slice(2)
    const separator = body.indexOf('=')
    if (separator >= 0) {
      const key = body.slice(0, separator)
      const value = body.slice(separator + 1)
      if (BOOLEAN_FLAGS.has(key)) {
        if (value === 'true') {
          flags[key] = true
        } else if (value === 'false') {
          flags[key] = false
        } else {
          throw new BiliError('BAD_ARGUMENTS', `布尔 flag --${key} 只接受 true 或 false：${value}`)
        }
      } else {
        flags[key] = value
      }
      continue
    }
    if (BOOLEAN_FLAGS.has(body)) {
      const next = rest[i + 1]
      if (next === 'true' || next === 'false') {
        flags[body] = next === 'true'
        i += 1
      } else if (next === undefined || next.startsWith('--')) {
        flags[body] = true
      } else {
        throw new BiliError('BAD_ARGUMENTS', `布尔 flag --${body} 只接受 true 或 false：${next}`)
      }
      continue
    }
    const next = rest[i + 1]
    if (next === undefined || next.startsWith('--')) {
      flags[body] = true
    } else {
      flags[body] = next
      i += 1
    }
  }
  return { command, flags, positional }
}
