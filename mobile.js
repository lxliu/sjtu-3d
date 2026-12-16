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
    release()
    const portrait = innerHeight > innerWidth
    sheet.hidden = started && !portrait && !menu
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

  // Keep each pointer's role even when it crosses the screen midpoint.
  canvas.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'touch' || !sheet.hidden) return
    e.preventDefault()
    canvas.setPointerCapture(e.pointerId)
    if (!origin && e.clientX < innerWidth / 2) {
      origin = e
      stick.style.left = e.clientX + 'px'
      stick.style.top = e.clientY + 'px'
      stick.firstChild.style.transform = ''
      stick.hidden = false
    } else if (look.size < 2) look.set(e.pointerId, e)
  })
  function distance() {
    const [a, b] = look.values()
    return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)
  }
  canvas.addEventListener('pointermove', (e) => {
    if (origin?.pointerId === e.pointerId) {
      const dx = e.clientX - origin.clientX,
        dy = e.clientY - origin.clientY
      const length = Math.hypot(dx, dy),
        scale = Math.min(1, 54 / (length || 1))
      stick.firstChild.style.transform = `translate(${dx * scale}px,${dy * scale}px)`
      pad.x = length > 9 ? dx / length : 0
      pad.y = length > 9 ? dy / length : 0
      pad.run = length >= (pad.run ? 40 : 49)
    } else if (look.has(e.pointerId)) {
      const prev = look.get(e.pointerId),
        gap = look.size === 2 ? distance() : 0
      look.set(e.pointerId, e)
      if (look.size === 2) actions.zoom((gap - distance()) * 0.026)
      else actions.turn((e.clientX - prev.clientX) * 0.006, (e.clientY - prev.clientY) * 0.0045)
    }
  })
  const leap = get('leap')
  leap.onpointerdown = (e) => {
    if (pad.jumping) return
    leap.setPointerCapture(e.pointerId)
    finger = e.pointerId
    pad.jumping = true
    actions.jump()
  }
  function end(e) {
    if (origin?.pointerId === e.pointerId) {
      origin = null
      stick.hidden = true
      pad.x = pad.y = 0
      pad.run = false
    }
    if (finger === e.pointerId) {
      finger = null
      pad.jumping = false
    }
    look.delete(e.pointerId)
  }
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) window.addEventListener(name, end)
  window.addEventListener('contextmenu', (e) => e.preventDefault())
  return pad
}
