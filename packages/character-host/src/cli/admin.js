export async function adminCommand(argv, services) {
  const [command] = argv
  if (command === 'status') {
    const [state, users] = await Promise.all([services.readState(), services.readUsers()])
    return {
      ok: true,
      code: 0,
      message: 'OK',
      requestId: 'admin',
      data: { ...state, users: Object.keys(users).length }
    }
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
