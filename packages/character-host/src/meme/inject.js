export function canInjectMeme(meme) {
  return meme?.status === 'approved' && meme?.riskLevel !== 'high'
}

export function memeContext(memes) {
  return (memes ?? [])
    .filter(canInjectMeme)
    .slice(0, 3)
    .map((meme) => `- 「${meme.term}」：${meme.meaning}${meme.usage ? `；用法：${meme.usage}` : ''}；风险：${meme.riskLevel}`)
    .join('\n')
}
