# @fishtank/bili-tools

B 站 API 命令行工具（插件 A）。提供扫码登录、账号状态查询，评论/楼中楼/动态评论/私信读取与发送，以及评论、动态、点赞、收藏、关注等写操作。成功结果以 JSON 输出到 stdout，运行时错误以 JSON 输出到 stderr。

本包是 `bili-fishtank` DSH 插件的 CLI 层，插件根提供 `lib/index.js` 暴露 `biliFishtank.cli`。

DSH 通过仓库链接安装时使用仓库根已构建的 `dist/bili.mjs`，不需要安装本 workspace 的依赖：该单文件 bundle 已内联 `@fishtank/shared` 与 `qrcode`。修改 CLI 后请在提交前于仓库根运行 `npm run build:bundle`；开发调试仍使用本包的源码入口（`npm run bili --` 或 `node packages/bili-tools/bin/bili.mjs`）。

## 安装与运行

要求 Node.js **>= 22.13.0**。在仓库根目录执行：

```bash
npm install
npm run bili -- <command> [options]
```

`npm run bili --` 会把 `--` 之后的参数原样传给 CLI。也可以直接运行入口文件：

```bash
node packages/bili-tools/bin/bili.mjs <command> [options]
```

安装本包（或 `npm link`）后可直接使用 `bili` 命令。下文命令矩阵省略 `bili` 前缀。

- 成功：stdout 输出单行 JSON，退出码 0。
- 运行时失败：stderr 输出 JSON（含 `code` 与 `requestId`），退出码 1。
- 用法错误（未知命令、缺少必填参数、非法布尔开关等）：stderr 输出用法文本，退出码 2。
- `help` / `--help`：stdout 输出用法，退出码 0。

## 凭据

默认凭据文件为 `~/.bili-ai/credentials.json`。覆盖方式（按优先级）：

1. `--cookie-file <path>` 命令行参数（对所有命令生效，登录成功时也写入该文件）；
2. `BILI_CRED_PATH` 环境变量；
3. 默认路径 `~/.bili-ai/credentials.json`。

凭据 JSON 字段：

| 字段 | 必填 | 说明 |
| --- | --- | --- |
| `sessdata` | 是 | B 站登录 Cookie `SESSDATA` |
| `bili_jct` | 是 | CSRF token，写操作使用；凭据文件缺失该字段时 `readCredentials` 报 `NO_CREDENTIALS`，直接传入的凭据对象由 `cookieHeader` / `requireCsrf` 校验时报 `BAD_CREDENTIALS` |
| `buvid3` | 否 | 设备标识 `buvid3` |
| `dede_user_id` | 否 | 当前用户 UID；也接受 `DedeUserID` |

示例：

```json
{
  "sessdata": "...",
  "bili_jct": "...",
  "buvid3": "...",
  "dede_user_id": "123456789"
}
```

- `bili auth login`（或 `bili auth --login`）：申请二维码并渲染到 stderr，轮询扫码结果（默认超时 180 秒）；成功后写入凭据文件（权限 `0600`），stdout 输出 `data.mid`。
- `bili auth` / `bili auth status`：调用 nav 接口查询当前账号，返回 `mid`、`uname`、`level`、`wbiKeys` 等。
- 凭据文件缺失、不可读、无法解析或缺少 `sessdata`/`bili_jct` 时，在 `readCredentials` 阶段报 `NO_CREDENTIALS`。`BAD_CREDENTIALS` 不是凭据文件读取错误，而是 `writeCredentials`、`cookieHeader`、`requireCsrf` 对直接传入的凭据对象做校验时的错误。

> 凭据只应保存在本机，不要提交到版本库，也不要粘贴到聊天或日志中。

## 命令矩阵

以下命令省略 `bili` 前缀：

```text
auth login | auth status
comments <bvid> --sort hot|time --ps 1-20 --pn N
popular [--ps 1-20] [--pn N]
thread --oid --root --type 1|11|17 --bvid --ps --pn
dynamic-comments <dynamicId> --type 11|17 --sort hot|time --ps --pn
dm --sessions | dm --messages --talker <id> [--session-type 1|2] [--size N]
dm-send --to <uid> --message <text> --dry|--go
comment --oid --bvid --message [--root --parent] [--type] --dry|--go
dynamic --text --dry|--go
like --bvid --check|--dry|--go [--unlike]
fav --aid --media --dry|--go [--del]
follow --fid --dry|--go [--unfollow]
```

### 命令说明

| 命令 | 作用 | 默认值与限制 |
| --- | --- | --- |
| `auth login` | 扫码登录并写入凭据 | 二维码轮询超时 180 秒 |
| `auth status`（`auth` 等同） | 查询账号登录状态 | 需要有效凭据 |
| `comments <bvid>` | 读取视频一级评论 | `--sort hot`、`--ps 20`、`--pn 1`；`ps` 为 1-20，`pn` ≥1 |
| `popular` | 读取热门视频列表 | `--ps 20`、`--pn 1`；`ps` 为 1-20 |
| `thread` | 读取楼中楼 | `--type 1`、`--ps 20`、`--pn 1`；`--oid`/`--root` 必填；`type` 为 1/11/17 |
| `dynamic-comments` | 读取动态评论 | `--type 11`、`--sort hot`、`--ps 20`、`--pn 1`；`type` 为 11/17 |
| `dm --sessions` | 读取私信会话列表 | 默认返回 20 条 |
| `dm --messages` | 读取与指定用户的私信 | 默认 `--session-type 1`、`--size 20`；`--talker` 必填 |
| `dm-send` | 发送私信 | 正文最多 300 字；`--to`、`--message` 必填；需 `bili_jct` 和 `DedeUserID` |
| `comment` | 发表评论 | `--type 1`；消息最多 1000 字符；`--oid`、`--message` 必填，`--bvid` 可选 |
| `dynamic` | 发布动态 | 文本最多 300 字符 |
| `like` | 查询点赞状态 / 点赞 / 取消赞 | `--check` 只读；`--unlike` 取消赞；非 `--check` 时必须 `--dry`/`--go` 二选一 |
| `fav` | 收藏 / 取消收藏 | `--del` 取消收藏；`--aid`、`--media` 必填 |
| `follow` | 关注 / 取关 | `--unfollow` 取关；`--fid` 必填 |

公共选项：

- `--cookie-file <path>`：指定凭据文件。
- `--json`：兼容开关；成功输出默认就是 JSON。
- `--help`：输出用法并退出。

`oid`、`dynamicId`、`root`、`parent`、`aid`、`media`、`fid`、`--talker` 等 ID 必须是正整数（数字字符串或安全整数）。`comments`、`thread`、`comment`、`like` 都会在入口校验 `bvid`：提供时必须匹配 `^BV[0-9A-Za-z]{10}$`，否则在发请求前报 `BAD_ARGUMENTS`；`like` 与 CLI 的 `comments` 还要求 bvid 不为空。`comments` 校验后会继续用 bvid 调 view 接口解析 aid，接口失败报 `VIDEO_INFO_FAILED`。

> `dm --messages` 的 `--session-type`（1/2）与 `--size`（1–2000）会原样传给接口；不传时使用 1/20 默认值。

## `--dry` / `--go` 规则

所有写操作（`comment`、`dynamic`、`like` 的非 `--check` 模式、`fav`、`follow`）都必须且只能指定 `--dry` 或 `--go` 之一：

- `--dry`：零网络请求。CLI 仍会读取本地凭据以取得 csrf，输出中 `csrf` 打码为 `***`，只打印将要发送的表单/参数，退出码 0。
- `--go`：真正执行一次写请求。不会自动重试；若网络异常、超时或 5xx 导致结果未知，返回 `UNCONFIRMED`，应先回读确认再决定是否重发。
- `like --check` 是只读查询，不能与 `--dry` / `--go` 同时使用。

建议先 `--dry` 检查输出，确认无误后再改为 `--go`。

## 布尔 flag 语法

- 纯开关：`--json`、`--dry`、`--go`、`--check`、`--sessions`、`--messages`、`--help`。它们不消费下一个 token；如需显式赋值可用 `--dry=true` / `--dry=false` 形式。
- 可带值开关：`--unlike`、`--del`、`--unfollow`、`--login`。支持三种写法：`--unlike`、`--unlike=true|false`、`--unlike true|false`。空格后的值不是 `true`/`false` 时报 `BAD_ARGUMENTS`（用法错误，退出码 2）。
- 普通选项使用 `--name value` 或 `--name=value`，例如 `--ps 20`、`--ps=20`。

## 错误码

运行时错误以 JSON 输出到 stderr，结构为：

```json
{
  "ok": false,
  "code": "COMMENT_FAILED",
  "message": "...",
  "retryable": false,
  "requestId": "req_..."
}
```

每个错误都带 `requestId`；如果命令内部没有设置，`bin/bili.mjs` 入口会兜底生成。运行时错误退出码为 1；用法错误由 CLI 直接输出用法文本并以 2 退出。

| 分类 | 错误码 | 含义 |
| --- | --- | --- |
| 参数/凭据 | `BAD_ARGUMENTS` | 参数缺失或非法（ID、sort、type、ps/pn、message/text 长度、布尔取值等） |
| 参数/凭据 | `BAD_CREDENTIALS` | 直接传入的凭据对象缺少 `sessdata`/`bili_jct`（`writeCredentials`、`cookieHeader`、`requireCsrf` 的校验错误） |
| 参数/凭据 | `NO_CREDENTIALS` | 读取凭据文件时不存在、不可读/不可解析，或缺少 `sessdata`/`bili_jct`（`readCredentials`） |
| 登录 | `NOT_LOGGED_IN` | nav 接口显示未登录 |
| 登录 | `QR_GENERATE_FAILED` | 申请登录二维码失败 |
| 登录 | `QR_NO_COOKIES` | 扫码成功但未返回 `SESSDATA`/`bili_jct` |
| 登录 | `QR_EXPIRED` | 二维码已失效 |
| 登录 | `QR_TIMEOUT` | 等待扫码超时（默认 180 秒） |
| 登录 | `QR_RENDER_FAILED` | 终端二维码渲染或输出失败 |
| 传输/风控 | `RISK_CONTROL` | HTTP 412/429 或 B 站风控返回码（如 -352、-412、-799、-509、-10403、10031） |
| 传输/风控 | `HTTP_ERROR` | HTTP 非 2xx（`retryable` 在 5xx 时为 true） |
| 传输/风控 | `NETWORK` | 网络异常或请求超时（`retryable` 为 true） |
| 传输/风控 | `NON_JSON` | 响应不是合法 JSON |
| 读 | `VIDEO_INFO_FAILED` | 读取视频信息失败 |
| 读 | `COMMENTS_FAILED` | 读取视频评论失败 |
| 读 | `THREAD_FAILED` | 读取楼中楼失败 |
| 读 | `DYNAMIC_COMMENTS_FAILED` | 读取动态评论失败 |
| 读 | `SESSIONS_FAILED` | 读取私信会话列表失败 |
| 读 | `MESSAGES_FAILED` | 读取私信消息失败 |
| 读 | `BAD_COMMENT` | 单条评论字段非法；批量读取时跳过该条并累加 `skipped` |
| 读 | `BAD_DM_MESSAGE` | 单条私信字段非法；批量读取时跳过该条并累加 `skipped` |
| 写 | `COMMENT_FAILED` | 评论接口返回失败 |
| 写 | `DYNAMIC_FAILED` | 动态接口返回失败 |
| 写 | `LIKE_CHECK_FAILED` | 点赞状态查询失败 |
| 写 | `LIKE_FAILED` | 点赞/取消赞失败 |
| 写 | `FAVORITE_FAILED` | 收藏/取消收藏失败 |
| 写 | `FOLLOW_FAILED` | 关注/取关失败 |
| 写 | `UNCONFIRMED` | 写请求结果未知（网络异常、超时或 5xx），或接口成功但回执 ID 缺失/非法；需回读核查，不要自动重发 |

## 重要说明

- **评论写接口与 WBI**：`/x/v2/reply/add` 的文档不要求 WBI 签名。本实现只做 nav 登录检查 + cookie/csrf（`csrf` 取自 `bili_jct`），不会对评论请求附加 WBI 签名；`auth status` 返回的 `wbiKeys` 仅供后续接口使用。
- **测试不访问真实 B 站**：全部测试使用 mock fetch，不会发出真实网络请求，也不使用真实 Cookie。
- **19 位 ID**：B 站的 oid、dynamicId、root、parent、aid、media、fid 等可能达到 19 位，全链路按字符串传递，不转成 `Number`。接口返回的数值回执必须是安全整数，否则视为 `UNCONFIRMED`（优先读取 `rpid_str`、`dynamic_id_str` 等字符串字段）。
- **先 dry 后 go**：真实写入前先运行 `--dry` 核对请求内容；`--go` 只发送一次写请求，不自动重试。遇到 `UNCONFIRMED` 时先回读确认结果，避免重复评论/动态/点赞/收藏/关注。
- **风控**：HTTP 412/429 或 B 站风控 code 会返回 `RISK_CONTROL`；请降低频率，不要循环重试。

## 示例

在仓库根目录执行：

```bash
# 扫码登录（二维码输出到 stderr，登录结果写入默认凭据文件）
npm run bili -- auth login

# 查询当前账号
npm run bili -- auth status

# 读取视频热门评论，每页 20 条
npm run bili -- comments BV1xx411c7mD --sort hot --ps 20 --pn 1

# 发表评论前先 dry-run，检查将发送的表单
npm run bili -- comment --bvid BV1xx411c7mD --oid 123456789 --message "先 dry-run 检查" --dry

# 关注前先 dry-run；确认后把 --dry 换成 --go
npm run bili -- follow --fid 123456789 --dry
```

## 测试

在仓库根目录：

```bash
npm test
```

根 `npm test` 共 **251** 个测试，全部使用 mock fetch，不访问真实 B 站。
