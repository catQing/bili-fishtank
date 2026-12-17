function effectPayload(args) {
  return Object.fromEntries(
    args.reduce((pairs, item, index, list) => {
      if (item.startsWith('--') && item !== '--dry' && item !== '--go') {
        const next = list[index + 1]
        pairs.push([item.slice(2), next?.startsWith('--') ? true : next ?? true])
      }
      return pairs
    }, [])
  )
}

export function createDispatcher({ runBili, outbox } = {}) {
  async function addEffect(type, args) {
    if (!outbox?.add) return null
    return outbox.add({ type, payload: effectPayload(args) })
  }

  async function finish(effectId, status, result) {
    if (effectId === null || !outbox?.mark) return
    // 2026-12-17：结果未知（超时/网络/未确认）→ 留 pending，阻塞同目标重发
    const uncertain = status !== 'sent' && ['UNCONFIRMED', 'NETWORK', 'TIMEOUT'].includes(String(result?.code ?? ''))
    const finalStatus = status === 'sent' ? 'sent' : (uncertain ? 'pending' : 'failed')
    const extra = status === 'sent'
      ? { receipt: result?.data?.rpid ?? result?.data?.dynamic_id ?? result?.data?.dynamic_id_str ?? result?.data?.msgKey ?? null }
      : { code: result?.code ?? 'UNKNOWN', message: result?.message ?? '' }
    await outbox.mark(effectId, finalStatus, extra)
  }

  async function pendingBlocker(type, key) {
    if (!outbox?.list || key === undefined || key === null || String(key) === '') return null
    const rows = await outbox.list().catch(() => [])
    return (rows ?? []).find((row) => row?.type === type && row?.status === 'pending'
      && String(row?.payload?.bvid ?? row?.payload?.to ?? '') === String(key)) ?? null
  }

  return {
    async sendComment({ oid, bvid, message, root, parent, type = 1, atNameToMid }) {
      const blocker = await pendingBlocker('SendComment', bvid)
      if (blocker) return { ok: false, code: 'PENDING_UNCONFIRMED', message: '上一条评论结果未知（可能已发出），先别重发；等确认后再试' }
      const args = ['comment', '--oid', String(oid), '--message', message, '--type', String(type)]
      if (bvid !== undefined && bvid !== null && String(bvid).trim() !== '') args.push('--bvid', String(bvid))
      if (root !== undefined && root !== null && String(root).trim() !== '' && String(root) !== '0') {
        args.push('--root', String(root))
      }
      if (parent !== undefined && parent !== null && String(parent).trim() !== '' && String(parent) !== '0') {
        args.push('--parent', String(parent))
      }
      if (atNameToMid && typeof atNameToMid === 'object') {
        for (const [name, mid] of Object.entries(atNameToMid)) {
          if (name && mid) args.push('--at-name', String(name), '--at-mid', String(mid))
        }
      }
      const dry = await runBili([...args, '--dry'])
      if (!dry?.ok) return dry
      const effectId = await addEffect('SendComment', args)
      const result = await runBili([...args, '--go'])
      await finish(effectId, result?.ok ? 'sent' : 'failed', result)
      return result
    },

    async sendDm({ toUid, message }) {
      const blocker = await pendingBlocker('SendDm', toUid)
      if (blocker) return { ok: false, code: 'PENDING_UNCONFIRMED', message: '上一条私信结果未知（可能已发出），先别重发' }
      const args = ['dm-send', '--to', String(toUid), '--message', message]
      const dry = await runBili([...args, '--dry'])
      if (!dry?.ok) return dry
      const effectId = await addEffect('SendDm', args)
      const result = await runBili([...args, '--go'])
      await finish(effectId, result?.ok ? 'sent' : 'failed', result)
      return result
    },

    async postDynamic({ text, at = null }) {
      const args = ['dynamic', '--text', text]
      if (at && at.mid && at.name) {
        args.push('--at-mid', String(at.mid), '--at-name', String(at.name))
      }
      const dry = await runBili([...args, '--dry'])
      if (!dry?.ok) return dry
      const effectId = await addEffect('PostDynamic', args)
      const result = await runBili([...args, '--go'])
      await finish(effectId, result?.ok ? 'sent' : 'failed', result)
      return result
    }
  }
}
