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
      .bf-logo { width: 42px; height: 42px; flex: none; }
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
      return h('svg', { className: 'bf-logo', viewBox: '0 0 128 128', 'aria-hidden': true },
        h('rect', { width: 128, height: 128, rx: 28, fill: '#0b172a' }),
        h('circle', { cx: 64, cy: 64, r: 46, fill: '#38bdf8', opacity: 0.22 }),
        h('path', { d: 'M22 68c12-20 34-28 58-20 9 3 16 8 22 15-6 7-13 12-22 15-24 8-46 0-58-10z', fill: '#7dd3fc' }),
        h('path', { d: 'M102 63c7-6 12-8 16-6-2 6-5 10-10 13 4 4 7 8 8 13-5 1-10-1-15-5z', fill: '#38bdf8' }),
        h('circle', { cx: 48, cy: 58, r: 4, fill: '#0b172a' }),
        h('path', { d: 'M40 78c8 5 18 6 28 3', stroke: '#0b172a', strokeWidth: 3, fill: 'none', strokeLinecap: 'round', opacity: 0.55 })
      )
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

    function Overview(props) {
      const { data, busy, onToggle, update, checkingUpdate, updating, installedUpdate } = props
      const mood = data?.mood ?? {}
      const watched = data?.lastWatched
      return h('div', { className: 'bf-section' },
        h('div', { className: 'bf-grid' },
          h(Metric, { label: '心情', value: `愉悦 ${Number(mood.valence ?? 0).toFixed(2)} · 精力 ${Number(mood.energy ?? 0).toFixed(2)}` }),
          h(Metric, { label: '社交', value: `社交 ${Number(mood.social ?? 0).toFixed(2)} · 烦躁 ${Number(mood.irritation ?? 0).toFixed(2)}` }),
          h(Metric, { label: '用户档案', value: String(data?.users ?? 0) }),
          h(Metric, { label: '记忆 / 热梗', value: `${data?.memories ?? 0} / ${data?.memes ?? 0}` }),
          h(Metric, { label: '最近观看', value: watched ? `《${watched.title}》` : '还没看' }),
          h(Metric, { label: '会话', value: data?.sessionId ? h('span', { className: 'bf-mono' }, data.sessionId) : '尚未建立' })
        ),
        h('div', { className: 'bf-actions' },
          h('button', {
            className: `bf-btn ${data?.paused ? 'primary' : 'danger'}`,
            disabled: busy || !data,
            onClick: () => onToggle(data?.paused ? 'resume' : 'pause')
          }, data?.paused ? '恢复运行' : '暂停运行'),
          h('button', { className: 'bf-btn', disabled: busy, onClick: props.onRefresh }, '刷新'),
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
          h('span', { className: 'bf-mono' }, data?.configPath ?? '~/.dsh/whale-bili/config.json')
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
            h('input', { className: 'bf-input', value: config.ownerUid ?? '', placeholder: '例如 504642829', onChange: (e) => onChange({ ...config, ownerUid: e.target.value }) })
          ),
          h(Field, { label: '自己的 UID', hint: '留空会自动读取登录账号，用于过滤自己发的消息。' },
            h('input', { className: 'bf-input', value: config.selfUid ?? '', placeholder: '自动', onChange: (e) => onChange({ ...config, selfUid: e.target.value }) })
          )
        ),
        h(Field, { label: '她的兴趣关键词', hint: '她自己刷热门视频时按这些词挑；留空则随机探索。' },
          h('textarea', {
            className: 'bf-textarea',
            value: Array.isArray(config.interests) ? config.interests.join('\n') : String(config.interests ?? ''),
            placeholder: '鲸鱼\n海洋\n音乐',
            onChange: (e) => onChange({ ...config, interests: e.target.value })
          })
        ),
        h(Field, { label: '回复评论区（可选）', hint: '只有这里列出的视频才会回复评论；留空也能自己刷热门视频、看评论、学梗和发观后感。' },
          h('textarea', {
            className: 'bf-textarea',
            value: Array.isArray(config.watchBvids) ? config.watchBvids.join('\n') : String(config.watchBvids ?? ''),
            placeholder: 'BV1Mr1ezGEva',
            onChange: (e) => onChange({ ...config, watchBvids: e.target.value })
          })
        ),
        h('div', { className: 'bf-sectionTitle' }, '行为'),
        h('div', { className: 'bf-two' },
          h(Field, { label: '每次最多回复', hint: '每次轮询最多调用几次模型，避免评论积压造成调用爆发。' },
            h('input', { className: 'bf-input', type: 'number', min: 0, max: 10, value: config.maxReplyPrompts ?? 2, onChange: number('maxReplyPrompts') })
          ),
          h(Field, { label: 'SiliconFlow API Key', hint: hasApiKey ? '已配置。留空表示不修改。' : '留空则使用关键词记忆。' },
            h('input', { className: 'bf-input', type: 'password', value: config.siliconflowApiKey ?? '', placeholder: hasApiKey ? '已配置，留空不修改' : 'sk-...', onChange: (e) => onChange({ ...config, siliconflowApiKey: e.target.value }) })
          )
        ),
        ...['proactive', 'browseEnabled', 'memoryEnabled', 'diaryEnabled', 'memeEnabled'].map((key) => h('div', { className: 'bf-switchRow', key },
          h('div', { className: 'bf-switchText' },
            h('span', { className: 'bf-fieldLabel' }, {
              proactive: '主动发动态',
              browseEnabled: '刷热门视频',
              memoryEnabled: '记忆提取',
              diaryEnabled: '写日记',
              memeEnabled: '热梗学习'
            }[key]),
            h('span', { className: 'bf-hint' }, {
              proactive: '夜间按概率醒来，写日常或观后感。',
              browseEnabled: '每小时记录一条热门视频，作为动态素材。',
              memoryEnabled: '从评论和私信里提取长期记忆。',
              diaryEnabled: '从最近事件写一篇私人日记。',
              memeEnabled: '从评论区统计并学习新梗。'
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
          const interests = Array.isArray(config.interests)
            ? config.interests
            : String(config.interests ?? '').split(/[\s,，]+/).filter(Boolean)
          const payload = { ...config, watchBvids, interests }
          if (typeof payload.maxReplyPrompts === 'string') payload.maxReplyPrompts = Number(payload.maxReplyPrompts)
          if (typeof payload.siliconflowApiKey === 'string' && payload.siliconflowApiKey.trim() === '') delete payload.siliconflowApiKey
          const body = await request('/config', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify(payload)
          })
          setConfig({
            ...body.data,
            watchBvids: body.data.watchBvids ?? [],
            interests: body.data.interests ?? []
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
            watchBvids: body.data.watchBvids ?? [],
            interests: body.data.interests ?? []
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
            h('div', { className: 'bf-sub' }, `B 站鱼缸角色宿主：评论、私信、记忆、热梗与主动动态。${data?.version ? ` · v${data.version}` : ''}`)
          ),
          h('div', { className: `bf-badge ${running ? 'on' : ''}` }, data ? (data.paused ? '已暂停' : '运行中') : '读取中')
        ),
        error ? h('div', { className: 'bf-error' }, error) : null,
        h('div', { className: 'bf-tabs' },
          h('button', { className: `bf-tab ${tab === 'overview' ? 'active' : ''}`, onClick: () => setTab('overview') }, '概览'),
          h('button', { className: `bf-tab ${tab === 'account' ? 'active' : ''}`, onClick: () => setTab('account') }, '账号'),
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
              onCheckUpdate: checkUpdate,
              onInstallUpdate: installUpdate
            })
          : tab === 'account'
            ? h(AccountPanel)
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
