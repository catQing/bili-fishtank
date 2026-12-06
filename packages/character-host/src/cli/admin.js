export async function adminCommand(argv, services) {
  const [command] = argv
  if (command === 'status') {
    const [state, users, memories, memes] = await Promise.all([
      services.readState(),
      services.readUsers(),
      services.readMemories?.() ?? [],
      services.readMemes?.() ?? []
    ])
    return {
      ok: true,
      code: 0,
      message: 'OK',
      requestId: 'admin',
      data: {
        ...state,
        users: Object.keys(users).length,
        memories: memories.filter((memory) => memory.status === 'active').length,
        memes: memes.length
      }
    }
  }
  if (command === 'memories') {
    return { ok: true, code: 0, message: 'OK', requestId: 'admin', data: { memories: await services.readMemories?.() ?? [] } }
  }
  if (command === 'memes') {
    return { ok: true, code: 0, message: 'OK', requestId: 'admin', data: { memes: await services.readMemes?.() ?? [] } }
  }
  if (command === 'approve' || command === 'reject') {
    const term = String(argv[1] ?? '').trim()
    if (term === '') {
      return { ok: false, code: 'MISSING_TERM', message: '需要热梗词条', retryable: false, requestId: 'admin' }
    }
    const row = await services.reviewMeme?.(term, command === 'approve' ? 'approved' : 'rejected')
    if (!row) {
      return { ok: false, code: 'MEME_NOT_FOUND', message: `未找到热梗: ${term}`, retryable: false, requestId: 'admin' }
    }
    return { ok: true, code: 0, message: row.status, requestId: 'admin', data: row }
  }
  if (command === 'pause') {
    await services.writePaused(true)
    return { ok: true, code: 0, message: 'paused', requestId: 'admin', data: { paused: true } }
  }
  if (command === 'resume') {
    await services.writePaused(false)
    return { ok: true, code: 0, message: 'resumed', requestId: 'admin', data: { paused: false } }
  }
  return {
    ok: false,
    code: 'UNKNOWN_COMMAND',
    message: `未知命令: ${command ?? ''}`,
    retryable: false,
    requestId: 'admin'
  }
}
