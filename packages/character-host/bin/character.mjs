#!/usr/bin/env node
import { adminCommand } from '../src/cli/admin.js'
import { readJson, writeJsonAtomic } from '../src/store/json-store.js'
import { readUsers } from '../src/store/users.js'
import { createMemoryStore } from '../src/memory/store.js'
import { createMemeStore } from '../src/meme/store.js'
import { paths } from '../src/paths.js'

async function main() {
  const memoryStore = createMemoryStore(paths.memories)
  const memeStore = createMemeStore(paths.memes)
  const services = {
    readState: async () => readJson(paths.life, {}),
    readUsers: async () => readUsers(paths.users),
    readMemories: () => memoryStore.list(),
    readMemes: () => memeStore.list(),
    reviewMeme: (term, status) => memeStore.review(term, status, 'admin'),
    writePaused: async (paused) => {
      const life = readJson(paths.life, {})
      life.paused = paused
      writeJsonAtomic(paths.life, life)
    }
  }
  const result = await adminCommand(process.argv.slice(2), services)
  process.stdout.write(`${JSON.stringify(result)}\n`)
  if (!result.ok) process.exitCode = 1
}

main().catch((error) => {
  process.stdout.write(`${JSON.stringify({
    ok: false,
    code: 'ADMIN_FAILED',
    message: String(error?.message ?? error),
    retryable: false,
    requestId: 'admin'
  })}\n`)
  process.exitCode = 1
})
