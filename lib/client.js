/**
 * bili-fishtank — browser half.
 *
 * Registers the settings.section shown under DSH's third-party settings page.
 * The panel is a small status + configuration UI; all data comes from the
 * Host half through /bili-fishtank/*.
 */
window.__ModuleLoader__.load({
  id: 'bili-fishtank',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useEffect, useState } = React

    const API = '/bili-fishtank'
    const CSS = `
      .bf-root { max-width: 720px; display: flex; flex-direction: column; gap: 16px; color: var(--dsw-alias-label-primary); font-size: 13px; padding-bottom: 8px; }
      .bf-hero { display: flex; align-items: center; gap: 12px; }
      .bf-logo { width: 42px; height: 42px; flex: none; object-fit: cover; border-radius: 10px; }
      .bf-heroText { flex: 1; min-width: 0; }
      .bf-title { font-size: 16px; font-weight: 650; line-height: 1.3; }
      .bf-sub { margin-top: 3px; color: var(--dsw-alias-label-tertiary); font-size: 12px; line-height: 1.5; }
      .bf-badge { border: 1px solid var(--dsw-alias-border-l2); border-radius: 999px; padding: 3px 9px; font-size: 11px; white-space: nowrap; }
      .bf-badge.on { color: var(--dsw-alias-state-business-primary); border-color: var(--dsw-alias-state-business-primary); }
      .bf-tabs { display: flex; gap: 18px; border-bottom: 1px solid var(--dsw-alias-border-l2); }
      .bf-tab { border: 0; background: transparent; color: var(--dsw-alias-label-tertiary); font: inherit; font-size: 13px; padding: 7px 0; cursor: pointer; border-bottom: 2px solid transparent; margin-bottom: -1px; }
      .bf-tab.active { color: var(--dsw-alias-label-primary); font-weight: 600; border-bottom-color: var(--dsw-alias-state-business-primary); }
      .bf-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
      .bf-card { border: 1px solid var(--dsw-alias-border-l2); border-radius: 10px; padding: 10px 12px; background: var(--dsw-alias-bg-layer-3); min-width: 0; }
      .bf-label { color: var(--dsw-alias-label-tertiary); font-size: 11px; margin-bottom: 4px; }
      .bf-value { font-size: 14px; word-break: break-word; }
      .bf-mono { font-family: ui-monospace, Consolas, monospace; font-size: 12px; }
      .bf-actions { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
      .bf-btn { border: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-3); color: var(--dsw-alias-label-primary); border-radius: 8px; padding: 6px 14px; font: inherit; font-size: 13px; cursor: pointer; }
      .bf-btn:disabled { opacity: .55; cursor: default; }
      .bf-btn.primary { border-color: var(--dsw-alias-state-business-primary); color: var(--dsw-alias-state-business-primary); }
      .bf-btn.danger { border-color: var(--dsw-alias-state-error-primary, #d33); color: var(--dsw-alias-state-error-primary, #d33); }
      .bf-notice { border: 1px solid var(--dsw-alias-border-l2); border-radius: 8px; padding: 8px 10px; font-size: 12px; line-height: 1.55; color: var(--dsw-alias-label-tertiary); background: var(--dsw-alias-bg-layer-2); }
      .bf-error { color: var(--dsw-alias-state-error-primary, #d33); font-size: 12px; line-height: 1.5; }
      .bf-ok { color: var(--dsw-alias-state-business-primary); font-size: 12px; }
      .bf-section { display: flex; flex-direction: column; gap: 10px; }
      .bf-sectionTitle { font-size: 12px; font-weight: 650; color: var(--dsw-alias-label-secondary); }
      .bf-field { display: flex; flex-direction: column; gap: 5px; }
      .bf-fieldLabel { font-size: 12px; font-weight: 600; }
      .bf-hint { font-size: 11px; line-height: 1.55; color: var(--dsw-alias-label-tertiary); }
      .bf-input, .bf-textarea { border: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-3); color: var(--dsw-alias-label-primary); border-radius: 8px; padding: 7px 10px; font: inherit; font-size: 13px; box-sizing: border-box; width: 100%; outline: none; }
      .bf-input:focus, .bf-textarea:focus { border-color: var(--dsw-alias-state-business-primary); }
      .bf-textarea { resize: vertical; min-height: 60px; line-height: 1.5; }
      .bf-two { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
      .bf-switchRow { display: flex; align-items: center; justify-content: space-between; gap: 12px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 8px; padding: 8px 10px; background: var(--dsw-alias-bg-layer-3); }
      .bf-switchText { display: flex; flex-direction: column; gap: 2px; }
      .bf-switch { width: 36px; height: 20px; border-radius: 999px; border: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-1); position: relative; cursor: pointer; flex: none; }
      .bf-switch.on { background: var(--dsw-alias-state-business-primary); border-color: var(--dsw-alias-state-business-primary); }
      .bf-knob { position: absolute; top: 2px; left: 2px; width: 14px; height: 14px; border-radius: 50%; background: var(--dsw-alias-bg-layer-3); transition: left .15s ease; }
      .bf-switch.on .bf-knob { left: 18px; background: #fff; }
      .bf-foot { color: var(--dsw-alias-label-tertiary); font-size: 11px; line-height: 1.6; word-break: break-all; }
      .bf-row { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
      .bf-account { display: flex; flex-direction: column; gap: 12px; }
      .bf-qrBox { display: flex; gap: 16px; align-items: flex-start; flex-wrap: wrap; }
      .bf-qr { width: 220px; height: 220px; padding: 10px; border-radius: 12px; background: #fff; border: 1px solid var(--dsw-alias-border-l2); box-sizing: border-box; }
      .bf-qrText { flex: 1; min-width: 200px; display: flex; flex-direction: column; gap: 8px; }
      .bf-accountName { font-size: 15px; font-weight: 650; }
      .bf-accountMeta { color: var(--dsw-alias-label-tertiary); font-size: 12px; }
      .bf-statusLine { font-size: 12px; color: var(--dsw-alias-label-secondary); }
      .bf-toolbar { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
      .bf-toolbar .bf-input { flex: 1; min-width: 160px; }
      .bf-memeGrid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
      .bf-memeCard { border: 1px solid var(--dsw-alias-border-l2); border-radius: 12px; padding: 12px 14px; background: var(--dsw-alias-bg-layer-3); cursor: pointer; display: flex; flex-direction: column; gap: 6px; min-width: 0; transition: border-color .15s ease, transform .15s ease; }
      .bf-memeCard:hover { border-color: var(--dsw-alias-state-business-primary); transform: translateY(-1px); }
      .bf-memeTitle { font-size: 14px; font-weight: 650; line-height: 1.35; word-break: break-word; }
      .bf-memeMeta { font-size: 11px; color: var(--dsw-alias-label-tertiary); line-height: 1.4; }
      .bf-memeSummary { font-size: 12px; line-height: 1.55; color: var(--dsw-alias-label-secondary); display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
      .bf-memeFoot { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; margin-top: 2px; }
      .bf-chip { border: 1px solid var(--dsw-alias-border-l2); border-radius: 999px; padding: 2px 8px; font-size: 10px; color: var(--dsw-alias-label-tertiary); white-space: nowrap; }
      .bf-chip.used { color: var(--dsw-alias-state-business-primary); border-color: var(--dsw-alias-state-business-primary); }
      .bf-memeDetail { display: flex; flex-direction: column; gap: 12px; }
      .bf-memeDetailHead { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }
      .bf-memeDetailTitle { font-size: 18px; font-weight: 700; line-height: 1.3; }
      .bf-memeDetailMeta { font-size: 11px; color: var(--dsw-alias-label-tertiary); }
      .bf-cover { width: 100%; max-width: 520px; border-radius: 10px; border: 1px solid var(--dsw-alias-border-l2); display: block; }
      .bf-memeBlock { display: flex; flex-direction: column; gap: 5px; }
      .bf-memeBlockTitle { font-size: 12px; font-weight: 650; color: var(--dsw-alias-label-secondary); }
      .bf-memeBody { font-size: 13px; line-height: 1.65; color: var(--dsw-alias-label-primary); white-space: pre-wrap; word-break: break-word; }
      .bf-link { color: var(--dsw-alias-state-business-primary); text-decoration: none; word-break: break-all; }
      .bf-pager { display: flex; gap: 8px; align-items: center; justify-content: center; }
      .bf-cardHead { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; margin-bottom: 2px; }
      .bf-cardSub { font-size: 11px; color: var(--dsw-alias-label-tertiary); }
      .bf-driveCard { display: flex; flex-direction: column; gap: 6px; }
      .bf-driveRow { display: flex; align-items: center; gap: 8px; }
      .bf-driveLabel { width: 30px; flex: none; font-size: 11px; color: var(--dsw-alias-label-tertiary); }
      .bf-driveTrack { flex: 1; height: 6px; border-radius: 999px; background: var(--dsw-alias-bg-layer-1); overflow: hidden; }
      .bf-driveFill { display: block; height: 100%; border-radius: 999px; background: var(--dsw-alias-state-business-primary); opacity: .75; }
      .bf-driveFill.boredom { background: var(--dsw-alias-state-warning-primary, #d68a1a); }
      .bf-driveFill.energy { background: var(--dsw-alias-label-secondary); }
      .bf-driveVal { width: 34px; text-align: right; font-size: 11px; color: var(--dsw-alias-label-tertiary); font-variant-numeric: tabular-nums; }
      .bf-grid3 { grid-template-columns: repeat(3, minmax(0, 1fr)); }
      .bf-quotaTrack { margin-top: 6px; height: 4px; border-radius: 999px; background: var(--dsw-alias-bg-layer-1); overflow: hidden; }
      .bf-quotaFill { display: block; height: 100%; border-radius: 999px; background: var(--dsw-alias-state-business-primary); opacity: .7; }
      .bf-actionList { border: 1px solid var(--dsw-alias-border-l2); border-radius: 10px; background: var(--dsw-alias-bg-layer-3); overflow: hidden; }
      .bf-actionItem { display: flex; gap: 8px; align-items: baseline; padding: 7px 10px; border-top: 1px solid var(--dsw-alias-border-l2); font-size: 12px; }
      .bf-actionItem:first-child { border-top: 0; }
      .bf-actionTime { color: var(--dsw-alias-label-tertiary); font-variant-numeric: tabular-nums; flex: none; }
      .bf-actionType { flex: none; font-weight: 600; }
      .bf-actionDetail { min-width: 0; color: var(--dsw-alias-label-secondary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    `

    async function request(path, options) {
      const response = await fetch(API + path, { cache: 'no-store', ...options })
      let body
      try {
        body = await response.json()
      } catch {
        throw new Error(`HTTP ${response.status}`)
      }
      if (!response.ok || body?.ok === false) throw new Error(body?.message || `HTTP ${response.status}`)
      return body
    }

    function WhaleLogo() {
      return h('img', { className: 'bf-logo', src: `${API}/icon`, alt: '小鲸鱼月汐' })
    }

    function Metric(props) {
      return h('div', { className: 'bf-card' },
        h('div', { className: 'bf-label' }, props.label),
        h('div', { className: 'bf-value' }, props.value)
      )
    }

    function Switch(props) {
      return h('button', {
        type: 'button',
        className: `bf-switch ${props.checked ? 'on' : ''}`,
        role: 'switch',
        'aria-checked': props.checked,
        disabled: props.disabled,
        onClick: () => props.onChange(!props.checked)
      }, h('span', { className: 'bf-knob' }))
    }

    function Field(props) {
      return h('label', { className: 'bf-field' },
        h('span', { className: 'bf-fieldLabel' }, props.label),
        props.children,
        props.hint ? h('span', { className: 'bf-hint' }, props.hint) : null
      )
    }

    const ACTION_LABELS = {
      watch: '看视频', comment: '顶楼评论', reply: '回复', dm: '主动私信', share: '私信分享', share_comment: '评论区@主人',
      web_search: '联网搜索', web_read: '读网页',
      dynamic: '主动动态', diary: '写日记', remember: '记住', learn_meme: '学梗',
      browse: '刷热门', read_comments: '看评论', idle: '发呆'
    }

    function clockText(at) {
      try {
        return new Date(at).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false })
      } catch {
        return ''
      }
    }

    function DriveBar(props) {
      const value = Math.max(0, Math.min(1, Number(props.value ?? 0)))
      return h('div', { className: 'bf-driveRow' },
        h('span', { className: 'bf-driveLabel' }, props.label),
        h('span', { className: 'bf-driveTrack' },
          h('span', { className: `bf-driveFill ${props.tone ?? ''}`, style: { width: `${Math.round(value * 100)}%` } })
        ),
        h('span', { className: 'bf-driveVal' }, value.toFixed(2))
      )
    }

    function Quota(props) {
      const used = Number(props.used ?? 0)
      const max = Number(props.max ?? 0)
      const pct = max > 0 ? Math.min(100, Math.round((used / max) * 100)) : 0
      return h('div', { className: 'bf-card' },
        h('div', { className: 'bf-label' }, props.label),
        h('div', { className: 'bf-value' }, `${used} / ${max}`),
        h('div', { className: 'bf-quotaTrack' }, h('span', { className: 'bf-quotaFill', style: { width: `${pct}%` } }))
      )
    }

    function Overview(props) {
      const { data, busy, onToggle, update, checkingUpdate, updating, installedUpdate } = props
      const mood = data?.mood ?? {}
      const drives = data?.drives ?? {}
      const quotas = data?.quotas ?? {}
      const actions = Array.isArray(data?.recentActions) ? data.recentActions : []
      const watched = data?.lastWatched
      const quotaItems = [
        ['comments', '主动评论'],
        ['shares', '私信分享'],
        ['mentionShares', '评论区@主人'],
        ['dynamics', '主动动态'],
        ['watches', '看视频'],
        ['diaries', '日记'],
        ['dmProactive', '主动私信']
      ]
      return h('div', { className: 'bf-section' },
        h('div', { className: 'bf-card bf-driveCard' },
          h('div', { className: 'bf-cardHead' },
            h('span', { className: 'bf-sectionTitle' }, '当下状态'),
            h('span', { className: 'bf-cardSub' }, data?.driveNarration ?? '')
          ),
          h(DriveBar, { label: '精力', value: drives.energy, tone: 'energy' }),
          h(DriveBar, { label: '社交', value: drives.social, tone: 'social' }),
          h(DriveBar, { label: '无聊', value: drives.boredom, tone: 'boredom' }),
          h(DriveBar, { label: '好奇', value: drives.curiosity, tone: 'curious' })
        ),
        h('div', { className: 'bf-sectionTitle' }, '今日额度'),
        h('div', { className: 'bf-grid bf-grid3' },
          ...quotaItems.map(([key, label]) => h(Quota, {
            key,
            label,
            used: quotas[key]?.used,
            max: quotas[key]?.max
          }))
        ),
        data?.metrics
          ? h('div', { className: 'bf-notice' },
              `近 24 小时：醒来 ${data.metrics.wakes24h ?? 0} 次 · 发呆比例 ${Math.round((data.metrics.idleRate ?? 0) * 100)}% · 平均 ${data.metrics.avgSteps ?? 0} 步 · 工具失败率 ${Math.round((data.metrics.toolErrorRate ?? 0) * 100)}%`,
              ` · 记忆 ${data.metrics.memories ?? 0} 条 · 经验 ${data.metrics.lessons ?? 0} 条 · 今日搜索 ${data.metrics.webSearchesToday ?? 0} 次 · 主动私信 ${data.metrics.dmProactiveToday ?? 0} 条`
            )
          : null,
        h('div', { className: 'bf-grid' },
          h(Metric, { label: '心情', value: `愉悦 ${Number(mood.valence ?? 0).toFixed(2)} · 烦躁 ${Number(mood.irritation ?? 0).toFixed(2)}` }),
          h(Metric, { label: '用户档案', value: String(data?.users ?? 0) }),
          h(Metric, { label: '记忆 / 热梗', value: `${data?.memories ?? 0} / ${data?.yuexiMemes ?? data?.memes ?? 0}` }),
          h(Metric, { label: '最近观看', value: watched ? `《${watched.title}》` : '还没看' }),
          h(Metric, { label: '会话', value: data?.sessionId ? h('span', { className: 'bf-mono' }, data.sessionId) : '尚未建立' })
        ),
        h('div', { className: 'bf-sectionTitle' }, '最近动作'),
        actions.length > 0
          ? h('div', { className: 'bf-actionList' },
              ...actions.slice(0, 8).map((action, index) => h('div', { className: 'bf-actionItem', key: `${action.at}-${index}` },
                h('span', { className: 'bf-actionTime' }, clockText(action.at)),
                h('span', { className: 'bf-actionType' }, ACTION_LABELS[action.type] ?? action.type),
                h('span', { className: 'bf-actionDetail' }, action.detail || '')
              ))
            )
          : h('div', { className: 'bf-notice' }, '还没有动作记录；她做了什么会按时间倒序列在这里。'),
        h('div', { className: 'bf-notice' },
          '生活循环：',
          data?.lifeLoop?.enabled ? '已启用' : '未启用',
          ` · 心跳间隔 ${Math.round(Number(data?.lifeLoop?.heartbeatMs ?? 2700000) / 60000)} 分钟`,
          ` · 驱力唤醒 ${data?.lifeLoop?.driveWakeEnabled === false ? '关' : '开'}`,
          ` · 夜间静默 ${data?.lifeLoop?.nightQuiet === false ? '关' : '开'}`,
          ` · 上次醒来 ${data?.lastLifeWakeAt ? clockText(data.lastLifeWakeAt) : '—'}`,
          Array.isArray(data?.intentions) && data.intentions.length > 0
            ? ` · 打算：${data.intentions.map((item) => item.what).join('；')}`
            : '',
          data?.lastLifeReview ? ` · 上次复盘：${data.lastLifeReview}` : ''
        ),
        h('div', { className: 'bf-notice' },
          '她现在的兴趣：',
          data?.interests?.length ? data.interests.join('、') : '还在自己摸索，先从热门里随机看。'
        ),
        h('div', { className: 'bf-actions' },
          h('button', {
            className: `bf-btn ${data?.paused ? 'primary' : 'danger'}`,
            disabled: busy || !data,
            onClick: () => onToggle(data?.paused ? 'resume' : 'pause')
          }, data?.paused ? '恢复运行' : '暂停运行'),
          h('button', { className: 'bf-btn', disabled: busy, onClick: props.onRefresh }, '刷新'),
          h('button', {
            className: 'bf-btn',
            disabled: busy || !data?.lifeLoop?.enabled,
            title: data?.lifeLoop?.enabled ? '立刻跑一次生活循环（会调用模型）' : '先在配置里开启生活循环',
            onClick: props.onWake
          }, '醒一次'),
          h('button', { className: 'bf-btn', disabled: checkingUpdate, onClick: props.onCheckUpdate }, checkingUpdate ? '检查中…' : '检查更新')
        ),
        installedUpdate
          ? h('div', { className: 'bf-notice' },
              `已更新到 ${installedUpdate.version}（${String(installedUpdate.commit ?? '').slice(0, 7)}），重启 DSH 后生效。`)
          : update
            ? h('div', { className: update.updateAvailable ? 'bf-notice' : 'bf-foot' },
                update.error
                  ? `检查更新失败：${update.error}`
                  : update.updateAvailable
                    ? h('div', { className: 'bf-section' },
                        h('div', null, `发现新版本 ${update.latestVersion}（${String(update.latestCommit ?? '').slice(0, 7)}）。`),
                        h('div', { className: 'bf-actions' },
                          h('button', { className: 'bf-btn primary', disabled: updating, onClick: props.onInstallUpdate }, updating ? '更新中…' : `下载并安装 ${update.latestVersion}`),
                          h('span', { className: 'bf-hint' }, '安装后需重启 DSH 才会加载新版本。')
                        )
                      )
                    : `已是最新版本 ${update.currentVersion ?? data?.version ?? ''}`)
            : null,
        h('div', { className: 'bf-notice' },
          '暂停只停止新的轮询、回复和主动动态，不会删除记忆或日记。配置修改后下一轮 tick 生效；API Key 保存后立即用于新增记忆。'
        ),
        h('div', { className: 'bf-foot' },
          '配置文件：',
          h('span', { className: 'bf-mono' }, data?.configPath ?? '~/.dsh/whale-bili/config.json'),
          h('br'),
          '人设文件：',
          h('span', { className: 'bf-mono' }, data?.personaPath ?? '~/.dsh/whale-bili/persona.md'),
          h('br'),
          '调试日志：',
          h('span', { className: 'bf-mono' }, data?.logPath ?? '~/.dsh/whale-bili/logs/all.log'),
          data ? `（${data.logEnabled ? '已开启' : '关闭'}）` : '',
          h('br'),
          '私信长连接：',
          data?.dmPushEnabled
            ? `${data?.dmPush?.phase ?? 'unknown'}${data?.dmPush?.lastError ? `（${data.dmPush.lastError}）` : ''}`
            : '关闭'
        )
      )
    }

    function ConfigForm(props) {
      const { config, onChange, onSave, onClearKey, saving, saved, error, hasApiKey } = props
      const toggle = (key) => (value) => onChange({ ...config, [key]: value })
      const number = (key) => (event) => onChange({ ...config, [key]: event.target.value })
      return h('div', { className: 'bf-section' },
        h('div', { className: 'bf-sectionTitle' }, '身份与关系'),
        h('div', { className: 'bf-two' },
          h(Field, { label: '主人 UID', hint: '主人发言会优先回复；留空则不启用主人优先。' },
            h('input', { className: 'bf-input', value: config.ownerUid ?? '', placeholder: '例如 123456789', onChange: (e) => onChange({ ...config, ownerUid: e.target.value }) })
          ),
          h(Field, { label: '自己的 UID', hint: '留空会自动读取登录账号，用于过滤自己发的消息。' },
            h('input', { className: 'bf-input', value: config.selfUid ?? '', placeholder: '自动', onChange: (e) => onChange({ ...config, selfUid: e.target.value }) })
          )
        ),
        h(Field, { label: '主人昵称', hint: '评论区 @ 主人时使用；留空会自动从 B 站查询。' },
          h('input', { className: 'bf-input', value: config.ownerName ?? '', placeholder: '主人昵称', onChange: (e) => onChange({ ...config, ownerName: e.target.value }) })
        ),
        h('div', { className: 'bf-sectionTitle' }, '行为'),
        h('div', { className: 'bf-two' },
          h(Field, { label: '每次最多回复', hint: '每次轮询最多调用几次模型，避免评论积压造成调用爆发。' },
            h('input', { className: 'bf-input', type: 'number', min: 0, max: 10, value: config.maxReplyPrompts ?? 2, onChange: number('maxReplyPrompts') })
          ),
          h(Field, { label: '每日主动评论上限', hint: '她自己刷视频后，每天最多考虑回复几条评论；0 表示只观察不互动。' },
            h('input', { className: 'bf-input', type: 'number', min: 0, max: 50, value: config.autonomousRepliesPerDay ?? 5, onChange: number('autonomousRepliesPerDay') })
          )
        ),
        h(Field, { label: '两次主动评论最小间隔（分钟）', hint: '避免连续在评论区出现；默认 30 分钟。' },
          h('input', {
            className: 'bf-input',
            type: 'number',
            min: 0,
            max: 1440,
            value: Math.round((config.autonomousReplyGapMs ?? 1800000) / 60000),
            onChange: (e) => onChange({ ...config, autonomousReplyGapMs: Number(e.target.value) * 60000 })
          })
        ),
        h(Field, { label: '每日回复主人私信上限', hint: '0 表示不回复私信；只发 ownerUid，且需要双方互关。' },
          h('input', { className: 'bf-input', type: 'number', min: 0, max: 100, value: config.dmReplyDailyMax ?? 10, onChange: number('dmReplyDailyMax') })
        ),
        h(Field, { label: '分享渠道', hint: 'dm 私信发给主人；comment 在视频下发主评论并 @ 主人；both 由她自己选。' },
          h('select', {
            className: 'bf-input',
            value: config.shareChannel ?? 'both',
            onChange: (e) => onChange({ ...config, shareChannel: e.target.value })
          },
            h('option', { value: 'both' }, '两者都可能'),
            h('option', { value: 'dm' }, '私信主人'),
            h('option', { value: 'comment' }, '视频评论')
          )
        ),
        h('div', { className: 'bf-two' },
          h(Field, { label: '每日分享上限', hint: '私信/评论分享共用这个额度。' },
            h('input', { className: 'bf-input', type: 'number', min: 0, max: 20, value: config.shareDailyMax ?? 3, onChange: number('shareDailyMax') })
          ),
          h(Field, { label: '分享最小间隔（分钟）' },
            h('input', {
              className: 'bf-input',
              type: 'number',
              min: 1,
              max: 1440,
              value: Math.round((config.shareGapMs ?? 7200000) / 60000),
              onChange: (e) => onChange({ ...config, shareGapMs: Number(e.target.value) * 60000 })
            })
          )
        ),
        h(Field, { label: 'SiliconFlow API Key', hint: hasApiKey ? '已配置。留空表示不修改。' : '留空则使用关键词记忆。' },
          h('input', { className: 'bf-input', type: 'password', value: config.siliconflowApiKey ?? '', placeholder: hasApiKey ? '已配置，留空不修改' : 'sk-...', onChange: (e) => onChange({ ...config, siliconflowApiKey: e.target.value }) })
        ),
        h('div', { className: 'bf-sectionTitle' }, '生活循环（实验，下一阶段接入工具调度）'),
        h('div', { className: 'bf-two' },
          h(Field, { label: '心跳间隔（分钟）', hint: '空闲时每隔多久醒来一次，看要不要做点什么。' },
            h('input', {
              className: 'bf-input',
              type: 'number',
              min: 10,
              max: 360,
              value: Math.round((config.lifeHeartbeatMs ?? 2700000) / 60000),
              onChange: (e) => onChange({ ...config, lifeHeartbeatMs: Number(e.target.value) * 60000 })
            })
          ),
          h(Field, { label: '每次唤醒最多工具调用', hint: '防止一次醒来做太多事。' },
            h('input', { className: 'bf-input', type: 'number', min: 1, max: 10, value: config.lifeMaxToolCalls ?? 3, onChange: number('lifeMaxToolCalls') })
          )
        ),
        ...['lifeLoopEnabled', 'lifeDriveWakeEnabled', 'lifeNightQuiet'].map((key) => h('div', { className: 'bf-switchRow', key },
          h('div', { className: 'bf-switchText' },
            h('span', { className: 'bf-fieldLabel' }, {
              lifeLoopEnabled: '生活循环（自主决定做什么）',
              lifeDriveWakeEnabled: '驱力唤醒（无聊/想说话时主动醒来）',
              lifeNightQuiet: '夜间静默'
            }[key]),
            h('span', { className: 'bf-hint' }, {
              lifeLoopEnabled: '开启后给模型一套工具与额度，由她自己决定看视频、评论、分享或发呆。',
              lifeDriveWakeEnabled: 'boredom / social 过阈值时自动唤醒；关闭后只靠事件与心跳。',
              lifeNightQuiet: '北京时间 00:30–07:30 不主动做新动作（仍会回复别人）。'
            }[key])
          ),
          h(Switch, { checked: config[key] === true, onChange: toggle(key), disabled: saving })
        )),
        ...['proactive', 'browseEnabled', 'dmReplyEnabled', 'dmPushEnabled', 'shareEnabled', 'memoryEnabled', 'diaryEnabled', 'memeEnabled', 'logEnabled'].map((key) => h('div', { className: 'bf-switchRow', key },
          h('div', { className: 'bf-switchText' },
            h('span', { className: 'bf-fieldLabel' }, {
              proactive: '主动发动态',
              browseEnabled: '刷热门视频',
              dmReplyEnabled: '回复主人私信',
              dmPushEnabled: '私信长连接（实验）',
              shareEnabled: '分享她喜欢的视频',
              memoryEnabled: '记忆提取',
              diaryEnabled: '写日记',
              memeEnabled: '热梗学习',
              logEnabled: '调试日志（all.log）'
            }[key]),
            h('span', { className: 'bf-hint' }, {
              proactive: '夜间按概率醒来，写日常或观后感。',
              browseEnabled: '自己刷热门、按兴趣挑视频，并读该视频的评论。',
              dmReplyEnabled: '只回复 ownerUid 的私信；需要双方互关，受每日上限约束。',
              dmPushEnabled: 'WebSocket 推送，收到通知立即拉取；失败仍保留轮询兜底。',
              shareEnabled: '看到喜欢的视频，主动私信主人或在评论区分享，可能 @ 主人。',
              memoryEnabled: '从评论和私信里提取长期记忆。',
              diaryEnabled: '从最近事件写一篇私人日记。',
              memeEnabled: '从评论区统计并学习新梗。',
              logEnabled: '写 JSONL 调试日志，包含提示词和模型回复；凭据字段会自动脱敏。'
            }[key])
          ),
          h(Switch, { checked: config[key] !== false, onChange: toggle(key), disabled: saving })
        )),
        h('div', { className: 'bf-actions' },
          h('button', { className: 'bf-btn primary', disabled: saving, onClick: onSave }, saving ? '保存中…' : '保存配置'),
          saved ? h('span', { className: 'bf-ok' }, '已保存') : null,
          hasApiKey ? h('button', { className: 'bf-btn', disabled: saving, onClick: onClearKey }, '清除 API Key') : null
        ),
        error ? h('div', { className: 'bf-error' }, error) : null,
        h('div', { className: 'bf-foot' },
          '保存会写入 ',
          h('span', { className: 'bf-mono' }, '~/.dsh/whale-bili/config.json'),
          '；修改轮询/心跳间隔建议重启 DSH。'
        )
      )
    }

    function AccountPanel() {
      const [auth, setAuth] = useState(null)
      const [qr, setQr] = useState(null)
      const [status, setStatus] = useState('')
      const [error, setError] = useState('')
      const [busy, setBusy] = useState(false)
      const [showQr, setShowQr] = useState(false)

      async function loadAuth() {
        try {
          const body = await request('/auth/status')
          setAuth(body.data)
          setError('')
        } catch (err) {
          setError(String(err?.message ?? err))
        }
      }

      useEffect(() => {
        loadAuth()
      }, [])

      async function start() {
        setBusy(true)
        setError('')
        setStatus('waiting')
        try {
          const body = await request('/auth/qr/start', { method: 'POST' })
          setQr(body.data)
          setShowQr(true)
        } catch (err) {
          setError(String(err?.message ?? err))
        } finally {
          setBusy(false)
        }
      }

      useEffect(() => {
        if (!qr) return undefined
        let cancelled = false
        const timer = setInterval(async () => {
          try {
            const body = await request(`/auth/qr/status?key=${encodeURIComponent(qr.qrcodeKey)}`)
            if (cancelled) return
            const next = body.data?.status
            if (next === 'success') {
              setQr(null)
              setShowQr(false)
              setStatus('success')
              await loadAuth()
            } else if (next === 'expired') {
              setQr(null)
              setStatus('expired')
              setError('二维码已失效，请重新生成')
            } else {
              setStatus(next ?? 'pending')
            }
          } catch (err) {
            if (!cancelled) setError(String(err?.message ?? err))
          }
        }, 2000)
        return () => {
          cancelled = true
          clearInterval(timer)
        }
      }, [qr])

      const statusText = {
        waiting: '等待扫码…',
        scanned: '已扫码，请在手机上确认',
        pending: '等待扫码…',
        expired: '二维码已失效',
        success: '登录成功'
      }[status] ?? ''

      if (auth?.loggedIn && !showQr) {
        return h('div', { className: 'bf-account' },
          h('div', { className: 'bf-card' },
            h('div', { className: 'bf-label' }, '当前账号'),
            h('div', { className: 'bf-accountName' }, auth.uname || 'B 站账号'),
            h('div', { className: 'bf-accountMeta' }, `UID ${auth.mid ?? '—'}${auth.level === null || auth.level === undefined ? '' : ` · Lv${auth.level}`}`)
          ),
          h('div', { className: 'bf-actions' },
            h('button', { className: 'bf-btn primary', disabled: busy, onClick: start }, '重新扫码登录')
          ),
          h('div', { className: 'bf-notice' },
            '扫码登录会写入 ~/.bili-ai/credentials.json，并自动把新账号 UID 写入 selfUid（如果原来是空的）。'
          ),
          error ? h('div', { className: 'bf-error' }, error) : null
        )
      }

      return h('div', { className: 'bf-account' },
        h('div', { className: 'bf-notice' }, '用 B 站手机客户端扫描二维码，并在手机上确认登录。'),
        qr
          ? h('div', { className: 'bf-qrBox' },
              h('img', { className: 'bf-qr', src: qr.dataUrl, alt: 'B 站登录二维码' }),
              h('div', { className: 'bf-qrText' },
                h('div', { className: 'bf-accountName' }, '扫码登录'),
                h('div', { className: 'bf-statusLine' }, statusText || '等待扫码…'),
                h('div', { className: 'bf-hint' }, '二维码约 3 分钟有效。扫码后如果一直不跳转，点“重新生成”。'),
                h('div', { className: 'bf-actions' },
                  h('button', { className: 'bf-btn', disabled: busy, onClick: start }, '重新生成'),
                  h('button', { className: 'bf-btn', disabled: busy, onClick: loadAuth }, '刷新状态')
                )
              )
            )
          : h('div', { className: 'bf-actions' },
              h('button', { className: 'bf-btn primary', disabled: busy, onClick: start }, busy ? '生成中…' : '生成登录二维码')
            ),
        error ? h('div', { className: 'bf-error' }, error) : null,
        h('div', { className: 'bf-foot' }, '凭据文件：~/.bili-ai/credentials.json（可用 BILI_CRED_PATH 覆盖）')
      )
    }

    function formatMemeTime(value) {
      if (!value) return ''
      const date = new Date(value)
      if (Number.isNaN(date.getTime())) return ''
      return date.toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
    }

    function MemeLibrary() {
      const [query, setQuery] = useState('')
      const [sort, setSort] = useState('recent')
      const [offset, setOffset] = useState(0)
      const [data, setData] = useState(null)
      const [detail, setDetail] = useState(null)
      const [loading, setLoading] = useState(false)
      const [error, setError] = useState('')
      const limit = 12

      async function load(nextOffset = offset, nextQuery = query, nextSort = sort) {
        setLoading(true)
        setError('')
        try {
          const body = await request(`/memes?q=${encodeURIComponent(nextQuery)}&sort=${nextSort}&limit=${limit}&offset=${nextOffset}`)
          setData(body.data)
          setOffset(nextOffset)
        } catch (err) {
          setError(String(err?.message ?? err))
        } finally {
          setLoading(false)
        }
      }

      useEffect(() => {
        load(0)
      }, [])

      async function open(item) {
        setError('')
        try {
          const body = await request(`/memes/detail?title=${encodeURIComponent(item.term)}`)
          setDetail(body.data)
        } catch {
          setDetail(item)
        }
      }

      if (detail) {
        const sourceVideo = detail.sourceVideo?.bvid
          ? `https://www.bilibili.com/video/${detail.sourceVideo.bvid}`
          : null
        return h('div', { className: 'bf-memeDetail' },
          h('div', { className: 'bf-memeDetailHead' },
            h('button', { className: 'bf-btn', onClick: () => setDetail(null) }, '← 返回'),
            h('div', { className: 'bf-memeDetailTitle' }, detail.term),
            h('span', { className: 'bf-chip used' }, `用过 ${detail.usedCount ?? 0} 次`)
          ),
          h('div', { className: 'bf-memeDetailMeta' },
            `最后使用 ${formatMemeTime(detail.lastUsedAt) || '—'} · 入库 ${formatMemeTime(detail.createdAt) || '—'}`,
            detail.sources?.length ? ` · 来源 ${detail.sources.join(' + ')}` : ''
          ),
          detail.tags?.length
            ? h('div', { className: 'bf-memeFoot' }, detail.tags.map((tag) => h('span', { className: 'bf-chip', key: tag }, tag)))
            : null,
          detail.aliases?.length
            ? h('div', { className: 'bf-memeBlock' },
                h('div', { className: 'bf-memeBlockTitle' }, '别名'),
                h('div', { className: 'bf-memeBody' }, detail.aliases.join('、'))
              )
            : null,
          detail.keywords?.length
            ? h('div', { className: 'bf-memeBlock' },
                h('div', { className: 'bf-memeBlockTitle' }, '关键词'),
                h('div', { className: 'bf-memeBody' }, detail.keywords.join('、'))
              )
            : null,
          detail.coverUrl ? h('img', { className: 'bf-cover', src: detail.coverUrl, alt: detail.term }) : null,
          sourceVideo
            ? h('div', { className: 'bf-memeBlock' },
                h('div', { className: 'bf-memeBlockTitle' }, '来源视频'),
                h('a', { className: 'bf-link', href: sourceVideo, target: '_blank', rel: 'noreferrer' }, detail.sourceVideo.title || detail.sourceVideo.bvid)
              )
            : null,
          h('div', { className: 'bf-memeBlock' },
            h('div', { className: 'bf-memeBlockTitle' }, '含义'),
            h('div', { className: 'bf-memeBody' }, detail.meaning || '—')
          ),
          h('div', { className: 'bf-memeBlock' },
            h('div', { className: 'bf-memeBlockTitle' }, '用法'),
            h('div', { className: 'bf-memeBody' }, detail.usage || '—')
          ),
          detail.tone
            ? h('div', { className: 'bf-memeBlock' },
                h('div', { className: 'bf-memeBlockTitle' }, '语气'),
                h('div', { className: 'bf-memeBody' }, detail.tone)
              )
            : null,
          error ? h('div', { className: 'bf-error' }, error) : null
        )
      }

      const items = data?.items ?? []
      const total = data?.total ?? 0
      return h('div', { className: 'bf-section' },
        h('div', { className: 'bf-toolbar' },
          h('input', {
            className: 'bf-input',
            value: query,
            placeholder: '搜索标题、含义或别名',
            onChange: (event) => setQuery(event.target.value),
            onKeyDown: (event) => { if (event.key === 'Enter') load(0, query, sort) }
          }),
          h('select', {
            className: 'bf-input',
            value: sort,
            onChange: (event) => { setSort(event.target.value); load(0, query, event.target.value) }
          },
            h('option', { value: 'recent' }, '最近使用'),
            h('option', { value: 'used' }, '使用最多')
          ),
          h('button', { className: 'bf-btn', disabled: loading, onClick: () => load(0, query, sort) }, loading ? '读取中…' : '搜索'),
          h('button', { className: 'bf-btn', disabled: loading, onClick: () => load(offset, query, sort) }, '刷新')
        ),
        error ? h('div', { className: 'bf-error' }, error) : null,
        items.length === 0
          ? h('div', { className: 'bf-notice' }, loading ? '正在读取月汐的梗库…' : '还没有用过的梗。等她在对话里接住一个梗，就会写进这里。')
          : h('div', { className: 'bf-memeGrid' },
              items.map((item) => h('div', {
                className: 'bf-memeCard',
                key: item.term,
                onClick: () => open(item)
              },
                h('div', { className: 'bf-memeTitle' }, item.term),
                h('div', { className: 'bf-memeMeta' },
                  `最后使用 ${formatMemeTime(item.lastUsedAt) || '—'}`,
                  item.sources?.length ? ` · ${item.sources.join(' + ')}` : ''
                ),
                h('div', { className: 'bf-memeSummary' }, item.meaning || item.usage || '（还没有释义）'),
                h('div', { className: 'bf-memeFoot' },
                  h('span', { className: 'bf-chip used' }, `用过 ${item.usedCount ?? 0} 次`),
                  (item.tags ?? []).slice(0, 3).map((tag) => h('span', { className: 'bf-chip', key: tag }, tag))
                )
              ))
            ),
        total > limit
          ? h('div', { className: 'bf-pager' },
              h('button', { className: 'bf-btn', disabled: loading || offset === 0, onClick: () => load(Math.max(0, offset - limit), query, sort) }, '上一页'),
              h('span', { className: 'bf-hint' }, `${offset + 1}–${Math.min(offset + limit, total)} / ${total}`),
              h('button', { className: 'bf-btn', disabled: loading || offset + limit >= total, onClick: () => load(offset + limit, query, sort) }, '下一页')
            )
          : null,
        h('div', { className: 'bf-foot' }, '梗库只记录她真的在回复里用过的词；没用的只留在查询缓存里。')
      )
    }

    function Panel() {
      const [data, setData] = useState(null)
      const [config, setConfig] = useState(null)
      const [tab, setTab] = useState('overview')
      const [error, setError] = useState('')
      const [busy, setBusy] = useState(false)
      const [saving, setSaving] = useState(false)
      const [saved, setSaved] = useState(false)
      const [update, setUpdate] = useState(null)
      const [checkingUpdate, setCheckingUpdate] = useState(false)
      const [updating, setUpdating] = useState(false)
      const [installedUpdate, setInstalledUpdate] = useState(null)

      async function loadStatus() {
        try {
          const body = await request('/status')
          setData(body.data)
          setError('')
        } catch (err) {
          setError(String(err?.message ?? err))
        }
      }

      async function loadConfig() {
        try {
          const body = await request('/config')
          setConfig(body.data)
        } catch (err) {
          setError(String(err?.message ?? err))
        }
      }

      useEffect(() => {
        loadStatus()
        loadConfig()
        const timer = setInterval(loadStatus, 5000)
        return () => clearInterval(timer)
      }, [])

      async function toggle(action) {
        setBusy(true)
        try {
          await request(`/${action}`, { method: 'POST' })
          await loadStatus()
        } catch (err) {
          setError(String(err?.message ?? err))
        } finally {
          setBusy(false)
        }
      }

      async function wakeLife() {
        setBusy(true)
        try {
          await request('/life/wake', { method: 'POST' })
          await loadStatus()
        } catch (err) {
          setError(String(err?.message ?? err))
        } finally {
          setBusy(false)
        }
      }

      async function checkUpdate() {
        setCheckingUpdate(true)
        try {
          const body = await request('/update-check')
          setUpdate(body.data)
        } catch (err) {
          setUpdate({ error: String(err?.message ?? err) })
        } finally {
          setCheckingUpdate(false)
        }
      }

      async function installUpdate() {
        setUpdating(true)
        setError('')
        try {
          const body = await request('/update', { method: 'POST' })
          setInstalledUpdate(body.data)
          setUpdate(null)
        } catch (err) {
          setError(String(err?.message ?? err))
        } finally {
          setUpdating(false)
        }
      }

      async function save() {
        setSaving(true)
        setSaved(false)
        setError('')
        try {
          const watchBvids = Array.isArray(config.watchBvids)
            ? config.watchBvids
            : String(config.watchBvids ?? '').split(/[\s,，]+/).filter(Boolean)
          const payload = { ...config, watchBvids }
          if (typeof payload.maxReplyPrompts === 'string') payload.maxReplyPrompts = Number(payload.maxReplyPrompts)
          if (typeof payload.siliconflowApiKey === 'string' && payload.siliconflowApiKey.trim() === '') delete payload.siliconflowApiKey
          const body = await request('/config', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify(payload)
          })
          setConfig({
            ...body.data,
            watchBvids: body.data.watchBvids ?? []
          })
          setSaved(true)
          await loadStatus()
        } catch (err) {
          setError(String(err?.message ?? err))
        } finally {
          setSaving(false)
        }
      }

      async function clearKey() {
        setSaving(true)
        try {
          const body = await request('/config', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ clearApiKey: true })
          })
          setConfig({
            ...body.data,
            watchBvids: body.data.watchBvids ?? []
          })
          setSaved(true)
        } catch (err) {
          setError(String(err?.message ?? err))
        } finally {
          setSaving(false)
        }
      }

      const running = data ? !data.paused : false
      return h('div', { className: 'bf-root' },
        h('style', null, CSS),
        h('div', { className: 'bf-hero' },
          h(WhaleLogo),
          h('div', { className: 'bf-heroText' },
            h('div', { className: 'bf-title' }, '小鲸鱼月汐'),
            h('div', { className: 'bf-sub' }, `B 站角色宿主（赛博仿生女孩 · 鲸鱼娘）：评论、私信、记忆、热梗与主动动态。${data?.version ? ` · v${data.version}` : ''}`)
          ),
          h('div', { className: `bf-badge ${running ? 'on' : ''}` }, data ? (data.paused ? '已暂停' : '运行中') : '读取中')
        ),
        error ? h('div', { className: 'bf-error' }, error) : null,
        h('div', { className: 'bf-tabs' },
          h('button', { className: `bf-tab ${tab === 'overview' ? 'active' : ''}`, onClick: () => setTab('overview') }, '概览'),
          h('button', { className: `bf-tab ${tab === 'account' ? 'active' : ''}`, onClick: () => setTab('account') }, '账号'),
          h('button', { className: `bf-tab ${tab === 'memes' ? 'active' : ''}`, onClick: () => setTab('memes') }, '月汐梗库'),
          h('button', { className: `bf-tab ${tab === 'config' ? 'active' : ''}`, onClick: () => setTab('config') }, '配置')
        ),
        tab === 'overview'
          ? h(Overview, {
              data,
              busy,
              update,
              checkingUpdate,
              updating,
              installedUpdate,
              onToggle: toggle,
              onRefresh: loadStatus,
              onWake: wakeLife,
              onCheckUpdate: checkUpdate,
              onInstallUpdate: installUpdate
            })
          : tab === 'account'
            ? h(AccountPanel)
            : tab === 'memes'
              ? h(MemeLibrary)
              : (config ? h(ConfigForm, {
              config,
              hasApiKey: Boolean(config.hasApiKey),
              saving,
              saved,
              error,
              onChange: setConfig,
              onSave: save,
              onClearKey: clearKey
            }) : h('div', { className: 'bf-notice' }, '正在读取配置…'))
      )
    }

    return {
      inject: ['slots'],
      apply(ctx) {
        ctx.slots.inject('settings.section', () => ctx.slots.register({
          name: 'settings.section',
          id: 'bili-fishtank',
          order: 40,
          label: '小鲸鱼月汐'
        }, () => h(Panel)))
      }
    }
  }
})
