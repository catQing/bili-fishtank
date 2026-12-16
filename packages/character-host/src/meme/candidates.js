export const STOP_WORDS = new Set([
  '你好', '您好', '在吗', '晚安', '早安', '谢谢', '好的', '可以', '不是', '没有', '什么', '怎么',
  '知道', '觉得', '现在', '今天', '明天', '昨天', '我们', '你们', '他们', '她们', '这个', '那个',
  '还是', '就是', '因为', '所以', '但是', '如果', '真的', '喜欢', '一个', '一下', '有点', '感觉',
  '时候', '自己', '东西', '事情', '问题', '然后', '已经', '可能', '应该', '需要', '看到', '听到'
])

export function memeCandidates(text, { limit = 12 } = {}) {
  const value = String(text ?? '')
  const runs = value.match(/\p{Script=Han}{2,}/gu) ?? []
  const tokens = []
  // ASCII 词（yyds / cheems / doge 这类梗）也当候选，放在最前面
  for (const match of value.matchAll(/[A-Za-z][A-Za-z0-9_'-]{1,29}/g)) tokens.push(match[0])
  for (const run of runs) {
    for (let size = 2; size <= Math.min(4, run.length); size += 1) {
      for (let i = 0; i + size <= run.length; i += 1) {
        const token = run.slice(i, i + size)
        if (!STOP_WORDS.has(token)) tokens.push(token)
      }
    }
  }
  return [...new Set(tokens)].slice(0, limit)
}
