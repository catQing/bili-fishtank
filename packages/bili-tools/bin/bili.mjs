#!/usr/bin/env node
import { newRequestId } from '@fishtank/shared'
import { runCli } from '../src/cli.js'

runCli(process.argv.slice(2)).then(
  (code) => {
    process.exitCode = code
  },
  (error) => {
    process.stderr.write(JSON.stringify({
      ok: false,
      code: error.code ?? 'UNEXPECTED',
      message: error.message,
      retryable: error.retryable === true,
      requestId: error.requestId ?? newRequestId()
    }) + '\n')
    process.exitCode = 1
  }
)
