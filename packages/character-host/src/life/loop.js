import { parseLifeToolDecision } from './protocol.js'

/**
 * 一次唤醒里的工具循环（P1）。
 * ask(prompt) 返回模型原文；buildPrompt({observations, step}) 拼处境；executeTool(name,args) 调工具。
 * 模型每次回一个 JSON：调工具 或 idle（结束）。
 */
export async function runLifeTurn({ ask, buildPrompt, executeTool, maxSteps = 3 } = {}) {
  if (typeof ask !== 'function' || typeof buildPrompt !== 'function' || typeof executeTool !== 'function') {
    return { ok: false, reason: 'bad-wiring', steps: [], observations: [] }
  }
  const steps = []
  const observations = []
  const limit = Math.max(1, Number(maxSteps) || 3)
  for (let step = 0; step < limit; step += 1) {
    const prompt = buildPrompt({ observations, step })
    let raw
    try {
      raw = await ask(prompt)
    } catch (error) {
      return { ok: false, reason: 'ask-failed', error: String(error?.message ?? error).slice(0, 160), steps, observations }
    }
    let decision = parseLifeToolDecision(raw)
    if (!decision.ok) {
      // 2026-12-17：模型偶尔回的不是合法 JSON → 给一次纠正重试（失败率 35% → 目标 <10%）
      let retryRaw = ''
      try {
        retryRaw = await ask(`${prompt}\n\n[注意] 你刚才的输出不是合法 JSON（${decision.reason}）。请只输出一个 JSON 对象：{"tool":"工具名","args":{...},"reason":"..."} 或 {"tool":"idle","args":{"reason":"..."}}，不要输出任何其它文字。`)
      } catch (error) {
        return { ok: false, reason: 'ask-failed', error: String(error?.message ?? error).slice(0, 160), steps, observations }
      }
      decision = parseLifeToolDecision(retryRaw)
      if (!decision.ok) return { ok: false, reason: decision.reason, raw: String(retryRaw ?? '').slice(0, 300), steps, observations }
    }
    if (decision.kind === 'idle') {
      let result
      try {
        result = await executeTool('idle', decision.args ?? {})
      } catch (error) {
        result = { ok: false, code: 'TOOL_ERROR', message: String(error?.message ?? error).slice(0, 160) }
      }
      const item = { tool: 'idle', args: decision.args ?? {}, reason: decision.reason, result }
      steps.push(item)
      return { ok: true, idleReason: decision.reason, steps, observations }
    }
    let result
    try {
      result = await executeTool(decision.tool, decision.args ?? {})
    } catch (error) {
      result = { ok: false, code: 'TOOL_ERROR', message: String(error?.message ?? error).slice(0, 160) }
    }
    const item = { tool: decision.tool, args: decision.args ?? {}, reason: decision.reason, result }
    steps.push(item)
    observations.push(item)
  }
  return { ok: true, maxed: true, steps, observations }
}
