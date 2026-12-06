import fs from 'node:fs'

function isMissingSession(error) {
  const value = `${error?.code ?? ''} ${error?.message ?? ''}`.toLowerCase()
  return value.includes('session/not-found') || value.includes('session_not_found') || value.includes('session not found')
}

function signalForApi(signal) {
  if (!signal || typeof signal !== 'object') return signal
  try {
    // Some DSH builds read the signal as the second argument, others as
    // options.signal. A self-reference satisfies both without changing the
    // AbortSignal itself.
    if (signal.signal !== signal) Object.defineProperty(signal, 'signal', { value: signal, enumerable: false })
  } catch {}
  return signal
}

export function createDshSession({ controller, sessionId = 'her', onSessionId, cwd, workspaceController } = {}) {
  let activeId = sessionId
  let created = false
  const inputFor = (text, signal) => ({
    sessionId: activeId,
    mode: 'queue',
    content: [{ type: 'text', text }],
    ...(signal ? { signal } : {})
  })

  async function send(text, signal) {
    const apiSignal = signalForApi(signal)
    const content = [{ type: 'text', text }]
    // DSH exposes two prompt shapes in the wild:
    //   SessionFace: prompt(content, mode, signal, requestId)
    //   Host service: prompt(request, signal) with request.sessionId/content/mode
    if (controller.prompt.length >= 3) {
      return controller.prompt(content, 'queue', apiSignal)
    }
    try {
      return await controller.prompt(inputFor(text, signal), apiSignal)
    } catch (error) {
      if (signal && /throwIfAborted/i.test(String(error?.message ?? error))) {
        // The host expected an options object. Retry once with that shape;
        // this failure happens before the prompt is admitted.
        return controller.prompt(inputFor(text, signal), { signal })
      }
      throw error
    }
  }

  return {
    async prompt(text, signal) {
      try {
        return await send(text, signal)
      } catch (error) {
        if (created || typeof controller.create !== 'function' || !isMissingSession(error)) throw error
        let workspaceId
        if (cwd && typeof workspaceController?.create === 'function') {
          try {
            fs.mkdirSync(cwd, { recursive: true })
            const resolved = await workspaceController.create({ path: cwd })
            workspaceId = resolved?.workspace?.workspaceId
          } catch {}
        }
        const request = workspaceId
          ? { sessionId: activeId, workspaceId }
          : { sessionId: activeId, ...(cwd ? { cwd } : {}) }
        const handle = await controller.create(request)
        created = true
        if (typeof handle?.sessionId === 'string' && handle.sessionId !== '') {
          activeId = handle.sessionId
          onSessionId?.(activeId)
        }
        return send(text, signal)
      }
    },
    get sessionId() { return activeId }
  }
}
