import { hashUid, newId, toIso } from '@fishtank/shared'

export function normalizeComment(raw, { oid, bvid, type = 1, traceId }) {
  const rpid = String(raw.rpid_str ?? raw.rpid)
  const mid = String(raw.mid ?? raw.member?.mid ?? '0')
  const text = String(raw.content?.message ?? '').trim()
  return {
    schemaVersion: 1,
    eventId: newId('evt'),
    type: 'comment.received',
    source: 'bilibili',
    occurredAt: toIso(raw.ctime),
    receivedAt: toIso(Math.floor(Date.now() / 1000)),
    actor: { uid: mid, nameHash: hashUid(mid) },
    target: {
      kind: bvid ? 'video' : 'dynamic',
      oid: String(oid),
      ...(bvid ? { bvid } : {}),
      root: String(raw.root ?? 0),
      parent: String(raw.parent ?? 0),
      type
    },
    payload: {
      rpid,
      text,
      likes: Number(raw.like ?? 0),
      ctime: Number(raw.ctime ?? 0)
    },
    dedupeKey: `bilibili:comment:${oid}:${rpid}`,
    traceId,
    rawRef: null
  }
}
