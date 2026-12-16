import test from 'node:test'
import assert from 'node:assert/strict'
import { parseShareDecision, withVideoLink, withOwnerMention, buildSharePrompt } from '../src/engine/share.js'

test('share decision accepts dm/comment and rejects empty text', () => {
  assert.equal(parseShareDecision('{"action":"share","channel":"dm","text":"好看","reason":"喜欢"}').ok, true)
  assert.equal(parseShareDecision('{"action":"skip","reason":"一般"}').ok, true)
  assert.equal(parseShareDecision('{"action":"share","text":"","reason":"x"}').ok, false)
  assert.equal(parseShareDecision('{"action":"share","channel":"bad","text":"x","reason":"x"}').ok, false)
})

test('withVideoLink and withOwnerMention add stable prefixes', () => {
  const linked = withVideoLink('这个好看', 'BV1Mr1ezGEva')
  assert.match(linked, /BV1Mr1ezGEva/)
  assert.match(linked, /bilibili\.com\/video\/BV1Mr1ezGEva/)
  assert.equal(withOwnerMention('这个好看', '测试主人'), '@测试主人 这个好看')
  assert.equal(withOwnerMention('@测试主人 这个好看', '测试主人'), '@测试主人 这个好看')
  assert.equal(withOwnerMention('@别人 x', '测试主人'), '@别人 x')
})

test('share prompt includes the video and JSON contract', () => {
  const prompt = buildSharePrompt({
    identity: '你是小鲸鱼月汐',
    video: { bvid: 'BV1', title: '标题', category: '游戏', desc: '简介' },
    mood: { valence: 0.2 }
  })
  assert.match(prompt, /BV1/)
  assert.match(prompt, /share\|skip/)
  assert.match(prompt, /channel 怎么选/)
  assert.match(prompt, /不用非得多惊艳/)
})
