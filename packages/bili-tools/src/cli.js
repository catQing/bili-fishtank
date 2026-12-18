import { BiliError, newRequestId } from '@fishtank/shared'
import { parseArgs } from './cli-args.js'
import { CRED_PATH, readCredentials, cookieHeader, writeCredentials } from './credentials.js'
import { authStatus } from './commands/auth.js'
import { startQrLogin, renderQrToTerminal, pollQrLogin } from './commands/qr-login.js'
import { readVideoComments } from './commands/comments.js'
import { readPopular } from './commands/popular.js'
import { watchVideo } from './commands/watch.js'
import { watchDeep } from './commands/watch-deep.js'
import { readThread } from './commands/thread.js'
import { readDynamicComments } from './commands/dynamic-comments.js'
import { listSessions, readMessages } from './commands/dm.js'
import { sendDm } from './commands/dm-send.js'
import { postComment } from './commands/comment.js'
import { postDynamic, removeDynamic } from './commands/dynamic.js'
import { decideLike } from './commands/like.js'
import { dealFavorite } from './commands/fav.js'
import { modifyFollow } from './commands/follow.js'
import { webSearch } from './commands/web-search.js'
import { webRead } from './commands/web-read.js'
import { readMsgfeed } from './commands/msgfeed.js'

const USAGE = [
  '用法: bili <command> [options]',
  '',
  '命令:',
  '  auth [status|login]             查看登录状态，或扫码登录',
  '  comments <bvid>                 读取视频评论 (--sort hot|time --ps 1-20 --pn)',
  '  popular                         读取热门视频 (--ps --pn)',
  '  watch <bvid>                    看视频：元数据 + 字幕 + 热评 + 可选画面理解',
  '  watch-deep <bvid>               深度看视频：Gopeed 下载 → 九宫格抽帧 → 带时间戳字幕 → 弹幕热区 → 音频结构',
  '                                  (--max-chars --comments --lang --visual --no-visual --frames)',
  '  thread                          读取楼中楼 (--oid --root --type --bvid --ps --pn)',
  '  dynamic-comments <dynamicId>    读取动态评论 (--type --sort --ps 1-20 --pn)',
  '  msgfeed <at|reply>              读取 @我的 / 回复我的 消息 (--ps 1-20 --pn)',
  '  dm                              --sessions | --messages --talker <id>',
  '  dm-send                        发送私信 (--to --message --dry|--go)',
  '  comment                         发表评论 (--oid --bvid --message --root --parent --type --dry|--go)',
  '  dynamic                         发布/删除动态 (--text [--at-mid --at-name] | --rm --id <dyn_id> --dry|--go)',
  '  like                            点赞 (--bvid --check --unlike --dry|--go)',
  '  fav                             收藏 (--aid --media --del --dry|--go)',
  '  follow                          关注 (--fid --unfollow --dry|--go)',
  '  web-search                      联网搜索 (--q <关键词> --limit 1-10)',
  '  web-read                        读网页正文 (--url <链接> --max-chars)',
  '',
  '通用选项:',
  '  --cookie-file <path>            凭据文件路径',
  '  --json                          以 JSON 输出（默认即 JSON）',
  '  --flag[=true|false]             布尔选项；unlike/del/unfollow/login 可跟 true|false',
  '  --help                          显示帮助',
  ''
].join('\n')

const COMMANDS = new Set([
  'auth',
  'comments',
  'popular',
  'watch',
  'watch-deep',
  'thread',
  'dynamic-comments',
  'msgfeed',
  'dm',
  'dm-send',
  'comment',
  'dynamic',
  'like',
  'fav',
  'follow',
  'web-search',
  'web-read'
])

const REQUIRED_FLAGS = {
  thread: ['oid', 'root'],
  comment: ['oid', 'message'],
  'dm-send': ['to', 'message'],
  dynamic: ['text'],
  like: ['bvid'],
  fav: ['aid', 'media'],
  follow: ['fid']
}

const hasValue = (value) => typeof value === 'string' && value.trim() !== ''

const outputJson = (io, value) => io.stdout.write(JSON.stringify(value) + '\n')

function usageError(io, message) {
  io.stderr.write(`用法错误: ${message}\n${USAGE}`)
  return 2
}

function requiredError(command, flags, positional) {
  if (command === 'comments' && !hasValue(positional[0])) {
    return 'comments 需要 <bvid>'
  }
  if (command === 'watch' && !hasValue(positional[0])) {
    return 'watch 需要 <bvid>'
  }
  if (command === 'dynamic-comments' && !hasValue(positional[0])) {
    return 'dynamic-comments 需要 <dynamicId>'
  }
  if (command === 'msgfeed') {
    if (!hasValue(positional[0])) return 'msgfeed 需要 <at|reply>'
    return null
  }
  if (command === 'dm') {
    if (flags.sessions && flags.messages) {
      return 'dm 的 --sessions 与 --messages 只能指定一个'
    }
    if (!flags.sessions && !flags.messages) {
      return 'dm 需要 --sessions 或 --messages --talker <id>'
    }
    if (flags.messages && !hasValue(flags.talker)) {
      return 'dm --messages 需要 --talker <id>'
    }
    return null
  }
  if (command === 'watch-deep') return hasValue(positional[0]) ? null : 'watch-deep 需要 <bvid>'
  if (command === 'dynamic') {
    if (flags.rm) return hasValue(flags.id) ? null : 'dynamic --rm 需要 --id <dyn_id>'
    return hasValue(flags.text) ? null : 'dynamic 需要 --text'
  }
  if (command === 'web-search') return hasValue(flags.q ?? flags.query) ? null : 'web-search 需要 --q <关键词>'
  if (command === 'web-read') return hasValue(flags.url ?? positional[0]) ? null : 'web-read 需要 --url <链接>'
  const names = REQUIRED_FLAGS[command]
  if (!names) return null
  const missing = names.filter((name) => !hasValue(flags[name]))
  return missing.length > 0
    ? `${command} 需要 ${missing.map((name) => `--${name}`).join('、')}`
    : null
}

// 命令行传进来的数字参数是字符串；未提供时保持 undefined 以使用命令默认值。
function integerFlag(value) {
  if (value === undefined) return undefined
  if (typeof value !== 'string' || value.trim() === '') return NaN
  return Number(value)
}

async function runLogin(flags, io) {
  const requestId = newRequestId()
  try {
    const { url, qrcodeKey } = await startQrLogin()
    // stdout 只保留最终 JSON，二维码渲染到 stderr。
    await renderQrToTerminal(url, io.stderr)
    const result = await pollQrLogin({ qrcodeKey })
    if (!result.done) {
      if (result.reason === 'no-cookies') {
        throw new BiliError('QR_NO_COOKIES', '扫码成功但没有返回登录凭据')
      }
      if (result.reason === 'expired') {
        throw new BiliError('QR_EXPIRED', '二维码已失效，请重新登录')
      }
      if (result.reason === 'timeout') {
        throw new BiliError('QR_TIMEOUT', '等待扫码超时，请重新登录')
      }
    }
    const cookies = result.cookies
    const cookieFile = flags['cookie-file'] ?? CRED_PATH
    writeCredentials({
      sessdata: cookies.SESSDATA,
      bili_jct: cookies.bili_jct,
      buvid3: cookies.buvid3,
      dede_user_id: cookies.DedeUserID
    }, cookieFile)
    outputJson(io, {
      ok: true,
      code: 0,
      message: '登录成功',
      requestId,
      data: { mid: cookies.DedeUserID ?? null }
    })
    return 0
  } catch (error) {
    if (error && typeof error === 'object' && !error.requestId) {
      error.requestId = requestId
    }
    throw error
  }
}

export async function runCli(argv, io = { stdout: process.stdout, stderr: process.stderr }) {
  let parsed
  try {
    parsed = parseArgs(argv)
  } catch (error) {
    if (error && typeof error === 'object' && error.code === 'BAD_ARGUMENTS') {
      return usageError(io, error.message)
    }
    throw error
  }
  const { command, flags, positional } = parsed
  if (!command || command === 'help' || command === '--help') {
    io.stdout.write(USAGE)
    return 0
  }
  if (!COMMANDS.has(command)) {
    io.stderr.write(`未知命令: ${command}\n${USAGE}`)
    return 2
  }
  if (flags.help) {
    io.stdout.write(USAGE)
    return 0
  }
  const cookieFile = flags['cookie-file']
  if (cookieFile !== undefined && (typeof cookieFile !== 'string' || cookieFile.trim() === '')) {
    return usageError(io, '--cookie-file 需要一个文件路径')
  }
  const invalidParams = requiredError(command, flags, positional)
  if (invalidParams) {
    return usageError(io, invalidParams)
  }
  if (command === 'auth' && (flags.login === true || positional[0] === 'login')) {
    return runLogin(flags, io)
  }
  // web-search / web-read 不需要 B 站登录凭据
  const cookie = ['web-search', 'web-read'].includes(command) ? '' : cookieHeader(readCredentials(cookieFile))

  if (command === 'auth') {
    outputJson(io, await authStatus({ cookie }))
    return 0
  }
  if (command === 'popular') {
    outputJson(io, await readPopular({
      ps: integerFlag(flags.ps),
      pn: integerFlag(flags.pn),
      cookie
    }))
    return 0
  }
  if (command === 'watch-deep') {
    outputJson(io, await watchDeep({
      bvid: positional[0],
      cookie,
      keepVideo: flags['keep-video'] === true,
      maxDurationSec: integerFlag(flags['max-duration']) ?? 0
    }))
    return 0
  }
  if (command === 'watch') {
    outputJson(io, await watchVideo({
      bvid: positional[0],
      cookie,
      maxChars: integerFlag(flags['max-chars']),
      commentLimit: integerFlag(flags.comments),
      lang: flags.lang,
      visual: flags.visual === true || flags.visual === 'true',
      frames: integerFlag(flags.frames),
      ffmpeg: typeof flags.ffmpeg === 'string' ? flags.ffmpeg : undefined
    }))
    return 0
  }
  if (command === 'comments') {
    outputJson(io, await readVideoComments({
      bvid: positional[0],
      sort: flags.sort,
      ps: integerFlag(flags.ps),
      pn: integerFlag(flags.pn),
      cookie
    }))
    return 0
  }
  if (command === 'thread') {
    outputJson(io, await readThread({
      oid: flags.oid,
      root: flags.root,
      type: integerFlag(flags.type),
      bvid: flags.bvid,
      ps: integerFlag(flags.ps),
      pn: integerFlag(flags.pn),
      cookie
    }))
    return 0
  }
  if (command === 'dynamic-comments') {
    outputJson(io, await readDynamicComments({
      dynamicId: positional[0],
      type: integerFlag(flags.type),
      sort: flags.sort,
      ps: integerFlag(flags.ps),
      pn: integerFlag(flags.pn),
      cookie
    }))
    return 0
  }
  if (command === 'dm') {
    if (flags.sessions) {
      outputJson(io, await listSessions({ cookie }))
    } else {
      outputJson(io, await readMessages({
        cookie,
        talkerId: flags.talker,
        sessionType: Number(flags['session-type'] ?? 1),
        size: Number(flags.size ?? 20)
      }))
    }
    return 0
  }
  if (command === 'msgfeed') {
    outputJson(io, await readMsgfeed({
      kind: positional[0],
      ps: integerFlag(flags.ps) ?? 20,
      pn: integerFlag(flags.pn) ?? 1,
      cookie
    }))
    return 0
  }
  if (command === 'dm-send') {
    outputJson(io, await sendDm({
      toUid: flags.to,
      message: flags.message,
      dry: flags.dry,
      go: flags.go,
      cookie
    }))
    return 0
  }
  if (command === 'comment') {
    outputJson(io, await postComment({
      oid: flags.oid,
      bvid: flags.bvid,
      message: flags.message,
      root: flags.root,
      parent: flags.parent,
      type: integerFlag(flags.type),
      atNameToMid: flags['at-mid'] && flags['at-name'] ? { [flags['at-name']]: flags['at-mid'] } : undefined,
      dry: flags.dry,
      go: flags.go,
      cookie
    }))
    return 0
  }
  if (command === 'dynamic') {
    if (flags.rm) {
      outputJson(io, await removeDynamic({
        dynamicId: flags.id,
        dry: flags.dry,
        go: flags.go,
        cookie
      }))
      return 0
    }
    outputJson(io, await postDynamic({
      text: flags.text,
      atMid: flags['at-mid'],
      atName: flags['at-name'],
      dry: flags.dry,
      go: flags.go,
      cookie
    }))
    return 0
  }
  if (command === 'like') {
    outputJson(io, await decideLike({
      bvid: flags.bvid,
      check: flags.check,
      dry: flags.dry,
      go: flags.go,
      like: !flags.unlike,
      cookie
    }))
    return 0
  }
  if (command === 'fav') {
    outputJson(io, await dealFavorite({
      aid: flags.aid,
      mediaId: flags.media,
      add: !flags.del,
      dry: flags.dry,
      go: flags.go,
      cookie
    }))
    return 0
  }
  if (command === 'web-search') {
    outputJson(io, await webSearch({
      query: flags.q ?? flags.query,
      limit: integerFlag(flags.limit) ?? 5
    }))
    return 0
  }
  if (command === 'web-read') {
    outputJson(io, await webRead({
      url: flags.url ?? positional[0],
      maxChars: integerFlag(flags['max-chars']) ?? 2000
    }))
    return 0
  }
  if (command === 'follow') {
    outputJson(io, await modifyFollow({
      fid: flags.fid,
      follow: !flags.unfollow,
      dry: flags.dry,
      go: flags.go,
      cookie
    }))
    return 0
  }
  // 兜底：COMMANDS 与分发分支未来不一致时不能静默成功。
  return usageError(io, `命令未实现: ${command}`)
}
