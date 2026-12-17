import os from 'node:os'
import path from 'node:path'

export const DSH_HOME = process.env.DSH_HOME || path.join(os.homedir(), '.dsh')
export const HOST_DIR = process.env.FISHTANK_HOME || path.join(DSH_HOME, 'whale-bili')
export const paths = {
  config: path.join(HOST_DIR, 'config.json'),
  persona: path.join(HOST_DIR, 'persona.md'),
  work: path.join(HOST_DIR, 'YueXi'),
  comments: path.join(HOST_DIR, 'YueXi-comments'),
  log: path.join(HOST_DIR, 'logs', 'all.log'),
  life: path.join(HOST_DIR, 'state', 'life.json'),
  users: path.join(HOST_DIR, 'users'),
  events: path.join(HOST_DIR, 'events', 'events.jsonl'),
  inbox: path.join(HOST_DIR, 'queues', 'inbox.jsonl'),
  outbox: path.join(HOST_DIR, 'queues', 'outbox.jsonl'),
  gopeedHooks: path.join(HOST_DIR, 'queues', 'gopeed-hooks.jsonl'),
  media: path.join(HOST_DIR, 'media'),
  memories: path.join(HOST_DIR, 'memory', 'memories.json'),
  vectors: path.join(HOST_DIR, 'vectors'),
  memes: path.join(HOST_DIR, 'memes', 'memes.json'),
  yuexiMemes: path.join(HOST_DIR, 'memes', 'yueximeme.db'),
  diaryPublic: path.join(HOST_DIR, 'diary', 'public.md'),
  diaryPrivate: path.join(HOST_DIR, 'diary', 'private.md')
}
