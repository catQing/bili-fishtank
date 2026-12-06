import { execFile } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const ENTRIES = ['package.json', 'cordis.patch.yml', 'lib', 'packages', 'dist', 'locale', 'icon.svg', 'README.md']

function run(command, args, options = {}) {
  return new Promise((resolve, reject) => {
    execFile(command, args, {
      encoding: 'utf8',
      timeout: 120000,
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
  } catch {
    // A locked temp/backup directory is harmless.
  }
}

export async function installUpdate({
  installedRoot,
  repoUrl,
  git = 'git',
  runCommand = run,
  tempRoot = os.tmpdir()
} = {}) {
  if (!installedRoot || !fs.existsSync(path.join(installedRoot, 'package.json'))) {
    throw new Error('找不到已安装的插件目录')
  }
  if (fs.lstatSync(installedRoot).isSymbolicLink()) {
    throw new Error('link 安装不能自更新，请改用仓库链接安装')
  }

  const before = JSON.parse(fs.readFileSync(path.join(installedRoot, 'package.json'), 'utf8'))
  const temp = fs.mkdtempSync(path.join(tempRoot, 'fishtank-install-'))
  const backup = `${installedRoot}.backup-${Date.now()}`
  let backupMade = false
  try {
    await runCommand(git, ['clone', '--depth', '1', '--single-branch', '--quiet', repoUrl, temp])
    const commit = await runCommand(git, ['-C', temp, 'rev-parse', 'HEAD'])
    const after = JSON.parse(fs.readFileSync(path.join(temp, 'package.json'), 'utf8'))
    if (after.name !== before.name) throw new Error(`仓库包名不匹配：${after.name}`)

    fs.cpSync(installedRoot, backup, { recursive: true })
    backupMade = true

    for (const entry of ENTRIES) {
      const source = path.join(temp, entry)
      if (!fs.existsSync(source)) continue
      const destination = path.join(installedRoot, entry)
      if (fs.statSync(source).isDirectory()) removeDirectory(destination)
      fs.cpSync(source, destination, { recursive: true, force: true })
    }
    removeDirectory(backup)
    return {
      updated: true,
      fromVersion: String(before.version ?? ''),
      version: String(after.version ?? ''),
      commit,
      restartRequired: true
    }
  } catch (error) {
    if (backupMade) {
      try {
        fs.cpSync(backup, installedRoot, { recursive: true, force: true })
      } catch {
        // Keep the backup directory for manual recovery.
      }
    }
    throw error
  } finally {
    removeDirectory(temp)
  }
}
