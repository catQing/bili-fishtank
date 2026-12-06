import crypto from 'node:crypto'
import WebSocket from 'ws'
import { HttpsProxyAgent } from 'https-proxy-agent'
import { getProxyForUrl } from 'proxy-from-env'
import { PATH, numberField, bytesField, message, encodeFrame, decodeFrame, decodeNotify } from './dm-push-protocol.js'

const WS_URL = 'wss://broadcast.chat.bilibili.com:7826/sub'

export function createDmPush({
  cookie,
  selfUid,
  ownerUid,
  onNotify = () => {},
  onReady = () => {},
  onStatus = () => {},
  logger = () => {},
  heartbeatMs = 20000,
  handshakeMs = 12000,
  retryBaseMs = 1000,
  retryMaxMs = 60000,
  random = Math.random
} = {}) {
  if (!/^[1-9]\d{0,19}$/.test(String(selfUid)) || !/^[1-9]\d{0,19}$/.test(String(ownerUid))) {
    throw new Error('长连接需要 selfUid 和 ownerUid')
  }
  let ws = null
  let stopped = true
  let generation = 0
  let sequence = 1
  let missed = 0
  let failures = 0
  let retryTimer = null
  let heartbeatTimer = null
  let handshakeTimer = null
  let authSequence = null
  let subscribeSequence = null
  const seen = new Set()
  const guid = crypto.randomUUID()
  const status = {
    transport: 'websocket',
    phase: 'idle',
    connected: false,
    authenticated: false,
    subscribed: false,
    notifications: 0,
    ownerNotifications: 0,
    heartbeats: 0,
    reconnects: 0,
    lastError: null
  }

  function publish(update) {
    Object.assign(status, update, { at: new Date().toISOString() })
    try { onStatus({ ...status }) } catch {}
  }

  function proxyAgent() {
    const proxy = getProxyForUrl(WS_URL)
    return proxy && /^https?:$/.test(new URL(proxy).protocol) ? new HttpsProxyAgent(proxy) : undefined
  }

  function clearTimers() {
    clearTimeout(handshakeTimer)
    clearInterval(heartbeatTimer)
    handshakeTimer = null
    heartbeatTimer = null
  }

  function retry(reason) {
    if (stopped || retryTimer) return
    const delay = Math.min(retryMaxMs, Math.round(Math.min(retryMaxMs, retryBaseMs * 2 ** Math.min(failures++, 10)) * (1 + random() * 0.2)))
    publish({ phase: 'reconnecting', connected: false, authenticated: false, subscribed: false, lastError: reason, retryInMs: delay, reconnects: status.reconnects + 1 })
    retryTimer = setTimeout(() => {
      retryTimer = null
      connect()
    }, delay)
  }

  function send(target, type, body) {
    const id = String(sequence++)
    ws.send(encodeFrame(id, target, type, body))
    return id
  }

  function disconnect(reason) {
    publish({ lastError: reason })
    try { ws?.terminate() } catch {}
  }

  function block(reason) {
    clearTimers()
    clearTimeout(retryTimer)
    retryTimer = null
    publish({ phase: 'blocked', connected: false, authenticated: false, subscribed: false, lastError: reason })
    try { ws?.terminate() } catch {}
    logger(`[character-host] 私信长连接停止: ${reason}`)
  }

  function receive(data) {
    try {
      const frame = decodeFrame(data)
      if (frame.status !== 0) return block(`server-status-${frame.status}`)
      if (frame.isAck) {
        send(PATH.ack, 'MessageAckReq', message(
          numberField(1, frame.messageId),
          bytesField(2, frame.ackOrigin),
          bytesField(3, frame.target),
          numberField(4, frame.msgType)
        ))
      }
      if (frame.target === PATH.auth && frame.sequence === authSequence && !status.authenticated) {
        publish({ authenticated: true, phase: 'subscribing' })
        subscribeSequence = send(PATH.subscribe, 'TargetPath', bytesField(1, PATH.notify))
        return
      }
      if (frame.target === PATH.subscribe && frame.sequence === subscribeSequence && status.authenticated && !status.subscribed) {
        clearTimeout(handshakeTimer)
        handshakeTimer = null
        publish({ subscribed: true, phase: 'ready', lastError: null })
        heartbeatTimer = setInterval(() => {
          if (++missed > 3) return disconnect('heartbeat-timeout')
          try { send(PATH.heartbeat, 'HeartbeatResp') } catch { disconnect('heartbeat-send-failed') }
        }, heartbeatMs)
        try { onReady() } catch {}
        return
      }
      if (frame.target === PATH.heartbeat) {
        missed = 0
        failures = 0
        publish({ heartbeats: status.heartbeats + 1 })
        return
      }
      if (frame.target === PATH.notify || frame.type.endsWith('.NotifyRsp')) {
        if (!status.subscribed) return
        const hint = decodeNotify(frame.body)
        if (hint.uid !== '0' && hint.uid !== String(selfUid)) return block('recipient-mismatch')
        if (hint.command === 2) return block('server-kick-out')
        if (hint.command !== 1) return
        const key = frame.messageId !== '0'
          ? `frame:${frame.messageId}`
          : hint.messageKey !== '0'
            ? `message:${hint.messageKey}`
            : hint.sequence !== '0' ? `sequence:${hint.sequence}` : null
        if (key && seen.has(key)) return
        if (key) {
          seen.add(key)
          if (seen.size > 256) seen.delete(seen.values().next().value)
        }
        const related = hint.talkers.length === 0 || hint.talkers.includes(String(ownerUid))
        publish({
          notifications: status.notifications + 1,
          ownerNotifications: status.ownerNotifications + Number(related),
          lastNotificationAt: new Date().toISOString()
        })
        if (related) {
          try { onNotify({ frameId: frame.messageId, sequence: hint.sequence }) } catch {}
        }
      }
    } catch {
      disconnect('invalid-protocol-frame')
    }
  }

  function connect() {
    if (stopped) return
    const current = ++generation
    sequence = 1
    missed = 0
    publish({ phase: 'connecting', connected: false, authenticated: false, subscribed: false, lastError: null })
    let socket
    try {
      const agent = proxyAgent()
      socket = new WebSocket(WS_URL, 'proto', {
        headers: {
          Cookie: cookie,
          Origin: 'https://message.bilibili.com',
          'User-Agent': 'Mozilla/5.0'
        },
        ...(agent ? { agent } : {}),
        handshakeTimeout: handshakeMs,
        maxPayload: 1024 * 1024
      })
    } catch {
      retry('connect-failed')
      return
    }
    ws = socket
    const live = () => !stopped && generation === current
    handshakeTimer = setTimeout(() => { if (live()) disconnect('handshake-timeout') }, handshakeMs)
    socket.on('open', () => {
      if (!live()) return
      publish({ connected: true, phase: 'authenticating' })
      try {
        authSequence = send(PATH.auth, 'AuthReq', bytesField(1, guid))
      } catch {
        disconnect('auth-send-failed')
      }
    })
    socket.on('message', (data) => { if (live()) receive(data) })
    socket.on('unexpected-response', (_request, response) => {
      response.resume()
      if (!live()) return
      if ([401, 403].includes(response.statusCode)) block(`http-auth-${response.statusCode}`)
      else disconnect(`http-status-${response.statusCode}`)
    })
    socket.on('error', (error) => {
      if (live()) publish({ lastError: String(error?.code ?? 'socket-error').slice(0, 80) })
    })
    socket.on('close', () => {
      if (!live()) return
      clearTimers()
      publish({ connected: false, authenticated: false, subscribed: false })
      if (status.phase !== 'blocked' && !stopped) retry(status.lastError || 'connection-closed')
    })
  }

  return {
    status: () => ({ ...status }),
    start() {
      if (!stopped) return
      stopped = false
      connect()
    },
    async stop() {
      if (stopped) return
      stopped = true
      generation += 1
      clearTimers()
      clearTimeout(retryTimer)
      retryTimer = null
      const socket = ws
      ws = null
      if (socket && socket.readyState !== WebSocket.CLOSED) {
        await new Promise((resolve) => {
          const timer = setTimeout(() => { try { socket.terminate() } catch {} resolve() }, 1000)
          socket.once('close', () => { clearTimeout(timer); resolve() })
          try { socket.close() } catch { clearTimeout(timer); resolve() }
        })
      }
      publish({ phase: 'stopped', connected: false, authenticated: false, subscribed: false })
    }
  }
}
