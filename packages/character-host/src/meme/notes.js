const NOTES = {
  扎啤: {
    meaning: '「灭霸校园」二创里的谐音调侃，不是字面脏话',
    tone: '关系好的人之间互相打趣时用，语气比字面脏话轻',
    usage: '可以顺着问「X建国是谁啊？」，X 从对方名字里取一个字当姓（比如对方叫小明，就问「明建国是谁啊？」），不是用「扎啤」',
    markers: ['扎啤', '建国']
  }
}

export function memeNoteFor(term) {
  return NOTES[String(term ?? '').trim()] ?? null
}

export function formatMemeReference(meme) {
  const parts = [`「${meme.term}」：${meme.meaning}`]
  if (meme.tone) parts.push(`语气：${meme.tone}`)
  if (meme.usage && !String(meme.meaning).includes(meme.usage)) parts.push(`用法：${meme.usage}`)
  const sources = (meme.sources ?? ['梗wiki']).join(' + ')
  return `${parts.join('；')}（${sources} 参考）`.slice(0, 700)
}
