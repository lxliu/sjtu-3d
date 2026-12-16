export const mobile =
  matchMedia('(pointer: coarse)').matches ||
  (navigator.maxTouchPoints > 0 && /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent))

export function controls(canvas, actions) {
  const pad = { x: 0, y: 0, run: false, jumping: false }
  if (!mobile) return pad
  const root = document.documentElement
  root.classList.add('mobile')
  const ui = document.createElement('div')
  ui.id = 'touch'
  ui.innerHTML = `
    <div class="tools"><button id="full" aria-label="全屏">⛶</button><button id="menu" aria-label="菜单">☰</button></div>
    <div id="stick" hidden><i></i></div>
    <button id="leap" aria-label="跳跃"><svg width="34" height="34" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="3"><path d="M6 15L16 5l10 10M16 6v16M8 28h16"/></svg></button>
    <div id="sheet"><div class="card">
      <small>上海交通大学 · 闵行</small><strong id="heading">思源漫游</strong>
      <div id="places" hidden><button>包图 · 起点</button><button>下院</button><button>中院</button><button>上院</button></div>
      <p id="hint"></p><button id="begin">横屏开始</button>
    </div></div>`
  document.body.append(ui)
  const get = (id) => ui.querySelector('#' + id)
  const stick = get('stick'),
    sheet = get('sheet'),
    full = get('full'),
    begin = get('begin')
  const look = new Map()
  let origin,
    finger,
    started = false,
    menu = false
  function release() {
    origin = finger = null
    pad.x = pad.y = 0
    pad.run = pad.jumping = false
    stick.hidden = true
    look.clear()
  }
  function layout() {
    const portrait = innerHeight > innerWidth
    sheet.hidden = started && !portrait && !menu
    // Safari's address bar can resize a live landscape game mid-gesture.
    if (!sheet.hidden) release()
    get('heading').textContent = started && portrait ? '请将手机横过来' : menu ? '前往地点' : '思源漫游'
    get('hint').textContent =
      started && portrait ? '请关闭系统竖屏锁定，再旋转手机' : '左侧轻推走、推满跑 · 右侧滑动转向，双指缩放'
    get('places').hidden = !menu || portrait
    begin.hidden = started && portrait
    begin.textContent = started ? '继续漫游' : '横屏开始'
    full.hidden = !document.fullscreenEnabled || !root.requestFullscreen
    full.textContent = document.fullscreenElement ? '×' : '⛶'
    full.setAttribute('aria-label', document.fullscreenElement ? '退出全屏' : '全屏')
  }
  async function expand() {
    try {
      if (!document.fullscreenElement && document.fullscreenEnabled) await root.requestFullscreen()
      if (innerHeight > innerWidth || document.fullscreenElement)
        await screen.orientation?.lock?.('landscape')
    } catch {
      /* Safari and embedded browsers may only allow manual rotation. */
    }
    layout()
  }
  begin.onclick = () => {
    actions.audio()
    if (!started) expand()
    started = true
    menu = false
    layout()
  }
  full.onclick = () => {
    if (document.fullscreenElement) document.exitFullscreen().catch(layout)
    else expand()
  }
  document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement) screen.orientation?.unlock?.()
    layout()
  })
  get('menu').onclick = () => {
    menu = true
    layout()
  }
  get('places')
    .querySelectorAll('button')
    .forEach((button, i) => {
      button.onclick = () => {
        actions.travel('Digit' + (i + 1))
        menu = false
        layout()
      }
    })
  window.addEventListener('resize', layout)
  window.addEventListener('blur', release)
  document.addEventListener('visibilitychange', release)
  layout()

  // Touch targets stay fixed from start to end. Reconcile with the browser's
  // live fingers so a lost end/cancel cannot reserve the movement slot.
  const leap = get('leap')
  function stopStick() {
    origin = null
    stick.hidden = true
    pad.x = pad.y = 0
    pad.run = false
  }
  function touch(event) {
    if (!sheet.hidden) return
    const active = new Set(Array.from(event.touches, (t) => t.identifier))
    const starting = event.type === 'touchstart'
    const changed = Array.from(event.changedTouches)
    // Safari can reuse an identifier after an interrupted system gesture.
    if (starting) for (const t of changed) active.delete(t.identifier)
    if (origin && !active.has(origin.identifier)) stopStick()
    if (!active.has(finger)) {
      finger = null
      pad.jumping = false
    }
    for (const id of look.keys()) if (!active.has(id)) look.delete(id)

    const gameTouches = changed.filter((t) => t.target === canvas || leap.contains(t.target))
    if (!gameTouches.length) return
    if (event.cancelable) event.preventDefault()
    for (const t of gameTouches) {
      const id = t.identifier
      if (starting) {
        if (leap.contains(t.target)) {
          if (!pad.jumping) {
            finger = id
            pad.jumping = true
            actions.jump()
          }
        } else if (!origin && t.clientX < innerWidth / 2) {
          origin = t
          stick.style.left = t.clientX + 'px'
          stick.style.top = t.clientY + 'px'
          stick.firstChild.style.transform = ''
          stick.hidden = false
        } else if (look.size < 2) look.set(id, t)
      } else if (event.type === 'touchmove') {
        if (origin?.identifier === id) {
          const dx = t.clientX - origin.clientX,
            dy = t.clientY - origin.clientY
          const length = Math.hypot(dx, dy),
            scale = Math.min(1, 54 / (length || 1))
          stick.firstChild.style.transform = `translate(${dx * scale}px,${dy * scale}px)`
          pad.x = length > 9 ? dx / length : 0
          pad.y = length > 9 ? dy / length : 0
          pad.run = length >= (pad.run ? 40 : 49)
        } else if (look.has(id)) {
          const prev = look.get(id),
            gap = look.size === 2 ? distance() : 0
          look.set(id, t)
          if (look.size === 2) actions.zoom((gap - distance()) * 0.026)
          else actions.turn((t.clientX - prev.clientX) * 0.006, (t.clientY - prev.clientY) * 0.0045)
        }
      }
    }
  }
  function distance() {
    const [a, b] = look.values()
    return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)
  }
  for (const name of ['touchstart', 'touchmove', 'touchend', 'touchcancel'])
    document.addEventListener(name, touch, { passive: false })
  // Keep WebKit's page magnification separate from in-game camera zoom.
  for (const name of ['gesturestart', 'gesturechange'])
    canvas.addEventListener(name, (e) => e.preventDefault(), { passive: false })
  window.addEventListener('contextmenu', (e) => e.preventDefault())
  return pad
}
