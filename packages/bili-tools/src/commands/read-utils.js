import { requestJson } from '../http-client.js'
import { normalizeComment } from '../normalize.js'

export async function requestWithRequestId(params, requestId) {
  try {
    return await requestJson(params)
  } catch (error) {
    if (error && typeof error === 'object' && !error.requestId) {
      error.requestId = requestId
    }
    throw error
  }
}

export function normalizeReplies(replies, options) {
  const events = []
  let skipped = 0
  for (const raw of replies) {
    try {
      events.push(normalizeComment(raw, options))
    } catch (error) {
      if (error?.code !== 'BAD_COMMENT') throw error
      skipped += 1
    }
  }
  return { events, skipped }
}
