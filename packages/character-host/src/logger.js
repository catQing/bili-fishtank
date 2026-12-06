import fs from 'node:fs'
import path from 'node:path'

const SECRET_KEY = /(sessdata|bili_jct|cookie|authorization|api.?key|siliconflowapikey|token|csrf|password)/i
const SECRET_TEXT = [
  /(SESSDATA=)[^;\s]+/gi,
  /(bili_jct=)[^;\s]+/gi,
  /(Bearer\s+)[^\s]+/gi,
  /(sk-)[A-Za-z0-9_-]{8,}/g
]

function redact(value, depth = 0) {
  if (depth > 5) return '[depth]'
  if (typeof value === 'string') {
    let text = value
    for (const pattern of SECRET_TEXT) text = text.replace(pattern, '$1[REDACTED]')
    return text.length > 4000 ? `${text.slice(0, 4000)}…[truncated]` : text
  }
  if (Array.isArray(value)) return value.map((item) => redact(item, depth + 1))
  if (value && typeof value === 'object') {
    const out = {}
    for (const [key, item] of Object.entries(value)) {
      out[key] = SECRET_KEY.test(key) ? '[REDACTED]' : redact(item, depth + 1)
    }
    return out
  }
  return value
}

export function createAllLog({ file, enabled = false, maxBytes = 5 * 1024 * 1024 } = {}) {
  let on = enabled === true
  const rotate = () => {
    try {
      if (fs.statSync(file).size < maxBytes) return
      const old = `${file}.1`
      try { fs.rmSync(old, { force: true }) } catch {}
      fs.renameSync(file, old)
    } catch {}
  }
  const write = (level, message, data) => {
    if (!on) return
    try {
      fs.mkdirSync(path.dirname(file), { recursive: true })
      rotate()
      const line = JSON.stringify({
        ts: new Date().toISOString(),
        level,
        message: String(message),
        ...(data === undefined ? {} : { data: redact(data) })
      })
      fs.appendFileSync(file, `${line}\n`, 'utf8')
    } catch {
      // Logging must never break the plugin.
    }
  }
  return {
    get enabled() { return on },
    setEnabled(value) { on = value === true },
    debug(message, data) { write('debug', message, data) },
    info(message, data) { write('info', message, data) },
    warn(message, data) { write('warn', message, data) },
    error(message, data) { write('error', message, data) }
  }
}
