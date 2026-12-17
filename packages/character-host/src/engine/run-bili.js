import { execFile } from 'node:child_process'

function parseOutput(stdout) {
  try {
    return JSON.parse(stdout)
  } catch {
    return {
      ok: false,
      code: 'BAD_CLI_OUTPUT',
      message: 'bili-tools 没有返回 JSON',
      retryable: false,
      requestId: 'character-host'
    }
  }
}

export function createRunBili(cliPath, { execFileImpl = execFile, env = process.env, maxBuffer = 8 * 1024 * 1024 } = {}) {
  return async (args) => {
    try {
      const stdout = await new Promise((resolve, reject) => {
        execFileImpl(process.execPath, [cliPath, ...args], {
          env,
          maxBuffer,
          encoding: 'utf8',
          timeout: args[0] === 'watch-deep' ? 300000 : 60000,
          windowsHide: true
        }, (error, output) => {
          if (error) {
            error.stdout = output
            reject(error)
            return
          }
          resolve(output)
        })
      })
      return parseOutput(stdout)
    } catch (error) {
      if (typeof error?.stdout === 'string' && error.stdout.trim() !== '') return parseOutput(error.stdout)
      return {
        ok: false,
        code: 'CLI_EXITED',
        message: String(error?.message ?? error),
        retryable: false,
        requestId: 'character-host'
      }
    }
  }
}
