import test from 'node:test'
import assert from 'node:assert/strict'
import { Writable } from 'node:stream'
import { startQrLogin, pollQrLogin, renderQrToTerminal } from '../src/commands/qr-login.js'

const successResponse = () => new Response(JSON.stringify({
  code: 0,
  data: { code: 0, message: '登录成功' }
}), {
  status: 200,
  headers: [
    ['set-cookie', 'SESSDATA=sess_1; Path=/'],
    ['set-cookie', 'bili_jct=jct_1; Path=/'],
    ['set-cookie', 'DedeUserID=10001; Path=/']
  ]
})

const pollPayload = (code, message = '') => new Response(JSON.stringify({
  code: 0,
  data: { code, message }
}), { status: 200 })

test('startQrLogin returns url and qrcode_key', async () => {
  const fetchImpl = async () => new Response(JSON.stringify({
    code: 0,
    data: { url: 'https://example.com/qr', qrcode_key: 'key_1' }
  }), { status: 200 })
  const result = await startQrLogin({ fetchImpl })
  assert.equal(result.qrcodeKey, 'key_1')
  assert.equal(result.url, 'https://example.com/qr')
})

test('startQrLogin wraps an API failure as QR_GENERATE_FAILED', async () => {
  const fetchImpl = async () => new Response(JSON.stringify({
    code: -101,
    message: '账号未登录'
  }), { status: 200 })
  await assert.rejects(
    () => startQrLogin({ fetchImpl }),
    (error) => error.code === 'QR_GENERATE_FAILED'
  )
})

test('pollQrLogin returns cookies on success', async () => {
  const fetchImpl = async () => successResponse()
  const result = await pollQrLogin({ qrcodeKey: 'key_1', fetchImpl, timeoutMs: 200, intervalMs: 1 })
  assert.equal(result.done, true)
  assert.equal(result.reason, 'success')
  assert.equal(result.cookies.SESSDATA, 'sess_1')
  assert.equal(result.cookies.bili_jct, 'jct_1')
})

test('pollQrLogin preserves cookie values containing =', async () => {
  const fetchImpl = async () => new Response(JSON.stringify({
    code: 0,
    data: { code: 0, message: '登录成功' }
  }), {
    status: 200,
    headers: [
      ['set-cookie', 'SESSDATA=sess==; Path=/'],
      ['set-cookie', 'bili_jct=jct=1; Path=/']
    ]
  })
  const result = await pollQrLogin({ qrcodeKey: 'key_1', fetchImpl, timeoutMs: 200, intervalMs: 1 })
  assert.equal(result.done, true)
  assert.equal(result.cookies.SESSDATA, 'sess==')
  assert.equal(result.cookies.bili_jct, 'jct=1')
})

test('pollQrLogin reports no-cookies when required cookies are missing', async () => {
  const fetchImpl = async () => pollPayload(0, '登录成功')
  const result = await pollQrLogin({ qrcodeKey: 'key_1', fetchImpl, timeoutMs: 200, intervalMs: 1 })
  assert.equal(result.done, false)
  assert.equal(result.expired, false)
  assert.equal(result.reason, 'no-cookies')
  assert.equal(result.payload.data.code, 0)
})

test('pollQrLogin reports an expired QR code', async () => {
  const fetchImpl = async () => pollPayload(86038, '二维码已失效')
  const result = await pollQrLogin({ qrcodeKey: 'key_1', fetchImpl, timeoutMs: 200, intervalMs: 1 })
  assert.equal(result.done, false)
  assert.equal(result.expired, true)
  assert.equal(result.reason, 'expired')
})

test('pollQrLogin keeps polling after a scanned-but-unconfirmed code', async () => {
  let calls = 0
  const fetchImpl = async () => {
    calls += 1
    return calls === 1 ? pollPayload(86090, '已扫码待确认') : successResponse()
  }
  const result = await pollQrLogin({ qrcodeKey: 'key_1', fetchImpl, timeoutMs: 200, intervalMs: 1 })
  assert.equal(calls, 2)
  assert.equal(result.done, true)
})

test('pollQrLogin retries after a transient network error', async () => {
  let calls = 0
  const fetchImpl = async () => {
    calls += 1
    if (calls === 1) throw new Error('temporary network error')
    return successResponse()
  }
  const result = await pollQrLogin({ qrcodeKey: 'key_1', fetchImpl, timeoutMs: 200, intervalMs: 1 })
  assert.equal(result.done, true)
  assert.equal(result.cookies.SESSDATA, 'sess_1')
})

test('pollQrLogin retries after an aborted request before the deadline', async () => {
  let calls = 0
  const fetchImpl = (url, init) => {
    assert.ok(init.signal instanceof AbortSignal)
    calls += 1
    if (calls === 1) {
      return new Promise((resolve, reject) => {
        const abort = () => reject(new DOMException('This operation was aborted', 'AbortError'))
        const timer = setTimeout(abort, 5)
        init.signal.addEventListener('abort', () => {
          clearTimeout(timer)
          abort()
        }, { once: true })
      })
    }
    return Promise.resolve(successResponse())
  }
  const started = Date.now()
  const result = await pollQrLogin({ qrcodeKey: 'key_1', fetchImpl, timeoutMs: 500, intervalMs: 1 })
  assert.equal(calls, 2)
  assert.equal(result.done, true)
  assert.equal(result.reason, 'success')
  assert.ok(Date.now() - started < 500)
})

test('pollQrLogin times out without hanging when every request stalls', { timeout: 1000 }, async () => {
  let calls = 0
  const fetchImpl = (url, init) => {
    assert.ok(init.signal instanceof AbortSignal)
    calls += 1
    return new Promise((resolve, reject) => {
      const onAbort = () => reject(new DOMException('This operation was aborted', 'AbortError'))
      if (init.signal.aborted) onAbort()
      else init.signal.addEventListener('abort', onAbort, { once: true })
    })
  }
  const started = Date.now()
  const result = await pollQrLogin({ qrcodeKey: 'key_1', fetchImpl, timeoutMs: 50, intervalMs: 1 })
  const elapsed = Date.now() - started
  assert.equal(calls, 1)
  assert.equal(result.done, false)
  assert.equal(result.timedOut, true)
  assert.equal(result.expired, false)
  assert.ok(elapsed < 1000, `pollQrLogin took ${elapsed}ms`)
})

test('pollQrLogin maps HTTP 412 to a retryable risk error', async () => {
  const fetchImpl = async () => new Response('blocked', { status: 412 })
  await assert.rejects(
    () => pollQrLogin({ qrcodeKey: 'key_1', fetchImpl, timeoutMs: 200, intervalMs: 1 }),
    (error) => error.code === 'RISK_CONTROL' && error.retryable === true
  )
})

for (const code of [-412, -509, -352]) {
  test(`pollQrLogin maps HTTP 200 top-level risk code ${code} to RISK_CONTROL`, async () => {
    const fetchImpl = async () => new Response(JSON.stringify({
      code,
      message: 'risk'
    }), { status: 200 })
    await assert.rejects(
      () => pollQrLogin({ qrcodeKey: 'key_1', fetchImpl, timeoutMs: 200, intervalMs: 1 }),
      (error) => error.code === 'RISK_CONTROL' && error.retryable === true
    )
  })
}

test('pollQrLogin retries a retryable 5xx error then succeeds', async () => {
  let calls = 0
  const fetchImpl = async () => {
    calls += 1
    return calls === 1 ? new Response('boom', { status: 500 }) : successResponse()
  }
  const result = await pollQrLogin({ qrcodeKey: 'key_1', fetchImpl, timeoutMs: 200, intervalMs: 1 })
  assert.equal(calls, 2)
  assert.equal(result.done, true)
})

test('pollQrLogin throws a non-retryable HTTP error', async () => {
  const fetchImpl = async () => new Response('not found', { status: 404 })
  await assert.rejects(
    () => pollQrLogin({ qrcodeKey: 'key_1', fetchImpl, timeoutMs: 200, intervalMs: 1 }),
    (error) => error.code === 'HTTP_ERROR' && error.retryable === false
  )
})

test('pollQrLogin maps a non-JSON response to NON_JSON', async () => {
  const fetchImpl = async () => new Response('<html>nope</html>', { status: 200 })
  await assert.rejects(
    () => pollQrLogin({ qrcodeKey: 'key_1', fetchImpl, timeoutMs: 200, intervalMs: 1 }),
    (error) => error.code === 'NON_JSON' && error.retryable === false
  )
})

test('pollQrLogin rejects an empty qrcodeKey with BAD_ARGUMENTS', async () => {
  let calls = 0
  const fetchImpl = async () => {
    calls += 1
    return successResponse()
  }
  await assert.rejects(
    () => pollQrLogin({ qrcodeKey: '', fetchImpl, timeoutMs: 200, intervalMs: 1 }),
    (error) => error.code === 'BAD_ARGUMENTS'
  )
  assert.equal(calls, 0)
})

test('pollQrLogin rejects a non-string qrcodeKey with BAD_ARGUMENTS', async () => {
  let calls = 0
  const fetchImpl = async () => {
    calls += 1
    return successResponse()
  }
  await assert.rejects(
    () => pollQrLogin({ qrcodeKey: null, fetchImpl, timeoutMs: 200, intervalMs: 1 }),
    (error) => error.code === 'BAD_ARGUMENTS'
  )
  assert.equal(calls, 0)
})

test('pollQrLogin returns timedOut without a request when timeoutMs is not positive', async () => {
  let calls = 0
  const fetchImpl = async () => {
    calls += 1
    return successResponse()
  }
  const result = await pollQrLogin({ qrcodeKey: 'key_1', fetchImpl, timeoutMs: 0, intervalMs: 1 })
  assert.equal(calls, 0)
  assert.equal(result.done, false)
  assert.equal(result.expired, false)
  assert.equal(result.timedOut, true)
  assert.equal(result.reason, 'timeout')
  assert.equal(result.lastCode, null)
  assert.equal(result.error, null)
})

test('pollQrLogin reports a timeout while waiting for confirmation', async () => {
  const fetchImpl = async () => pollPayload(86101, '未扫码')
  const result = await pollQrLogin({ qrcodeKey: 'key_1', fetchImpl, timeoutMs: 30, intervalMs: 1 })
  assert.equal(result.done, false)
  assert.equal(result.expired, false)
  assert.equal(result.timedOut, true)
  assert.equal(result.reason, 'timeout')
  assert.equal(result.lastCode, 86101)
  assert.equal(result.error, null)
})

test('pollQrLogin throws when the caller signal is already aborted', async () => {
  let calls = 0
  const controller = new AbortController()
  controller.abort()
  const fetchImpl = async () => {
    calls += 1
    return successResponse()
  }
  await assert.rejects(
    () => pollQrLogin({
      qrcodeKey: 'key_1',
      fetchImpl,
      signal: controller.signal,
      timeoutMs: 200,
      intervalMs: 1
    }),
    (error) => error.name === 'AbortError'
  )
  assert.equal(calls, 0)
})

test('pollQrLogin aborts promptly when the caller signal aborts in flight', async () => {
  const controller = new AbortController()
  const fetchImpl = (url, init) => {
    assert.ok(init.signal instanceof AbortSignal)
    return new Promise((resolve, reject) => {
      const onAbort = () => reject(init.signal.reason ?? new DOMException('Aborted', 'AbortError'))
      if (init.signal.aborted) onAbort()
      else init.signal.addEventListener('abort', onAbort, { once: true })
    })
  }
  setTimeout(() => controller.abort(), 5)
  await assert.rejects(
    () => pollQrLogin({
      qrcodeKey: 'key_1',
      fetchImpl,
      signal: controller.signal,
      timeoutMs: 5000,
      intervalMs: 1
    }),
    (error) => error.name === 'AbortError'
  )
})

test('renderQrToTerminal writes QR block characters to the stream', async () => {
  let output = ''
  const stream = {
    write: (chunk, callback) => {
      output += chunk
      callback()
      return true
    }
  }
  await renderQrToTerminal('https://example.com/qr', stream)
  assert.match(output, /[█▀▄]/)
})

test('renderQrToTerminal rejects an empty url with QR_RENDER_FAILED', async () => {
  await assert.rejects(
    () => renderQrToTerminal('', { write() {} }),
    (error) => error.code === 'QR_RENDER_FAILED'
  )
})

test('renderQrToTerminal wraps QR generation failures', async () => {
  await assert.rejects(
    () => renderQrToTerminal('a'.repeat(10_000), { write() {} }),
    (error) => error.code === 'QR_RENDER_FAILED' && error.cause instanceof Error
  )
})

test('renderQrToTerminal wraps stream write errors', async () => {
  const stream = { write() { throw new Error('EPIPE') } }
  await assert.rejects(
    () => renderQrToTerminal('https://example.com/qr', stream),
    (error) => error.code === 'QR_RENDER_FAILED' && error.cause?.message === 'EPIPE'
  )
})

test('renderQrToTerminal wraps asynchronous stream errors', async () => {
  const stream = new Writable({
    write(chunk, encoding, callback) {
      setImmediate(() => callback(new Error('async EPIPE')))
    }
  })
  await assert.rejects(
    () => renderQrToTerminal('https://example.com/qr', stream),
    (error) => error.code === 'QR_RENDER_FAILED' && error.cause?.message === 'async EPIPE'
  )
})
