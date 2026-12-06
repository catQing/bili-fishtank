import { parseArgs } from './cli-args.js'
import { readCredentials, cookieHeader } from './credentials.js'
import { authStatus } from './commands/auth.js'

const USAGE = '用法: bili <command> [options]\n'

export async function runCli(argv, io = { stdout: process.stdout, stderr: process.stderr }) {
  const { command, flags } = parseArgs(argv)
  if (command === 'help' || command === '--help' || !command) {
    io.stdout.write(USAGE)
    return 0
  }
  if (command !== 'auth') {
    io.stderr.write(`未知命令: ${command}\n`)
    return 2
  }
  const cookieFile = flags['cookie-file']
  if (cookieFile !== undefined && typeof cookieFile !== 'string') {
    io.stderr.write(`用法错误: --cookie-file 需要一个文件路径\n${USAGE}`)
    return 2
  }
  const cred = cookieFile ? readCredentials(cookieFile) : readCredentials()
  const cookie = cookieHeader(cred)
  const result = await authStatus({ cookie })
  io.stdout.write(JSON.stringify(result) + '\n')
  return 0
}
