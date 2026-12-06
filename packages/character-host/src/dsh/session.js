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

export function createDshSession({ controller, sessionId = 'her', onSessionId, cwd, workspaceController, waitForAssistant } = {}) {
  let activeId = sessionId
  let created = false
  let tail = Promise.resolve()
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

  async function createSession() {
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
  }

  async function doPrompt(text, signal) {
    const waiter = waitForAssistant ? waitForAssistant(activeId, signal) : null
    let accepted
    try {
      accepted = await send(text, signal)
    } catch (error) {
      if (created || typeof controller.create !== 'function' || !isMissingSession(error)) throw error
      await createSession()
      accepted = await send(text, signal)
    }
    if (waiter) {
      const reply = await waiter
      if (typeof reply === 'string' && reply.trim() !== '') return reply
    }
    return accepted
  }

  return {
    prompt(text, signal) {
      const job = tail.then(() => doPrompt(text, signal), () => doPrompt(text, signal))
      tail = job.catch(() => {})
      return job
    },
    get sessionId() { return activeId }
  }
}
