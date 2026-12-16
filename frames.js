// Keep simulation on elapsed time. Only rendered frames count, not RAF callbacks.
export function pacing(renderer, mobile) {
  const button = document.getElementById('fps')
  const stats = document.getElementById('stats')
  const debug = new URLSearchParams(location.search).has('stats')
  if (debug) {
    stats.hidden = false
    renderer.info.autoReset = false
  }
  const key = 'sjtu-3d.fps'
  let cap = mobile ? 30 : 60
  try {
    const saved = Number(localStorage.getItem(key))
    if (saved === 30 || saved === 60) cap = saved
  } catch {
    /* Storage may be unavailable in private browsing. */
  }
  // Retain one sample per second only in the opt-in diagnostics view.
  const history = []
  let due,
    since,
    previous,
    count,
    worst,
    origin,
    frames = 0
  function reset() {
    due = since = previous = count = worst = origin = 0
    history.length = 0
    button.textContent = `— / ${cap} FPS`
    button.dataset.limit = cap
    button.title = `实际帧率 / 上限 · 切换为 ${90 - cap} FPS（F）`
    button.setAttribute('aria-label', button.title)
  }
  function toggle() {
    cap = 90 - cap
    try {
      localStorage.setItem(key, String(cap))
    } catch {
      /* session only */
    }
    reset()
  }
  reset()
  button.hidden = false
  if (mobile) document.querySelector('.tools').prepend(button)
  button.onclick = () => {
    button.blur()
    toggle()
  }
  document.addEventListener('visibilitychange', reset)
  return {
    toggle,
    get frames() {
      return frames
    },
    begin(now) {
      // Advance the deadline, not the last callback time: tolerate vsync jitter
      // without turning 60 into 30 or accumulating a backlog after a stall.
      if (now < due - 1.5) return false
      const step = 1000 / cap
      due = (due && now - due < step ? due : now) + step
      if (debug) renderer.info.reset()
      return true
    },
    end(now) {
      frames++
      if (!since) {
        origin = since = previous = now
        return
      }
      worst = Math.max(worst, now - previous)
      previous = now
      count++
      const duration = now - since
      if (duration < 1000) return
      const fps = (1000 * count) / duration
      const label = `${Math.round(fps)} / ${cap} FPS`
      if (button.textContent !== label) button.textContent = label
      if (debug) {
        const { render, memory } = renderer.info
        const second = Math.round((now - origin) / 1000)
        history.push({ second, fps, worst })
        while (history[0].second <= second - 60) history.shift()
        const low = history.reduce((a, b) => (a.fps < b.fps ? a : b))
        const peak = Math.max(...history.map((s) => s.worst))
        stats.textContent = `${fps.toFixed(1)} FPS · 平均 ${(duration / count).toFixed(1)} ms · 最慢 ${worst.toFixed(1)} ms\n${render.calls} 次绘制 · ${render.triangles.toLocaleString()} 三角形\n${renderer.domElement.width} × ${renderer.domElement.height} · ${memory.textures} 贴图\n近 ${Math.min(60, second)} 秒最低 ${low.fps.toFixed(1)} FPS（第 ${low.second} 秒）\n最长帧间隔 ${peak.toFixed(1)} ms`
      }
      count = worst = 0
      since = now
    },
  }
}
