import { z } from 'zod'

export const EventTypeSchema = z.enum([
  'comment.received',
  'comment.sent',
  'comment.failed',
  'dm.received',
  'dm.sent',
  'dm.failed',
  'mention.received',
  'dynamic.received',
  'dynamic.sent',
  'video.read',
  'profile.observed',
  'quota.changed',
  'risk.detected'
])

export const EVENT_TYPES = EventTypeSchema.options

export const EventEnvelopeSchema = z.object({
  schemaVersion: z.literal(1),
  eventId: z.string().min(1),
  type: EventTypeSchema,
  source: z.literal('bilibili'),
  occurredAt: z.string().datetime({ offset: true }),
  receivedAt: z.string().datetime({ offset: true }),
  actor: z.object({
    uid: z.string().min(1),
    nameHash: z.string().optional()
  }),
  target: z.object({
    kind: z.enum(['video', 'dynamic', 'dm', 'user', 'live']),
    oid: z.string().min(1),
    bvid: z.string().regex(/^BV[0-9A-Za-z]{10}$/).optional(),
    root: z.string().optional(),
    parent: z.string().optional(),
    type: z.number().int().optional()
  }),
  payload: z.record(z.unknown()),
  dedupeKey: z.string().min(1),
  traceId: z.string().min(1),
  rawRef: z.string().nullish()
}).refine((event) => Date.parse(event.receivedAt) >= Date.parse(event.occurredAt), {
  message: 'receivedAt must not be earlier than occurredAt',
  path: ['receivedAt']
})
