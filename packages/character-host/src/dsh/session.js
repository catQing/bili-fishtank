function isMissingSession(error) {
  const value = `${error?.code ?? ''} ${error?.message ?? ''}`.toLowerCase()
  return value.includes('session/not-found') || value.includes('session_not_found') || value.includes('session not found')
}

export function createDshSession({ controller, sessionId = 'her', onSessionId } = {}) {
  let activeId = sessionId
  let created = false
  const inputFor = (text) => ({
    sessionId: activeId,
    mode: 'queue',
    content: [{ type: 'text', text }]
  })

  return {
    async prompt(text, signal) {
      const input = inputFor(text)
      try {
        return await controller.prompt(input, signal)
      } catch (error) {
        if (created || typeof controller.create !== 'function' || !isMissingSession(error)) throw error
        const handle = await controller.create({ sessionId: activeId })
        created = true
        if (typeof handle?.sessionId === 'string' && handle.sessionId !== '') {
          activeId = handle.sessionId
          onSessionId?.(activeId)
        }
        return controller.prompt(inputFor(text), signal)
      }
    },
    get sessionId() { return activeId }
  }
}
