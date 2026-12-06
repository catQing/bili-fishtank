export function createDshSession({ controller, sessionId = 'her' } = {}) {
  return {
    async prompt(text, signal) {
      return controller.prompt({
        sessionId,
        mode: 'queue',
        content: [{ type: 'text', text }]
      }, signal)
    }
  }
}
