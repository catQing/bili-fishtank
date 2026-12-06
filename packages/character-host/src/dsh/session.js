function isMissingSession(error) {
  const value = `${error?.code ?? ''} ${error?.message ?? ''}`.toLowerCase()
  return value.includes('session/not-found') || value.includes('session_not_found') || value.includes('session not found')
}

export function createDshSession({ controller, sessionId = 'her' } = {}) {
  let created = false
  const inputFor = (text) => ({
    sessionId,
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
        await controller.create({ sessionId })
        created = true
        return controller.prompt(input, signal)
      }
    }
  }
}
