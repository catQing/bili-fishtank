# bili-fishtank

`bili-fishtank` 是一个面向 B 站的 npm workspaces 工作区。当前提供插件 A（`@fishtank/bili-tools`）：登录、评论/楼中楼/动态评论/私信读取，以及评论、动态、点赞、收藏、关注等写操作的 CLI。后续将在此基础上承载角色宿主（character host）。

## 目录结构

```text
.
├── packages/
│   ├── shared/       # 共享契约、事件模型、错误、ID、时间、WBI 工具
│   └── bili-tools/   # B 站 API CLI（bin: bili）
├── package.json      # npm workspaces 根配置
└── README.md
```

## 环境要求

- Node.js >= 22.13.0（根 `package.json` 的 `engines` 约束）
- npm（使用 npm workspaces）

## 安装

```bash
npm install
```

## 测试

```bash
npm test
```

当前共 **240** 个测试。测试全部使用 mock fetch，不会访问真实 B 站，也不使用真实 Cookie。

## 使用

命令行工具的安装、命令矩阵、`--dry`/`--go` 规则、布尔 flag 语法和错误码见
[`packages/bili-tools/README.md`](packages/bili-tools/README.md)。

在仓库根目录可通过 workspace 脚本运行：

```bash
npm run bili -- help
```

## 安全提醒

- 登录凭据只保存在本机 `~/.bili-ai/credentials.json`（或 `BILI_CRED_PATH` / `--cookie-file` 指定的文件），不要提交到版本库。
- 不要把 `credentials.json`、Cookie、`bili_jct` 等复制进仓库或粘贴到公开位置。
- 真实写操作前先使用 `--dry` 检查请求内容，确认后再使用 `--go`。
