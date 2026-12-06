# @fishtank/character-host

小鲸鱼月汐的宿主状态机。它把 B 站事件归约为生活状态、心情、好感度和回复决策，再通过 DSH 单会话做判断。

## 已实现（MVP）

- `store/`：JSON 原子写、Inbox 幂等、Outbox 回执
- `engine/reducer.js`：纯函数归约，事件去重，用户档案
- `engine/mood.js`：心情向基线漂移 + 随机扰动
- `engine/night-plan.js`：Asia/Shanghai 夜间窗口与概率唤醒
- `engine/classifier.js` + `engine/affinity.js`：规则分类、好感度、骚扰 strike 与 7 天忽略
- `engine/reply-contract.js` + `engine/prompt.js`：reply/skip JSON 契约与提示词组装
- `engine/dispatcher.js`：评论/动态 dry-run → 发送 → Outbox 回执
- `engine/scheduler.js` + `engine/proactive.js`：不重叠 tick、每日上限、主动动态提示
- `dsh/session.js`：`sessionController.prompt({ sessionId, mode: 'queue', content })`
- `cli/admin.js`：`status` / `pause` / `resume`
- `lib/index.js`：DSH Host Bundle 入口

## 尚未实现

记忆提取/日记、向量库与 hybrid retrieval、热梗学习、完整的事件轮询与回复闭环。

## 测试

```bash
node --test packages/character-host/test/*.test.js
```
