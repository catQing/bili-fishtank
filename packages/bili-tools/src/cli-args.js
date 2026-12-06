// 布尔 flag 永远不消费后面的 token，避免 `--json BV...` 把 BV 号当成 flag 值。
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
      flags[body.slice(0, separator)] = body.slice(separator + 1)
      continue
    }
    if (BOOLEAN_FLAGS.has(body)) {
      flags[body] = true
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
