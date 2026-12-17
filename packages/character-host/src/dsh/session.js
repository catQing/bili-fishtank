import crypto from 'node:crypto'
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

export function createDshSession({ controller, sessionId = 'her', onSessionId, cwd, workspaceController, waitForAssistant, agentPreset, workspaceTitle } = {}) {
  let activeId = sessionId
  let created = false
  let tail = Promise.resolve()
  const inputFor = (text, requestId) => ({
    sessionId: activeId,
    mode: 'queue',
    requestId,
    content: [{ type: 'text', text }]
  })

  async function sendOnce(text, effectiveSignal, apiSignal, content, requestId) {
    if (controller.prompt.length >= 3) {
      return controller.prompt(content, 'queue', apiSignal, requestId)
    }
    try {
      return await controller.prompt(inputFor(text, requestId), apiSignal)
    } catch (error) {
      if (/throwIfAborted/i.test(String(error?.message ?? error))) {
        // The host expected an options object. Retry once with that shape;
        // this failure happens before the prompt is admitted.
        return controller.prompt(inputFor(text, requestId), { signal: effectiveSignal })
      }
      throw error
    }
  }

  async function send(text, signal) {
    const effectiveSignal = signal && typeof signal.throwIfAborted === 'function'
      ? signal
      : AbortSignal.timeout(60000)
    const apiSignal = signalForApi(effectiveSignal)
    const content = [{ type: 'text', text }]
    const requestId = crypto.randomUUID()
    // A freshly created agent can reject the first followup while its scope is
    // still materializing. Retrying is safe: "prompt rejected" means no admission.
    for (let attempt = 0; attempt < 4; attempt += 1) {
      try {
        return await sendOnce(text, effectiveSignal, apiSignal, content, requestId)
      } catch (error) {
        const value = String(error?.message ?? error)
        if (attempt === 3 || !/prompt rejected|agent-busy|session\/agent-busy/i.test(value)) throw error
        await new Promise((resolve) => setTimeout(resolve, 1000 * (attempt + 1)))
      }
    }
  }

  async function createSession() {
    let workspaceId
    if (cwd && typeof workspaceController?.create === 'function') {
      try {
        fs.mkdirSync(cwd, { recursive: true })
        const resolved = await workspaceController.create({ path: cwd })
        workspaceId = resolved?.workspace?.workspaceId
        if (workspaceId && workspaceTitle && typeof workspaceController.rename === 'function') {
          try { await workspaceController.rename({ workspaceId, title: workspaceTitle }) } catch {}
        }
      } catch {}
    }
    const preset = agentPreset ? { agentPreset } : {}
    const request = workspaceId
      ? { sessionId: activeId, workspaceId, ...preset }
      : { sessionId: activeId, ...(cwd ? { cwd } : {}), ...preset }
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
      if (reply && typeof reply === 'object' && reply.error) {
        const error = new Error(`turn error: ${reply.error}`)
        error.code = reply.code ?? 'TURN_ERROR'
        throw error
      }
      if (typeof reply === 'string' && reply.trim() !== '') return reply
      if (reply === null && !(typeof accepted === 'string' && accepted.trim() !== '')) {
        throw Object.assign(new Error('assistant timeout'), { code: 'ASSISTANT_TIMEOUT' })
      }
    }
    return accepted
  }

  async function doPromptWithRetry(text, signal) {
    let lastError = null
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        return await doPrompt(text, signal)
      } catch (error) {
        lastError = error
        const message = String(error?.message ?? error)
        const retryable = /turn error|PI_AI_ERROR|Incomplete JSON|ASSISTANT_TIMEOUT/i.test(message)
        if (attempt >= 1 || !retryable) throw error
        await new Promise((resolve) => setTimeout(resolve, 1500))
      }
    }
    throw lastError
  }

  return {
    prompt(text, signal) {
      const job = tail.then(() => doPromptWithRetry(text, signal), () => doPromptWithRetry(text, signal))
      tail = job.catch(() => {})
      return job
    },
    get sessionId() { return activeId }
  }
}
