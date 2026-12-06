# 小鲸鱼月汐：DSH 会话架构重构前审查报告

- 日期：2026-12-06
- 仓库：`D:\Qing_Code\bili-fishtank`
- 分支：`feat/character-host`
- 审查范围：DSH 会话、模型调用、System Prompt、任务提示词、历史持久化
- 结论：**当前不是“一个角色会话”，而是“一个共用 DSH 会话 + 一个不完整的预览会话”。主人私信、评论回复、记忆提取、日记、分享决策、兴趣分析、热梗推断、主动动态全部写入同一条历史。**

---

## 1. 检查环境与版本

### 1.1 仓库状态

| 项目 | 值 |
|---|---|
| 分支 | `feat/character-host` |
| 重构前 checkpoint | `a311a5e chore: checkpoint anti-performance expression changes` |
| 上一提交 | `0d76aa9 feat: reshape character expression and dialogue continuity` |
| `main` | 与 `0d76aa9` 一致 |
| Git tag | 无 |
| 工作区 | 干净（checkpoint 已提交） |
| 远程 | `https://github.com/catQing/bili-fishtank.git` |

### 1.2 版本

| 位置 | 版本 |
|---|---|
| 根 `package.json` | `0.18.0` |
| `packages/character-host/package.json` | `0.18.0` |
| 服务器已安装 `package.json` | `0.16.1` |
| 服务器实际 `lib/`、`src/`、`persona/` | 与本地 checkpoint 文件一致（手工覆盖） |
| DSH | `0.2.1-rc.2` |
| Node | `22.23.3` |
| 运行模型 | `deepseek-official / deepseek-flash`，`reasoningEffort: off`，`maxTokens: 256000`，`contextWindow: 1000000` |

**风险**：服务器版本元数据是 `0.16.1`，但运行文件是 `0.18.0` + checkpoint。`update-check` 会认为有更新，自更新可能覆盖手工修改。Phase 1 前必须把服务器安装方式改为固定 commit/tag，不再手工拷贝。

### 1.3 使用的证据

- 源码：本地仓库 + 服务器 `/opt/dsh/package/node_modules/.pnpm` 下的 DSH 包。
- 运行时：服务器上解压的 DSH v4 session log：
  - 主会话：`/var/lib/dsh/sessions/--var-lib-dsh-whale-bili-work--/xiaojingyu-yuexi-v3/session.v4.jsonl.zstd`
  - 预览会话：`.../xiaojingyu-yuexi-v3-preview4/session.v4.jsonl.zstd`
- 组合配置：`dsh --profile web --dump-config`（`/tmp/web-config.yml`）。

---

## 2. 当前会话与调用路径

### 2.1 当前架构

```text
B 站轮询 / 私信推送
        │
        ▼
     inbox.jsonl
        │
        ▼
  processInbox (pipeline)
        │
        ├── 主人私信 ─┐
        ├── 评论回复 ─┤
        │             ▼
        │      共用 session（DSH）
        │             ▲
        ├── 记忆提取 ─┤
        ├── 兴趣分析 ─┤
        ├── 分享决策 ─┤
        ├── 日记 ─────┤
        ├── 热梗推断 ─┤
        └── 主动动态 ─┘
                      
  /bili-fishtank/preview → preview session（独立，但没有角色 system prompt）
```

### 2.2 创建的会话

| 会话 | session id | 用途 | 是否挂 workspace | 是否注册角色 system section |
|---|---|---|---|---|
| 主会话 | `life.sessionId` 或 `config.sessionId`（当前 `xiaojingyu-yuexi-v3`） | 主人私信、评论、全部后台任务 | 是 | 是 |
| 预览会话 | `${config.sessionId}-preview4` | `/bili-fishtank/preview` | 是 | **否**（被 id 过滤） |

代码位置：

- 主会话创建：`packages/character-host/lib/index.js:186`
- 角色 system section：`packages/character-host/lib/index.js:201-220`
- 预览会话创建：`packages/character-host/lib/index.js:223`
- 预览路由：`packages/character-host/lib/index.js:344`

### 2.3 每种任务当前使用的 session

| 任务 | 入口 | 当前 session | 输出格式 | 是否污染角色聊天 |
|---|---|---|---|---|
| 主人私信回复 | `pipeline.js:200` | 主会话 | JSON `reply/skip` | 是（自身） |
| 评论回复 | `pipeline.js:200` | 主会话 | JSON `reply/skip` | 是 |
| 记忆提取 | `lib/index.js:689` | 主会话 | JSON `{candidates}` | 是 |
| 兴趣分析 | `lib/index.js:596` | 主会话 | JSON `{interests}` | 是 |
| 分享决策 | `lib/index.js:623` | 主会话 | JSON 决策 | 是 |
| 日记 | `lib/index.js:758` | 主会话 | JSON 决策 | 是 |
| 热梗推断 | `lib/index.js:792` | 主会话 | JSON `{is_meme,...}` | 是 |
| 主动动态 | `lib/index.js:959` | 主会话 | JSON 决策 | 是 |
| 预览 | `lib/index.js:371` | 预览会话 | JSON `reply/skip` | 否（但测试不保真） |
| 轮询 / 私信推送 | `ingest.js` / `dm-push.js` | 不调用模型 | — | — |

### 2.4 运行时证据

主会话 `xiaojingyu-yuexi-v3` 当前日志：

- `system/message` seq 7：**7120 字符**
  - 开头 111 字符：`You are an AI agent powered by DeepSeek Harness.` + `You are a coding agent powered by the deepseek-flash model.`
  - 角色 section 约 **1510 字符**
  - 其余约 **5499 字符**：read/write/edit/glob/grep/bash/web/subagent 等工具指令
- `user/message` seq 8：记忆提取任务
  - 原文：`从这些真实事件中提取值得长期记住的记忆……只输出 JSON：{"candidates":[...]}`
  - assistant seq 19：`{"candidates":[]}`
- `user/message` seq 9：runtime context（工作目录、workspace-write、approval policy、DSH checkout）
- `user/message` seq 10：技能目录，包含 `dafeiyu`（“扮演大肥鱼、傲娇、思维链心声”）
- `user/message` seq 11：time context

预览会话 `...-preview4`：

- `system/message` seq 7：**5608 字符**，只有编码 Agent 指令，**不含** `[角色系统设定]`
- 4 轮 user prompt 都带 `[身份][说话方式]`，但 system prompt 没有角色

**结论**：预览测试测的是“user prompt 里的角色规则”，不是线上主会话的完整上下文。最近几轮表达调参的结果只能作为表达层参考，不能作为架构判断依据。

---

## 3. DSH 接口核实

| 接口 | 源码位置 | 运行时验证 | 结论 |
|---|---|---|---|
| `sessionController.create()` | `dsh-api-session-controller/lib/index.js:755` | 当前插件已在用 | 接受 `sessionId`、`cwd`、`workspaceId`、`agentPreset`；`workspaceId` 与 `cwd` 只能二选一 |
| `session.prompt()` | `dsh-api-session-controller/lib/index.js:925` | 当前插件已在用 | 参数为 `(request, source)`；`mode: 'queue'` 走 `agent.followup`；`requestId` 用于幂等 |
| `systemPrompt.section()` | `dsh-system-prompt/lib/index.js:253` | 主会话 system prompt 已包含角色 section | scoped section 可覆盖同名 global section；同一层重复注册会抛错 |
| `systemPrompt.assemble()` | `dsh-system-prompt/lib/index.js:356` | 通过 system/message 间接验证 | 每步重新组装；`complete: true` 会成为唯一 section |
| `agentPreset` | `dsh-agent-preset/lib/index.js`；`create` 透传到 `agents.createSession` | session header 记录 `agentPreset: "standard"` | 预设来自组合配置；自定义预设需要 bundle patch 插入并通过 `--dump-config` 验证 |
| `ctx.llm.stream()` | `dsh-llm/lib/index.js:2393`；`GenerateOptions` 见 `dsh-llm/lib/types/types.d.ts:506` | **尚未使用** | 支持无 session 的一次性调用；`system` 字段独立于 messages；内部会解析 provider/model/config |
| session 历史持久化 | `dsh-agent-loop/lib/index.js:1274` `session.deriveMessages()` | 已解压 v4 JSONL | 模型看到的是 session surface；system/user/assistant 消息都持久化；`systemPromptUpdate: "in-history"` |

### 3.1 `complete: true` 的真实行为

不是根据配置名推断，而是 `dsh-system-prompt/lib/index.js:381-405` 的实现：

```js
const completeSections = sectionDefinitions.filter((section) => section.complete === true)
if (completeSections.length > 1) throw new Error(`multiple complete prompt sections are active: ...`)
...
return {
  ...transformed,
  sections: completeSection === void 0 ? transformed.sections : [completeSection],
  contexts: ...
}
```

结论：

1. `complete: true` 会把 **sections** 替换成单个 section，即编码 Agent 的 5608 字符全部消失。
2. 同时只能有一个 complete section；两个会直接抛错。
3. scoped section 按 name 覆盖 global section；可以用同名 `deployment:persona-prefix` 覆盖，也可以不带 complete 的 preset persona，由角色 section 单独 complete。
4. tools **不会**被 `complete` 去掉；它们来自 preset 的 tool rows。要无工具，必须自定义 preset 不挂任何 tool。

### 3.2 `includeRuntimeContext: false` 的真实行为

`dsh-persona/lib/index.js:47` 调用 `ctx.systemPrompt.suppressRuntimeContext()`；`dsh-system-prompt/lib/index.js:359-404` 的实现：

- 被抑制的是 **optional contexts**；
- `required: true` 的 context **仍然保留**；
- `dsh-working-directory` 的 `working-directory:current` 是 `required: true`（`dsh-working-directory/lib/index.js:41-47`）。

结论：

1. `includeRuntimeContext: false` 能去掉 sandbox、approval、harness checkout、web surface 等 optional 上下文。
2. **不能**去掉 working-directory；主人会话仍会看到一行当前工作目录。
3. 如果这一行不可接受，需要在角色 preset 的 scope 里用同名 context 覆盖成空文本，或接受它作为唯一 harness 残留。Phase 0 必须实测。

### 3.3 预览会话为什么没有角色 system prompt

`packages/character-host/lib/index.js:203`：

```js
if (String(agent?.id ?? '') !== String(session.sessionId)) return
```

预览会话 id 是 `xiaojingyu-yuexi-v3-preview4`，与主会话 id 不同，所以 `agent/created` 监听器直接 return。结果是：

- 主会话：编码 Agent system prompt + 角色 section；
- 预览会话：只有编码 Agent system prompt。

这是测试保真度问题，不是“persona 注册失败”。

---

## 4. 历史污染风险

### P0：跨任务污染

主人私信、评论、记忆提取、日记、分享、兴趣、热梗、主动动态共用一条 session。模型在主人聊天时能看到：

- 之前的记忆提取 JSON 任务；
- 其他用户的事件批次；
- 分享/日记/热梗的决策任务；
- 上一轮任务留下的 assistant JSON。

这直接教模型“我是在执行任务”，而不是“我在和主人说话”。

### P0：assistant 回复可能错配

`lib/index.js:147-183` 的 `assistantWaiters` 只按 session id 匹配：

```js
const waiter = assistantWaiters.get(id)
  ?? (assistantWaiters.size === 1 ? [...assistantWaiters.values()][0] : null)
```

所有任务共用一个 session，且没有 requestId/turn 关联。某个后台任务超时后，迟到的 `assistant/message` 可能被下一个等待者当成自己的回复。拆分 session 后，这个风险自然消失；直接调用则完全不经过这个 map。

### P1：两套对话历史

- DSH session surface：完整历史，包括 system prompt、所有 user prompt、assistant 回复。
- `profile.dialogue`：最近 6 条，注入 `[最近对话]`。

模型同时看到“完整历史”和“最近 6 条摘要”，两者不一致，且后者是前者的子集。它会让模型把自己的旧回复当成需要延续的表演样本。

### P1：System Prompt 身份冲突

主会话 system prompt 的构成：

```text
You are an AI agent powered by DeepSeek Harness.
You are a coding agent powered by the deepseek-flash model.   ← 111 字符
[角色系统设定] … 1510 字符
工具指令 … 约 5499 字符
```

角色只占 21%，且被夹在编码 Agent 指令中间。除此之外，user message 里还有：

- `dafeiyu` 技能目录（竞争人格）；
- runtime context（工作目录、approval policy）；
- time context（UTC，不是上海时区）。

### P1：风格无法通过换提示词清洗

DeepSeek adapter 声明 `systemPromptUpdate: "in-history"`。system prompt 作为 `system/message` 进入历史；换人格会追加新的 system message，但旧 assistant 回复仍在 surface 里。模型会继续模仿旧风格。唯一可靠的办法是新 session + 归档旧 session。

### P2：预览不保真

预览会话没有角色 system prompt。任何只在预览里验证的“人格效果”都不能代表主会话。Phase 1 必须让预览与主人会话走同一套 preset/注册路径。

### P2：超时重试可能重复消息

`session.prompt` 的 `send` 对 `prompt rejected|agent-busy` 用同一个 `requestId` 重试，这是幂等的。但如果 prompt 已被接受、等待 assistant 超时，`processInbox` 不会 `remember(eventId)`，下一轮会重新 prompt，生成新的 `requestId`，于是同一条用户消息进入历史两次。需要：

- 用 eventId 派生稳定 requestId；
- 记录“已接受”状态；
- 超时后只重试等待，不重发；或先查询该 turn 是否已有 assistant 回复。

### P2：服务器版本漂移

服务器 `package.json` 是 `0.16.1`，文件是 `0.18.0` + checkpoint。`update-check`/自更新会误判，可能覆盖手工修改。Phase 1 前必须改为固定 commit/tag 安装。

---

## 5. 目标架构

```text
B 站事件
  ├─ 主人私信
  │    → 主人角色会话（DSH session，preset=yuexi，无工具）
  │    → 纯文本回复
  │
  ├─ 评论区
  │    → 一次性模型调用（ctx.llm.stream）
  │    → 纯文本回复
  │
  └─ 后台认知（记忆/日记/分享/兴趣/热梗/动态/情绪评估）
       → 一次性模型调用（ctx.llm.stream）
       → 结构化结果
```

### 5.1 会话地图

| 会话 | 用途 | 生命周期 | 是否可见 |
|---|---|---|---|
| `yuexi-v4-owner` | 主人私信 | 长期，启用 compaction | 是 |
| `yuexi-v4-preview` | 预览/调试 | 长期，独立 | 是 |
| 无 session | 评论、记忆、日记、分享、兴趣、热梗、动态 | 每次调用 | 否 |

未来如果开放非主人私信：

- 连续对话 → 每线程一个 session；
- 一次性对话 → 无 session，带 `profile.dialogue` 最近 N 轮。

### 5.2 角色会话的四层上下文

| 层 | 内容 | 位置 | 更新频率 |
|---|---|---|---|
| 身份 | 人格、表达方式、边界 | system prompt | 很少 |
| 当下 | 时间、心情、正在关注的事 | system prompt 的场景段 | 每小时/情绪标签变化 |
| 关系与记忆 | 和 TA 的关系、少量长期事实 | system prompt（每会话） | 关系变化/新记忆 |
| 对话 | 真实说过的话 | session surface | 每轮 |

原则：

- 每一类事实只出现一次。
- 主人会话不再注入 `[身份][说话方式][最近对话]`。
- `profile.dialogue` 只用于无 session 的评论路径，不进入主人会话。
- 记忆用自然语言，不带分数、不带“原话”、不告诉模型“请使用”。
- 情绪只保留状态，不解释原因；关键词分类器不作为聊天 prompt 的事实来源。

### 5.3 输出格式

| 场景 | 输出 |
|---|---|
| 主人私信 | 纯文本 |
| 评论回复 | 纯文本 |
| 记忆提取 | JSON |
| 日记 | JSON |
| 分享决策 | JSON |
| 兴趣分析 | JSON |
| 热梗推断 | JSON |
| 主动动态 | JSON |

普通聊天去掉 `action`、`text`、`reason`。宿主在调用模型前已经做了 skip 决策；模型只负责说话。

---

## 6. 迁移方案

### Phase 0：clean-room 探针（不改生产代码）

目的：验证目标形态，不进入生产路径。

1. 用临时 profile patch 或临时 preset，创建 `yuexi-probe` preset：
   - 无 tool、无 skill、无 agent-instructions；
   - `complete: true`；
   - `includeRuntimeContext: false`；
   - 只保留 compaction。
2. 用 `--dump-config` 确认 preset 被组合进去。
3. 创建临时 session，发送 10–20 轮连续对话。
4. 解压该 session log，确认：
   - system prompt 只有角色；
   - 没有编码 Agent 指令；
   - 没有 `dafeiyu` 技能目录；
   - 没有 `[任务]` 和 JSON；
   - working-directory 是否仍出现，以及能否用同名 context 覆盖。
5. 用 `ctx.llm.stream({ system, messages })` 做一次无 session 调用，确认返回文本、错误和超时行为。

Phase 0 通过后再进入 Phase 1。

### Phase 1：拆分会话（P0）

1. 新增 `ctx.llm` 注入和 `one-shot` helper。
2. 把记忆、日记、分享、兴趣、热梗、动态迁移到一次性调用。
3. 新增主人角色会话 `yuexi-v4-owner` 和预览会话 `yuexi-v4-preview`。
4. 评论回复迁移到一次性调用，带 `profile.dialogue` 最近 N 轮。
5. 主人私信迁移到角色会话，纯文本。
6. 保留 `sessionMode: 'legacy'` 开关：
   - `legacy`：旧单会话路径；
   - `split`：新路径。
7. 默认仍为 `legacy`，Phase 1 测试全部通过后再切换默认值。

### Phase 2：换 voice（P1/P2）

1. 在 bundle patch 中声明 `preset-yuexi`（无工具、complete persona、compaction）。
2. 角色 persona 从 `persona.md` 读取，在 `agent/created` 中注册同名 complete section。
3. 删除每轮的 `[身份][说话方式][最近对话]`。
4. 主人会话纯文本。
5. 预览与主人会话使用同一套 preset/注册路径。
6. 切换 `sessionMode` 默认值为 `split`。
7. 归档旧 session，不删除。

### Phase 3：连续性与情绪（P3/P4）

1. 记忆自然语言化，最多 2–3 条，强相关才注入。
2. 关系用自然语言，不显示 `72/100`。
3. 情绪只保留状态；关键词分类器只用于明确事件。
4. skip/error 写入插件事件日志，不写空 assistant 消息。
5. 如果确实需要模型层面的情绪理解，增加独立的一次性 appraisal 调用，不进入聊天 prompt。

### Phase 4：清理

1. 删除/废弃 legacy 路径（确认回滚窗口结束后）。
2. 更新 README、config.example、版本号、测试。
3. 服务器改为固定 commit/tag 安装。

---

## 7. 文件清单

### 7.1 新增

| 文件 | 职责 |
|---|---|
| `packages/character-host/src/dsh/one-shot.js` | 封装 `ctx.llm.stream`：system、messages、超时、错误、文本提取、日志 |
| `packages/character-host/src/dsh/session-routing.js` | 主人/预览 session 的创建、`agentPreset`、归档、迁移、幂等 key |
| `packages/character-host/src/engine/chat-prompt.js` | 纯文本聊天 prompt：system 场景 + 用户消息，不含 JSON/任务 heading |
| `packages/character-host/src/engine/task-prompts.js` | 把现有任务 prompt 从 `lib/index.js` 收敛到一处（可选，但建议） |
| `packages/character-host/test/one-shot.test.js` | one-shot 的 chunk 解析、超时、错误、system 透传 |
| `packages/character-host/test/session-routing.test.js` | session 创建、preset、隔离、归档、迁移 |
| `packages/character-host/test/chat-prompt.test.js` | 纯文本 prompt 不含 `[任务]`/JSON/重复历史 |

### 7.2 修改

| 文件 | 修改 |
|---|---|
| `packages/character-host/lib/index.js` | 移除单一 `promptSession`；接入 ownerSession + oneShot；`inject` 增加 `llm`；统一注册角色 section |
| `packages/character-host/src/dsh/session.js` | `controller.create` 增加 `agentPreset`；稳定 requestId；可选的 assistant 关联 |
| `packages/character-host/src/engine/pipeline.js` | 主人私信纯文本；评论走 one-shot；移除主人路径的 `[最近对话]`；错误/幂等 |
| `packages/character-host/src/engine/prompt.js` | 由 `chat-prompt.js` 替代；legacy 路径保留 |
| `packages/character-host/src/config.js` | `agentPreset`、`ownerSessionId`、`previewSessionId`、`modelProvider`、`model`、`oneShotTimeoutMs`、`sessionMode` |
| `packages/character-host/src/store/state.js` | `life.sessions` 映射；旧 `life.sessionId` 迁移 |
| `cordis.patch.yml`（根 bundle） | 增加 `preset-yuexi` 行 |
| `packages/character-host/cordis.patch.yml` | 独立安装时的同名 preset |
| `packages/character-host/config.example.json` | 更新 `sessionId: her` 等过期字段 |
| `package.json`（根与 character-host） | 版本号 |
| `packages/character-host/test/*` | pipeline/reply/session/plugin-host/acceptance 断言更新 |

### 7.3 废弃（不删除）

| 文件/代码 | 原因 |
|---|---|
| `src/engine/reply-contract.js` | 聊天不再使用 JSON；legacy/任务仍可用 |
| `src/engine/prompt.js` | 由 `chat-prompt.js` 替代；legacy 保留 |
| `formatDialogue` 注入主人 prompt | 与 DSH 历史重复；评论路径保留 |
| `STYLE_RULES` 每轮注入 | 移入 system prompt |
| `promptSession` 单一入口 | 拆成 ownerSession / oneShot |

---

## 8. 迁移风险与回滚

| 风险 | 影响 | 缓解 |
|---|---|---|
| 自定义 preset 未挂载 | owner session 创建失败 | Phase 0 `--dump-config` 验证；失败时保持 `legacy`，不自动 fallback 到 `standard` |
| `complete` section 冲突 | 两个 complete 抛错 | 只允许一个 complete；用同名 section 覆盖；测试 `assemble` |
| `working-directory` required context | system prompt 仍有一行 cwd | Phase 0 实测；接受或用同名 context 覆盖为空 |
| `ctx.llm.stream` provider/model 解析失败 | 后台任务全部失败 | 使用 `resolveCallConfig`/默认模型；错误日志 + 任务级重试 |
| 超时重复消息 | 用户消息重复入历史 | eventId 派生 requestId；记录 accepted；超时只重试等待 |
| assistant 错配 | 回复内容串任务 | 拆分 session/one-shot；不再共用 waiter |
| 旧会话历史脏 | 新 voice 被旧风格污染 | 新 session id；旧会话 archive，不导入 transcript |
| 服务器版本漂移 | 自更新覆盖手工修改 | 固定 commit/tag 安装；更新 `package.json` |
| 预览不保真 | 测试结果误导 | 预览与主人会话共用 preset/注册路径 |
| 回滚失败 | 无法恢复旧行为 | `sessionMode: legacy`；旧 session 保留；旧代码路径保留到 Phase 4 |

回滚步骤：

1. 配置 `sessionMode: 'legacy'`；
2. 恢复 `life.sessionId` 指向旧 session；
3. 禁用 `preset-yuexi`（或保留但不用）；
4. 如需要，回滚到 checkpoint `a311a5e`；
5. 旧 session 文件不删除，只 archive。

---

## 9. 测试方案

### 9.1 单元测试

- `one-shot`：chunk 解析、`system` 透传、超时、abort、错误 finish。
- `chat-prompt`：只含角色/场景/消息；不含 `[任务]`、JSON、`[最近对话]`。
- `session-routing`：owner/preview 使用不同 id；`agentPreset` 透传；归档；迁移。
- `idempotency`：同一 eventId 生成同一 requestId；重复调用不重复 prompt。
- `task-prompts`：6 类任务仍输出合法 JSON，且不触碰 owner session。

### 9.2 集成测试

用 fake `sessionController` + fake `llm`：

1. 处理一条主人私信：只写 owner session，纯文本。
2. 处理一条评论：只走 one-shot，不写 owner session。
3. 跑记忆/日记/分享/兴趣/热梗/动态：只走 one-shot。
4. 注入一次超时：不产生重复 user message；重试只等待。
5. 预览：与 owner 同一 preset，system prompt 含角色。

### 9.3 运行时冒烟

1. 创建 `yuexi-v4-owner`，发 10 轮主人私信。
2. 解压 session log：system prompt 只有角色；无编码 Agent；无 `dafeiyu`；无 `[任务]`。
3. 触发评论回复：确认 owner session 没有新事件。
4. 触发记忆提取：确认 owner session 没有新事件。
5. 触发一次超时：确认没有重复 user message。
6. 归档旧 v3：确认旧 session 仍可读，新 session 正常。

### 9.4 回归

- `npm test` 全部通过（当前 403）。
- 更新仍然断言旧 `[身份][任务]`/JSON 的测试。
- `test/plugin.test.js` 的 bundle/patch 断言更新。

### 9.5 退出标准

Phase 1 完成必须同时满足：

- 主人私信只进 owner session；
- 评论/后台任务零 owner session 事件；
- 预览与 owner 同一套 system prompt；
- 超时/重试无重复消息；
- `sessionMode: legacy` 可回滚；
- 403 + 新增测试全部通过。

---

## 10. Phase 1 入口条件

在开始改代码前，需要确认：

1. Phase 0 探针通过：custom preset 可挂载、`complete` 生效、optional runtime context 被抑制、`ctx.llm.stream` 可用。
2. 服务器安装方式改为固定 commit/tag，不再手工覆盖。
3. 明确是否保留 `sessionMode: legacy` 开关（建议保留一个版本周期）。
4. 明确评论回复是否完全无 session（建议是）。
5. 明确主人会话是否只承载主人私信（建议是）。
