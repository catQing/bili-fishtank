export function autoReview(meme) {
  if (meme.riskLevel === 'low' && meme.confidence >= 0.7) {
    return { status: 'approved', reason: 'low-risk-high-confidence' }
  }
  if (meme.riskLevel === 'high') return { status: 'rejected', reason: 'high-risk' }
  return { status: 'pending', reason: 'manual-review' }
}
