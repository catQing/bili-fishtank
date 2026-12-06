import { BiliError } from '@fishtank/shared'

const RISK_CODES = new Set([-352, -412, -799, -509, -10403, 10031])

export function throwIfRisk(payload) {
  if (payload && RISK_CODES.has(Number(payload.code))) {
    throw new BiliError('RISK_CONTROL', `B站风控 code=${payload.code} ${payload.message ?? ''}`, {
      retryable: true,
      details: { code: payload.code }
    })
  }
}
