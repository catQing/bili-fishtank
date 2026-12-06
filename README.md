# bili-fishtank

`bili-fishtank` 是一个面向 B 站的 npm workspaces 工作区：

- 插件 A（`@fishtank/bili-tools`）：登录、评论/楼中楼/动态评论/私信读取与发送，以及评论、动态、点赞、收藏、关注等写操作的 CLI。
- 插件 B（`@fishtank/character-host`）：小鲸鱼月汐的宿主状态机、夜间作息、心情/好感度、评论轮询与回复闭环。

两个包相互独立，但根 DSH Bundle 会同时加载 CLI 服务与 `characterHost` 服务。

## 目录结构

```text
.
├── packages/
│   ├── shared/          # 共享契约、事件模型、错误、ID、时间、WBI 工具
│   ├── bili-tools/      # B 站 API CLI（bin: bili）
│   └── character-host/  # 小鲸鱼月汐的宿主状态机与回复闭环
├── lib/              # DSH 插件入口（命名导出与默认导出）
├── test/             # 根级插件测试
├── dist/             # 自包含 CLI bundle（dist/bili.mjs）
├── cordis.patch.yml  # DSH bundle 挂载声明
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

## 作为 DSH 插件安装

本仓库同时兼容 DeepSeek Harness（DSH）的 Host Bundle 格式：根 `package.json` 声明 `dsh.bundle.patch`，`cordis.patch.yml` 负责挂载，`lib/index.js` 同时提供命名导出 `apply` / `inject` 和默认导出 `{ name, inject, apply }`，暴露 `biliFishtank` 服务（含 `root` 与 CLI 路径）。这是一个纯 Host Bundle，没有前端 client 资源。

DSH 安装使用仓库内已构建的 `dist/bili.mjs`（插件入口报告 `biliFishtank.cli` 即指向它）。该文件是 esbuild 打出的自包含单文件 bundle，已内联 `@fishtank/shared` 与 `qrcode`，因此通过仓库链接安装时不需要安装 workspace 依赖。修改 CLI 后，提交前请运行 `npm run build:bundle` 重新生成；日常开发仍使用源码 CLI（`npm run bili --`）。

从仓库链接安装：在 DSH 的插件 / Bundle 安装入口粘贴：

```text
https://github.com/catQing/bili-fishtank
```

或使用 DSH CLI：

```bash
dsh plugin --profile desktop add https://github.com/catQing/bili-fishtank
```

本地开发时可直接 link 源码目录：

```bash
dsh plugin --profile desktop add "link:D:\Qing_Code\bili-fishtank"
```

> 仓库是 private，DSH 克隆安装时需要本机已配置可访问该仓库的 GitHub 凭据。

安装后，DSH 的“设置 → 第三方插件”会出现 **小鲸鱼月汐** 设置页：概览里可看运行状态、心情、用户/记忆/热梗数量并暂停/恢复；账号页可直接扫码登录 B 站；配置页可改主人 UID、主动评论预算、主动动态/记忆/日记/热梗/调试日志开关和 SiliconFlow Key。首次启动会自动生成 `~/.dsh/whale-bili/config.json`。调试日志开启后写入 `~/.dsh/whale-bili/logs/all.log`。私信可选开启 WebSocket 长连接（实验），通知到达后立即拉取，轮询仍作为兜底。

私有仓库安装不支持 DSH 自带的 npm 更新检查（DSH 只查 `registry.npmjs.org`）。设置页“概览 → 检查更新”会用本机 git 凭据读取私有仓库最新版本；发现新版本后可直接点“下载并安装”，安装完成重启 DSH 生效。0.9.0 起支持这个自更新按钮。

`characterHost` 会读取 `~/.dsh/whale-bili/config.json`（可用 `FISHTANK_HOME` 覆盖整个目录）。你不需要指定视频：她会自己刷热门、按自己总结的兴趣挑一个看，读该视频的评论来学习热梗和积累素材，并在每日主动评论预算内决定要不要在刚看的视频下互动；看到喜欢的视频可以私信主人、在评论区分享并 @ 主人；夜间写观后感。配置示例见 `packages/character-host/config.example.json`，详细说明见 `packages/character-host/README.md`。

## 测试

```bash
npm test
```

当前共 **397** 个测试。测试全部使用 mock fetch，不会访问真实 B 站，也不使用真实 Cookie；其中一个测试会把 `dist/bili.mjs` 复制到临时目录并运行 `help`，验证 bundle 不依赖 workspace 或 `node_modules`。

## 使用

命令行工具的安装、命令矩阵、`--dry`/`--go` 规则、布尔 flag 语法和错误码见
[`packages/bili-tools/README.md`](packages/bili-tools/README.md)。

在仓库根目录可通过 workspace 脚本运行源码 CLI：

```bash
npm run bili -- help
```

DSH 安装后使用自包含的 `dist/bili.mjs`，也可在仓库内直接验证：

```bash
node dist/bili.mjs help
```

## 安全提醒

- 登录凭据只保存在本机 `~/.bili-ai/credentials.json`（或 `BILI_CRED_PATH` / `--cookie-file` 指定的文件），不要提交到版本库。
- 不要把 `credentials.json`、Cookie、`bili_jct` 等复制进仓库或粘贴到公开位置。
- 真实写操作前先使用 `--dry` 检查请求内容，确认后再使用 `--go`。
