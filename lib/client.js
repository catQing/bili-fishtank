/**
 * bili-fishtank — browser half.
 *
 * Registers a settings.section so DSH's third-party settings page has an
 * entry for Little Whale Yuexi. The panel is intentionally small: status,
 * pause/resume, and the config path.
 */
window.__ModuleLoader__.load({
  id: 'bili-fishtank',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useEffect, useState } = React

    const API = '/bili-fishtank'
    const CSS = `
      .bf-root { max-width: 680px; display: flex; flex-direction: column; gap: 14px; color: var(--dsw-alias-label-primary); font-size: 13px; }
      .bf-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
      .bf-title { font-size: 16px; font-weight: 650; line-height: 1.3; }
      .bf-sub { margin-top: 4px; color: var(--dsw-alias-label-tertiary); font-size: 12px; line-height: 1.55; }
      .bf-badge { border: 1px solid var(--dsw-alias-border-l2); border-radius: 999px; padding: 3px 9px; font-size: 11px; white-space: nowrap; }
      .bf-badge.on { color: var(--dsw-alias-state-business-primary); border-color: var(--dsw-alias-state-business-primary); }
      .bf-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
      .bf-card { border: 1px solid var(--dsw-alias-border-l2); border-radius: 10px; padding: 10px 12px; background: var(--dsw-alias-bg-layer-3); }
      .bf-label { color: var(--dsw-alias-label-tertiary); font-size: 11px; margin-bottom: 4px; }
      .bf-value { font-size: 14px; word-break: break-all; }
      .bf-actions { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 2px; }
      .bf-btn { border: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-3); color: var(--dsw-alias-label-primary); border-radius: 8px; padding: 6px 14px; font: inherit; font-size: 13px; cursor: pointer; }
      .bf-btn:disabled { opacity: .55; cursor: default; }
      .bf-btn.primary { border-color: var(--dsw-alias-state-business-primary); color: var(--dsw-alias-state-business-primary); }
      .bf-error { color: var(--dsw-alias-state-error-primary, #d33); font-size: 12px; line-height: 1.5; }
      .bf-mono { font-family: ui-monospace, Consolas, monospace; font-size: 12px; }
      .bf-foot { color: var(--dsw-alias-label-tertiary); font-size: 11px; line-height: 1.6; }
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

    function Metric(props) {
      return h('div', { className: 'bf-card' },
        h('div', { className: 'bf-label' }, props.label),
        h('div', { className: 'bf-value' }, props.value)
      )
    }

    function Panel() {
      const [data, setData] = useState(null)
      const [error, setError] = useState('')
      const [busy, setBusy] = useState(false)

      async function load() {
        try {
          const body = await request('/status')
          setData(body.data)
          setError('')
        } catch (err) {
          setError(String(err?.message ?? err))
        }
      }

      useEffect(() => {
        load()
        const timer = setInterval(load, 5000)
        return () => clearInterval(timer)
      }, [])

      async function toggle(action) {
        setBusy(true)
        try {
          await request(`/${action}`, { method: 'POST' })
          await load()
        } catch (err) {
          setError(String(err?.message ?? err))
        } finally {
          setBusy(false)
        }
      }

      const mood = data?.mood ?? {}
      const watched = data?.lastWatched
      return h('div', { className: 'bf-root' },
        h('style', null, CSS),
        h('div', { className: 'bf-head' },
          h('div', null,
            h('div', { className: 'bf-title' }, '小鲸鱼月汐'),
            h('div', { className: 'bf-sub' }, 'B 站鱼缸角色宿主：评论、私信、记忆、热梗与主动动态。')
          ),
          h('div', { className: `bf-badge ${data && !data.paused ? 'on' : ''}` }, data ? (data.paused ? '已暂停' : '运行中') : '读取中')
        ),
        error ? h('div', { className: 'bf-error' }, error) : null,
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
            className: `bf-btn ${data?.paused ? 'primary' : ''}`,
            disabled: busy || !data,
            onClick: () => toggle(data?.paused ? 'resume' : 'pause')
          }, data?.paused ? '恢复运行' : '暂停运行'),
          h('button', { className: 'bf-btn', disabled: busy || !data, onClick: load }, '刷新')
        ),
        h('div', { className: 'bf-foot' },
          '配置文件：',
          h('span', { className: 'bf-mono' }, data?.configPath ?? '~/.dsh/whale-bili/config.json'),
          h('br'),
          '暂停只停止新的轮询和回复，不会删除记忆或日记。'
        )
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
