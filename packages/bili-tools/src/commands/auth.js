import { BiliError, newRequestId, mixinKeyFrom } from '@fishtank/shared'
import { requestJson } from '../http-client.js'

export async function authStatus({ cookie, fetchImpl = fetch, requestId = newRequestId() }) {
  const nav = await requestJson({
    url: 'https://api.bilibili.com/x/web-interface/nav',
    cookie,
    fetchImpl
  })
  const data = nav.data ?? {}
  if (nav.code !== 0 || !data.isLogin) {
    throw new BiliError('NOT_LOGGED_IN', `未登录：code=${nav.code} ${nav.message ?? ''}`)
  }
  return {
    ok: true,
    code: 0,
    message: 'OK',
    requestId,
    data: {
      mid: data.mid,
      uname: data.uname,
      level: data.level_info?.current_level ?? null,
      wbiKeys: data.wbi_img
        ? {
            imgKey: String(data.wbi_img.img_url).split('/').at(-1).split('.')[0],
            subKey: String(data.wbi_img.sub_url).split('/').at(-1).split('.')[0],
            mixinKey: mixinKeyFrom(data.wbi_img)
          }
        : null
    }
  }
}
