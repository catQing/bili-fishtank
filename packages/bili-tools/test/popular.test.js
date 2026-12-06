import test from 'node:test'
import assert from 'node:assert/strict'
import { readPopular } from '../src/commands/popular.js'

test('readPopular normalizes the popular list and drops entries without bvid', async () => {
  const fetchImpl = async (url) => {
    assert.match(String(url), /\/x\/web-interface\/popular/)
    return new Response(JSON.stringify({
      code: 0,
      data: {
        list: [
          { bvid: 'BV1', aid: 1, title: 't', desc: 'd', tname: '动画', rcmd_reason: { content: '因为你喜欢' }, owner: { mid: 9, name: 'n' }, duration: 30, pubdate: 100, stat: { view: 5 } },
          { aid: 2, title: 'no bvid' }
        ]
      }
    }), { status: 200 })
  }
  const result = await readPopular({ ps: 10, pn: 1, fetchImpl })
  assert.equal(result.ok, true)
  assert.equal(result.data.videos.length, 1)
  assert.deepEqual(result.data.videos[0], {
    bvid: 'BV1', aid: '1', title: 't', desc: 'd', category: '动画', reason: '因为你喜欢',
    owner: { mid: '9', name: 'n' }, duration: 30, pubdate: 100, view: 5
  })
})

test('readPopular rejects invalid pagination and API failures', async () => {
  await assert.rejects(() => readPopular({ ps: 0 }), (error) => error.code === 'BAD_ARGUMENTS')
  const fetchImpl = async () => new Response(JSON.stringify({ code: -352, message: 'risk' }), { status: 200 })
  await assert.rejects(() => readPopular({ fetchImpl }), (error) => error.code === 'RISK_CONTROL' || error.code === 'POPULAR_FAILED')
})
