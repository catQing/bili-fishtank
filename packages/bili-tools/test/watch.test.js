import test from 'node:test'
import assert from 'node:assert/strict'
import { watchVideo, visionAnalyze } from '../src/commands/watch.js'

const BVID = 'BV1uT1QzbEmM'

function response({ status = 200, payload, text = '' } = {}) {
  return {
    ok: status >= 200 && status < 300,
    status,
    async json() { return payload },
    async text() { return text || JSON.stringify(payload ?? {}) }
  }
}

function fakeFetch(routes) {
  return async (url) => {
    for (const [pattern, handler] of routes) {
      if (String(url).includes(pattern)) return handler(url)
    }
    throw new Error(`unexpected fetch ${url}`)
  }
}

test('watch composes metadata, subtitle, comments, and visual result', async () => {
  const fetchImpl = fakeFetch([
    ['/x/web-interface/view', () => response({ payload: { code: 0, data: { aid: 1, cid: 2, title: '标题', desc: '简介', duration: 100, owner: { mid: 9, name: 'UP' }, stat: { view: 10, like: 3 }, pages: [{}] } } })],
    ['/x/player/v2', () => response({ payload: { code: 0, data: { subtitle: { subtitles: [{ lan: 'ai-zh', lan_doc: '中文', subtitle_url: '//sub.example/a.json' }] } } } })],
    ['sub.example/a.json', () => response({ payload: { body: [{ content: '第一句' }, { content: '第二句' }] } })],
    ['/x/v2/reply', () => response({ payload: { code: 0, data: { replies: [{ content: { message: '好评' }, like: 5, member: { uname: '观众' } }] } } })],
    ['/x/player/playurl', () => response({ payload: { code: 0, data: { dash: { video: [{ id: 64, codecs: 'avc1.640033', baseUrl: 'https://upos.bilivideo.com/a.m4s' }] } } } })]
  ])
  let framed = null
  let analyzed = null
  const result = await watchVideo({
    bvid: BVID,
    cookie: 'SESSDATA=x',
    maxChars: 100,
    commentLimit: 3,
    visual: true,
    fetchImpl,
    extractFramesImpl: ({ videos }) => {
      framed = videos.length
      return { frames: [{ at: 10, base64: 'AAAA' }], dir: '/tmp/nonexistent-watch-dir' }
    },
    visionImpl: async ({ frames }) => {
      analyzed = frames.length
      return { available: true, provider: 'agnes', model: 'agnes-3.0-flash', description: '一个画面', attempts: [] }
    }
  })

  assert.equal(result.ok, true)
  assert.equal(result.data.video.title, '标题')
  assert.equal(result.data.video.owner.name, 'UP')
  assert.equal(result.data.subtitle.available, true)
  assert.equal(result.data.subtitle.text, '第一句\n第二句')
  assert.equal(result.data.comments[0].text, '好评')
  assert.equal(result.data.visual.description, '一个画面')
  assert.equal(framed, 1)
  assert.equal(analyzed, 1)
})

test('watch uses the WBI player endpoint when it provides subtitle URLs', async () => {
  const paths = []
  const fetchImpl = fakeFetch([
    ['/x/web-interface/view', () => response({ payload: { code: 0, data: { aid: 1, cid: 2, title: 't', desc: '', duration: 10 } } })],
    ['/x/web-interface/nav', () => response({ payload: { code: 0, data: { wbi_img: {
      img_url: 'https://i0.hdslb.com/bfs/wbi/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa.png',
      sub_url: 'https://i0.hdslb.com/bfs/wbi/bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb.png'
    } } } })],
    ['/x/player/wbi/v2', (url) => {
      paths.push(String(url))
      return response({ payload: { code: 0, data: { subtitle: { subtitles: [{ lan: 'ai-zh', subtitle_url: '//sub.example/wbi.json' }] } } } })
    }],
    ['sub.example/wbi.json', () => response({ payload: { body: [{ content: 'WBI 字幕' }] } })],
    ['/x/v2/reply', () => response({ payload: { code: 0, data: { replies: [] } } })]
  ])
  const result = await watchVideo({ bvid: BVID, fetchImpl })
  assert.equal(result.data.subtitle.available, true)
  assert.equal(result.data.subtitle.text, 'WBI 字幕')
  assert.equal(paths.length, 1)
  assert.match(paths[0], /wts=/)
  assert.match(paths[0], /w_rid=/)
})

test('watch ignores subtitle entries without a URL', async () => {
  const fetchImpl = fakeFetch([
    ['/x/web-interface/view', () => response({ payload: { code: 0, data: { aid: 1, cid: 2, title: 't', desc: '', duration: 10 } } })],
    ['/x/player/v2', () => response({ payload: { code: 0, data: { subtitle: { subtitles: [
      { lan: 'ai-zh', subtitle_url: '' },
      { lan: 'ai-en', subtitle_url: '//sub.example/a.json' }
    ] } } } })],
    ['sub.example/a.json', () => response({ payload: { body: [{ content: 'fallback subtitle' }] } })],
    ['/x/v2/reply', () => response({ payload: { code: 0, data: { replies: [] } } })]
  ])
  const result = await watchVideo({ bvid: BVID, fetchImpl })
  assert.equal(result.data.subtitle.available, true)
  assert.equal(result.data.subtitle.lang, 'ai-en')
  assert.equal(result.data.subtitle.text, 'fallback subtitle')
})

test('watch truncates subtitles to the requested char budget', async () => {
  const fetchImpl = fakeFetch([
    ['/x/web-interface/view', () => response({ payload: { code: 0, data: { aid: 1, cid: 2, title: 't', desc: '', duration: 10 } } })],
    ['/x/player/v2', () => response({ payload: { code: 0, data: { subtitle: { subtitles: [{ lan: 'ai-zh', subtitle_url: '//sub.example/a.json' }] } } } })],
    ['sub.example/a.json', () => response({ payload: { body: [{ content: '一二三四五' }, { content: '六七八九十' }] } })],
    ['/x/v2/reply', () => response({ payload: { code: 0, data: { replies: [] } } })]
  ])
  const result = await watchVideo({ bvid: BVID, maxChars: 5, commentLimit: 0, fetchImpl })
  assert.equal(result.data.subtitle.available, true)
  assert.equal(result.data.subtitle.text, '一二三四五')
  assert.equal(result.data.subtitle.truncated, true)
  assert.equal(result.data.subtitle.totalChars, 10)
})

test('watch handles a video without subtitles', async () => {
  const fetchImpl = fakeFetch([
    ['/x/web-interface/view', () => response({ payload: { code: 0, data: { aid: 1, cid: 2, title: 't', desc: '', duration: 10 } } })],
    ['/x/player/v2', () => response({ payload: { code: 0, data: { subtitle: { subtitles: [] } } } })],
    ['/x/v2/reply', () => response({ payload: { code: 0, data: { replies: [] } } })]
  ])
  const result = await watchVideo({ bvid: BVID, fetchImpl })
  assert.equal(result.data.subtitle.available, false)
  assert.equal(result.data.subtitle.reason, 'no-subtitle')
  assert.deepEqual(result.data.comments, [])
})

test('vision falls back from GLM rate limit to Agnes 3.0 Flash', async () => {
  const calls = []
  const fetchImpl = async (url, options) => {
    calls.push({ url, model: JSON.parse(options.body).model })
    if (url.includes('bigmodel.cn')) return response({ status: 429, payload: { error: { message: 'rate limited' } } })
    return response({ payload: { choices: [{ message: { content: '画面描述' } }] } })
  }
  const result = await visionAnalyze({
    frames: [{ at: 3, base64: 'AAAA' }],
    env: { ZHIPU_API_KEY: 'z', AGNES_API_KEY: 'a', AGNES_BASE_URL: 'https://agnes.test/v1' },
    fetchImpl
  })
  assert.equal(result.available, true)
  assert.equal(result.provider, 'agnes')
  assert.equal(result.model, 'agnes-3.0-flash')
  assert.equal(result.description, '画面描述')
  assert.equal(calls[0].url.includes('bigmodel.cn'), true)
  assert.equal(calls[1].url, 'https://agnes.test/v1/chat/completions')
})

test('vision caps Agnes 3.0 Flash at five images per request', async () => {
  const frames = Array.from({ length: 6 }, (_, index) => ({ at: index + 1, base64: 'AAAA' }))
  let imageCount = 0
  const fetchImpl = async (url, options) => {
    if (url.includes('bigmodel.cn')) return response({ status: 429, payload: {} })
    const body = JSON.parse(options.body)
    imageCount = body.messages[0].content.filter((part) => part.type === 'image_url').length
    return response({ payload: { choices: [{ message: { content: 'ok' } }] } })
  }
  const result = await visionAnalyze({
    frames,
    env: { ZHIPU_API_KEY: 'z', AGNES_API_KEY: 'a', AGNES_BASE_URL: 'https://agnes.test/v1' },
    fetchImpl
  })
  assert.equal(result.available, true)
  assert.equal(result.model, 'agnes-3.0-flash')
  assert.equal(imageCount, 5)
  assert.equal(result.frameCount, 5)
})

test('vision falls back to Agnes 2.5 Flash when 3.0 fails', async () => {
  let calls = 0
  const fetchImpl = async (url) => {
    calls += 1
    if (url.includes('bigmodel.cn')) return response({ status: 429, payload: {} })
    if (calls === 2) return response({ status: 500, text: 'boom' })
    return response({ payload: { choices: [{ message: { content: '2.5 描述' } }] } })
  }
  const result = await visionAnalyze({
    frames: [{ at: 3, base64: 'AAAA' }],
    env: { ZHIPU_API_KEY: 'z', AGNES_API_KEY: 'a', AGNES_BASE_URL: 'https://agnes.test/v1' },
    fetchImpl
  })
  assert.equal(result.available, true)
  assert.equal(result.model, 'agnes-2.5-flash')
})

test('vision reports unavailability when every provider fails', async () => {
  const fetchImpl = async () => response({ status: 429, payload: {} })
  const result = await visionAnalyze({
    frames: [{ at: 3, base64: 'AAAA' }],
    env: { ZHIPU_API_KEY: 'z', AGNES_API_KEY: 'a', AGNES_BASE_URL: 'https://agnes.test/v1' },
    fetchImpl
  })
  assert.equal(result.available, false)
  assert.equal(result.attempts.length, 3)
})
