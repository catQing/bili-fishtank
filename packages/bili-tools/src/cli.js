import { parseArgs } from './cli-args.js'
import { readCredentials, cookieHeader } from './credentials.js'
import { authStatus } from './commands/auth.js'

export async function runCli(argv, io = { stdout: process.stdout, stderr: process.stderr }) {
  const { command, flags, positional } = parseArgs(argv)
  if (command === 'help' || !command) {
    io.stdout.write('用法: bili <command> [options]\n')
    return 0
  }
  const cred = flags['cookie-file'] ? readCredentials(flags['cookie-file']) : readCredentials()
  const cookie = cookieHeader(cred)
  if (command === 'auth') {
    const result = await authStatus({ cookie })
    io.stdout.write(JSON.stringify(result) + '\n')
    return 0
  }
  io.stderr.write(`未知命令: ${command}\n`)
  return 2
}
