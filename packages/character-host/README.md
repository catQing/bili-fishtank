# @fishtank/character-host

小鲸鱼月汐的宿主状态机。它把 B 站事件归约为生活状态、心情、好感度和回复决策，再通过 DSH 单会话做判断。

## 已实现（MVP）

- `store/`：JSON 原子写、Inbox 幂等（按 dedupeKey）、Outbox 回执、用户档案
- `engine/reducer.js`：纯函数归约，事件去重，用户档案
- `engine/mood.js`：心情向基线漂移 + 随机扰动
- `engine/night-plan.js`：Asia/Shanghai 夜间窗口与概率唤醒
- `engine/classifier.js` + `engine/affinity.js`：规则分类、好感度、骚扰 strike 与 7 天忽略
- `engine/reply-contract.js` + `engine/prompt.js`：reply/skip JSON 契约与提示词组装
- `engine/dispatcher.js`：评论/动态 dry-run → 发送 → Outbox 回执
- `engine/scheduler.js` + `engine/proactive.js`：不重叠 tick、每日上限、主动动态
- `engine/ingest.js`：通过 `bili` CLI 轮询指定视频评论和私信会话
- 生活流：按 `browseMs` 自己刷热门、按自己总结的兴趣挑视频，读评论并在每日预算内决定是否互动，记录 `lastWatched` 作为观后感素材
- 分享：看到喜欢的视频可主动私信主人（带 BV 链接），或在视频下发主评论并 @ 主人；渠道/额度可配
- 表达层：先反应后表达、心情用自然语言、最近对话注入、记忆带原话；避免客服腔、总结腔和固定小作文
- `engine/pipeline.js`：Inbox → Reducer → 分类/好感 → 提示词 → reply/skip → 发送
- `memory/`：逐字引用校验、记忆存储/去重、关键词召回、提取、日记、三阶段遗忘
- `memory/embedding.js`：SiliconFlow BGE-M3 embedding + BGE-Reranker-v2-M3
- `memory/lance.js`：JSON 向量库（当前后端；接口保持可替换）
- `meme/`：统计预筛、梗推断/审核/注入、梗库存储
- `dsh/session.js`：`sessionController.prompt({ sessionId, mode: 'queue', content })`，会话缺失时自动创建一次
- `dsh/qr-login.js`：设置页 B 站扫码登录，成功后写入 `~/.bili-ai/credentials.json`
- `cli/admin.js` + `bin/character.mjs`：`status` / `pause` / `resume`
- `lib/index.js`：DSH Host Bundle 入口

## 配置

默认目录：`~/.dsh/whale-bili/`（可用 `FISHTANK_HOME` 覆盖）。首次启动会自动写出一份默认 `config.json`，也可以在 DSH 设置页的“小鲸鱼月汐 → 配置”里直接编辑。

```bash
mkdir -p ~/.dsh/whale-bili
cp packages/character-host/config.example.json ~/.dsh/whale-bili/config.json
```

- `selfUid`：月汐自己的 B 站 UID，用于过滤自己发的评论/私信；留空时用 `bili auth status` 自动获取
- `ownerUid`：主人 UID，用于「主人优先回复」和关系记忆；与 `selfUid` 分开
- 她的兴趣不写在配置里：系统每天根据她真实看过的视频，由她自己总结并更新 `life.json` 的 `interests`；设置页只读展示
- `autonomousRepliesPerDay`：每天最多考虑主动回复几条评论；0 表示只观察
- `autonomousReplyGapMs`：两次主动评论的最小间隔
- `dmEnabled`：是否轮询私信会话
- `dmPushEnabled`：实验性 WebSocket 私信长连接；收到通知立即拉取，轮询仍作为兜底
- `logEnabled`：调试日志开关；开启后写入 `~/.dsh/whale-bili/logs/all.log`（JSONL，5MB 轮转，凭据脱敏）
- `ingestMs` / `tickMs`：轮询与主动动态 tick 间隔
- `proactive`：是否允许主动发动态

B 站凭据由 `bili` CLI 读取（默认 `~/.bili-ai/credentials.json`，可用 `BILI_CRED_PATH` 覆盖）。

管理命令：

```bash
node packages/character-host/bin/character.mjs status
node packages/character-host/bin/character.mjs pause
node packages/character-host/bin/character.mjs resume
node packages/character-host/bin/character.mjs memories
node packages/character-host/bin/character.mjs memes
node packages/character-host/bin/character.mjs approve <term>
node packages/character-host/bin/character.mjs reject <term>
```

## 人设

插件内置 `persona/default.md`，首次启动会写到 `~/.dsh/whale-bili/persona.md`。回复、兴趣总结和主动动态统一读取这份人设；你可以直接编辑文件，重启 DSH 后生效。

## 尚未实现

- 她主动发起私信（当前只实现了回复 `ownerUid` 的私信，需要双方互关）
- LanceDB 原生后端（当前向量库为 JSON 后端；embedding/rerank 已接入）

## 测试

```bash
node --test packages/character-host/test/*.test.js
```
