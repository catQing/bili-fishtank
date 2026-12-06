import { z } from 'zod'

export const ApiOkSchema = z.object({
  ok: z.literal(true),
  code: z.number().int(),
  message: z.string().default('OK'),
  requestId: z.string().min(1),
  data: z.unknown(),
  rawRef: z.string().optional()
})

export const ApiErrorSchema = z.object({
  ok: z.literal(false),
  code: z.string().min(1),
  message: z.string(),
  retryable: z.boolean().default(false),
  requestId: z.string().min(1),
  details: z.record(z.unknown()).optional()
})

export const ApiResultSchema = z.discriminatedUnion('ok', [ApiOkSchema, ApiErrorSchema])
