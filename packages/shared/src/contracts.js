import { z } from 'zod'

// ApiResult 的 code 语义随分支不同：成功时是 B 站数字 code，失败时是字符串错误码。
export const ApiOkSchema = z.object({
  ok: z.literal(true),
  code: z.number().int(),
  message: z.string().default('OK'),
  requestId: z.string().min(1),
  // 缺失键会以 undefined 传入；字段级 refine 保证 data 必须存在，同时不破坏 discriminatedUnion。
  data: z.unknown().refine((value) => value !== undefined, { message: 'data is required' }),
  rawRef: z.string().optional()
})

export const ApiErrorSchema = z.object({
  ok: z.literal(false),
  code: z.string().min(1),
  message: z.string(),
  retryable: z.boolean().default(false),
  requestId: z.string().min(1),
  details: z.record(z.unknown()).nullish()
})

export const ApiResultSchema = z.discriminatedUnion('ok', [ApiOkSchema, ApiErrorSchema])
