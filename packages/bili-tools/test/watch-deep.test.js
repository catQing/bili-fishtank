import test from 'node:test'
import assert from 'node:assert/strict'
import { watchDeep } from '../src/commands/watch-deep.js'

const json = (data) => new Response(JSON.stringify(data), { status: 200, headers: { 'content-type': 'application/json' } })

test('watchDeep 超过 maxDurationSec 时在下载前拒绝（VIDEO_TOO_LONG）', async () => {
  const fetchImpl = async (url) => {
    const u = String(url)
    if (u.includes('/x/web-interface/view')) {
      return json({ code: 0, data: { bvid: 'BV1xx411c7m9', aid: 1, cid: 2, title: 't', desc: 'd', duration: 600, owner: { mid: 1, name: 'u' }, stat: { view: 1, like: 1 } } })
    }
    if (u.includes('/x/player/')) return json({ code: 0, data: { subtitle: { subtitles: [] } } })
    return json({ code: 0, data: {} })
  }
  await assert.rejects(
    () => watchDeep({ bvid: 'BV1xx411c7m9', cookie: 'SESSDATA=x; bili_jct=y', maxDurationSec: 300, fetchImpl }),
    (err) => err?.code === 'VIDEO_TOO_LONG'
  )
})

