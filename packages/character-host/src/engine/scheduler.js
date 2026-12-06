export function createScheduler({
  tickMs = 600000,
  onTick,
  clock = { now: () => Date.now() }
} = {}) {
  let timer = null
  let running = false

  function schedule() {
    timer = setTimeout(runTick, tickMs)
  }

  async function runTick() {
    timer = null
    try {
      await onTick(clock.now())
    } catch {
      // A failing tick must not break the loop.
    }
    if (running) schedule()
  }

  return {
    start() {
      if (running) return
      running = true
      schedule()
    },
    stop() {
      running = false
      if (timer !== null) {
        clearTimeout(timer)
        timer = null
      }
    }
  }
}
