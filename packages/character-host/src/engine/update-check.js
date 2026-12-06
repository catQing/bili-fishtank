import { execFile } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

export function isNewerVersion(latest, current) {
  const parse = (value) => String(value ?? '').replace(/^v/, '').split(/[.+-]/).slice(0, 3).map(Number)
  const a = parse(latest)
  const b = parse(current)
  for (let i = 0; i < 3; i += 1) {
    const left = Number.isFinite(a[i]) ? a[i] : 0
    const right = Number.isFinite(b[i]) ? b[i] : 0
    if (left > right) return true
    if (left < right) return false
  }
  return false
}

function run(command, args, options = {}) {
  return new Promise((resolve, reject) => {
    execFile(command, args, {
      encoding: 'utf8',
      timeout: 60000,
      windowsHide: true,
      env: { ...process.env, GIT_TERMINAL_PROMPT: '0', GCM_INTERACTIVE: 'Never' },
      ...options
    }, (error, stdout, stderr) => {
      if (error) {
        error.message = String(stderr || error.message || error)
        reject(error)
        return
      }
      resolve(String(stdout ?? '').trim())
    })
  })
}

function removeDirectory(dir) {
  try {
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 })
    return
  } catch {
    // Windows can keep .git objects locked for a moment (antivirus or a
    // still-closing git process). A failed cleanup must never fail the check.
    try {
      fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 250 })
    } catch {
      // Leave the temp directory behind; it is unique and harmless.
    }
  }
}

export function createUpdateChecker({
  currentVersion = '0.0.0',
  repoUrl = process.env.BILI_FISHTANK_REPO || 'https://github.com/catQing/bili-fishtank.git',
  git = 'git',
  ttlMs = 60000,
  runCommand = run,
  tempRoot = os.tmpdir()
} = {}) {
  let cached = null
  return {
    async check(now = Date.now()) {
      if (cached && now - cached.at < (cached.data.error ? 30000 : ttlMs)) return cached.data
      const dir = fs.mkdtempSync(path.join(tempRoot, 'fishtank-update-'))
      let data
      try {
        await runCommand(git, ['clone', '--depth', '1', '--single-branch', '--quiet', repoUrl, dir])
        const commit = await runCommand(git, ['-C', dir, 'rev-parse', 'HEAD'])
        const manifest = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8'))
        data = {
          currentVersion,
          latestVersion: String(manifest.version ?? ''),
          latestCommit: commit,
          updateAvailable: isNewerVersion(manifest.version, currentVersion),
          repoUrl,
          checkedAt: new Date(now).toISOString()
        }
      } catch (error) {
        data = {
          currentVersion,
          repoUrl,
          error: String(error?.message ?? error).slice(0, 500),
          checkedAt: new Date(now).toISOString()
        }
      } finally {
        removeDirectory(dir)
      }
      cached = { at: now, data }
      return data
    }
  }
}
