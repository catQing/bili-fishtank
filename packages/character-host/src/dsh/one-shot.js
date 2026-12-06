function finishError(reason, timedOut) {
  if (reason?.kind === 'aborted') return new Error(timedOut ? 'one-shot timed out' : 'one-shot aborted')
  const detail = reason?.failure?.message ?? reason?.kind ?? 'unknown'
  return new Error(`one-shot failed: ${detail}`)
}

export function createOneShot({ llm, provider, model, maxTokens = 4096, timeoutMs = 60000 } = {}) {
  if (!llm || typeof llm.stream !== 'function') {
    return async () => { throw new Error('LLM service unavailable') }
  }
  if (!provider || !model) {
    return async () => { throw new Error('one-shot model is not configured') }
  }

  return async function oneShot({ system = '', prompt = '', signal } = {}) {
    const controller = new AbortController()
    let timedOut = false
    const timer = setTimeout(() => {
      timedOut = true
      controller.abort()
    }, timeoutMs)
    const abort = () => controller.abort()
    if (signal) {
      if (signal.aborted) controller.abort()
      else signal.addEventListener?.('abort', abort, { once: true })
    }

    const request = {
      provider,
      model,
      messages: [{ role: 'user', content: [{ type: 'text', text: String(prompt ?? '') }] }],
      maxTokens,
      signal: controller.signal
    }
    if (String(system).trim() !== '') request.system = String(system)

    let text = ''
    let blockText = ''
    try {
      for await (const chunk of llm.stream(request)) {
        if (chunk?.type === 'text-delta' && typeof chunk.text === 'string') {
          text += chunk.text
        } else if (chunk?.type === 'block-end' && chunk.block?.type === 'text' && typeof chunk.block.text === 'string') {
          blockText += chunk.block.text
        } else if (chunk?.type === 'finish' && chunk.reason?.kind !== 'stop') {
          throw finishError(chunk.reason, timedOut)
        }
      }
    } finally {
      clearTimeout(timer)
      signal?.removeEventListener?.('abort', abort)
    }
    const value = (text || blockText).trim()
    const fence = /^```(?:json|text)?\s*([\s\S]*?)\s*```$/i.exec(value)
    return fence ? fence[1].trim() : value
  }
}
