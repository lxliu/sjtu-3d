import { controls, mobile } from './mobile.js'
import { asset, models, stage } from './assets.js'
import { pacing } from './frames.js'
import { surfacesReady } from './surfaces.js'
import * as T from 'three'
import { finish } from './finish.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { motion } from './motion.js'
import { stairGait } from './stairs.js'
import { scene, library, reflectCampus, updateWorld, floor, valid, V, water } from './world.js'
import './campus.js'
import './garden.js'
import { southPoint, southLocal, gateAngle, openSouth } from './world.js'
import { detail, loadDistrict } from './district.js'
import { buildSouth } from './south.js'
import { setLevel } from './world.js'
import { sound, startAudio } from './audio.js'
const $ = (s) => document.getElementById(s),
  r = new T.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' }),
  cam = new T.PerspectiveCamera(53, 1, 0.045, 600),
  clamp = T.MathUtils.clamp
const render = finish(r, cam)
r.shadowMap.enabled = true
r.shadowMap.type = T.PCFShadowMap
r.shadowMap.autoUpdate = false
document.body.append(r.domElement)
onresize = () => {
  // Snapshot the viewport before changing DPR. An intermediate canvas backing
  // width can otherwise enlarge the mobile layout and push buttons off screen.
  const width = document.documentElement.clientWidth,
    height = document.documentElement.clientHeight
  cam.aspect = width / height
  cam.updateProjectionMatrix()
  r.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.4 : 1.65, (mobile ? 1280 : 2250) / width))
  r.setSize(width, height)
}
onresize()
const sun = new T.DirectionalLight(0xfff1d7, 2.46)
sun.castShadow = true
Object.assign(sun.shadow.camera, { left: -49, right: 49, top: 49, bottom: -49, near: 1, far: 206 })
sun.shadow.mapSize.setScalar(mobile ? 2048 : 4096)
sun.shadow.normalBias = 0.029
sun.shadow.bias = -0.00011
sun.shadow.radius = 2.3
const fill = new T.DirectionalLight(0xffecde, 0.57)
fill.position.set(-5, 3, 5)
scene.add(sun, sun.target, fill, new T.HemisphereLight(0xe0f1ff, 0xffe1d9, 1.41))
const loader = new GLTFLoader()
const [[kid], animateSouth] = await Promise.all([
  models.then((buffers) => {
    stage('正在解析模型与准备材质')
    const parsed = buffers.map((data) => loader.parseAsync(data, ''))
    buffers.length = 0
    return Promise.all(parsed)
  }),
  buildSouth(),
  surfacesReady,
])
openSouth()
stage('正在绘制首帧…')
await new Promise((resolve) => requestAnimationFrame(resolve))
const hero = kid.scene,
  p = new V(), // collision position; visual root follows below
  joints = {}
scene.add(hero)
hero.traverse((o) => {
  if (o.isBone) joints[o.name] = o
  if (o.isMesh) {
    o.material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.66 })
    o.material.onBeforeCompile = (s) => {
      s.vertexShader =
        'varying vec3 rest;\n' +
        s.vertexShader.replace('#include <begin_vertex>', 'rest=position;\n#include <begin_vertex>')
      s.fragmentShader =
        'varying vec3 rest;\n' +
        s.fragmentShader
          .replace(
            '#include <roughnessmap_fragment>',
            `#include <roughnessmap_fragment>
        vec3 dye=diffuseColor.rgb;float dark=1.-smoothstep(.035,.105,dye.r);
        float skinTone=smoothstep(.8,.98,dye.r)*smoothstep(.25,.44,dye.g)*(1.-smoothstep(.56,.9,dye.g));
        float weave=sin(rest.y*1450.)*sin((rest.x+rest.z)*1450.);
        diffuseColor.rgb*=1.+weave*.047*(1.-skinTone)*(1.-dark);
        roughnessFactor=mix(.78,.42,dark);roughnessFactor=mix(roughnessFactor,.56,skinTone);
        if(abs(rest.x)<.19&&rest.z>.248&&rest.y>.96&&rest.y<1.08)roughnessFactor=.2;`,
          )
          .replace(
            '#include <opaque_fragment>',
            `
        outgoingLight+=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.5)*vec3(.075,.047,.021)*(.5+dark);
        #include <opaque_fragment>`,
          )
    }
    o.frustumCulled = false
    o.receiveShadow = true
  }
})
// The library itself was always excluded from this reflection capture.
animateSouth(0, { x: 0, z: 0 })
reflectCampus(r, hero)
const halls = ['下院', '中院', '上院', '包图']
const hallState = halls.map(() => 'loading')
async function loadLibrary() {
  hallStatus(3, 'loading')
  try {
    const model = await loader.loadAsync(asset('./public/library.glb'))
    library(model.scene)
    hallStatus(3, 'ready')
  } catch (error) {
    console.error(error)
    hallStatus(3, 'failed')
  }
}
let noticeTimer
function hallStatus(i, state) {
  hallState[i] = state
  const label = halls[i] + { loading: ' · 加载中', failed: ' · 重试', ready: '' }[state]
  document.querySelectorAll('#hud nav span')[i].textContent = label
  const button = document.querySelectorAll('#places button')[i + 1]
  if (button) {
    button.disabled = state === 'loading'
    button.textContent = label
  }
  if (state === 'ready') r.shadowMap.needsUpdate = true
  if (state === 'failed') notify(halls[i] + '加载失败，重新选择地点可重试')
}
function notify(text) {
  $('notice').textContent = text
  $('notice').hidden = false
  clearTimeout(noticeTimer)
  noticeTimer = setTimeout(() => {
    $('notice').hidden = true
  }, 3000)
}
const fx = motion(r, hero)
const stairs = stairGait(hero, joints, () => sound('step'))
const keys = new Set(),
  vel = new V(),
  up = new V(0, 1, 0),
  canvas = document.createElement('canvas')
canvas.width = canvas.height = 128
let g = canvas.getContext('2d'),
  gradient = g.createRadialGradient(64, 64, 0, 64, 64, 64)
gradient.addColorStop(0, '#311c1ecc')
gradient.addColorStop(0.52, '#381c2366')
gradient.addColorStop(1, '#32121e00')
g.fillStyle = gradient
g.fillRect(0, 0, 128, 128)
const shadow = new T.Mesh(
  new T.PlaneGeometry(1.19, 0.79),
  new T.MeshBasicMaterial({ map: new T.CanvasTexture(canvas), transparent: true, depthWrite: false }),
)
shadow.rotation.x = -Math.PI / 2
scene.add(shadow)
let yaw,
  pitch,
  zoom,
  vy,
  ground,
  climb,
  phase,
  jump,
  coyote,
  landing,
  prep,
  focusY,
  filteredY,
  stairBlend,
  boomLift,
  dist,
  elapsed = 0,
  lastStep = 0,
  turnLean = 0,
  brake = 0
function reset() {
  setLevel(0)
  stairs.reset()
  const [x, z] = southPoint(4, 228)
  p.set(x, floor(x, z), z)
  vel.set(0, 0, 0)
  yaw = gateAngle
  pitch = -0.018
  zoom = dist = 5.78
  turnLean = brake = vy = phase = jump = coyote = landing = prep = 0
  hero.rotation.y = Math.PI + yaw
  climb = null
  ground = true
  hero.position.copy(p)
  filteredY = p.y
  stairBlend = boomLift = 0
  focusY = p.y + 1.27
  lastStep = 0
}
reset()
onkeydown = (e) => {
  startAudio()
  keys.add(e.code)
  if (e.repeat) return
  if (e.code === 'KeyF') pacingControl.toggle()
  travel(e.code)
  if (e.code === 'KeyH') $('hud').hidden = !$('hud').hidden
  if (e.code === 'Space') {
    e.preventDefault()
    jump = 0.21
  }
  if (e.code === 'Escape') document.body.classList.remove('play')
}
function travel(code) {
  if (code === 'KeyR' || code === 'Digit1') reset()
  const view = {
    Digit2: [128, 71.5, 1.57],
    Digit3: [140, 156.5, 1.57],
    Digit4: [101, 243.5, 1.57],
    Digit5: [-6.8, 38, -0.158],
  }[code]
  if (view) {
    const i = Number(code.slice(-1)) - 2
    if (hallState[i] !== 'ready') {
      if (hallState[i] === 'failed') i === 3 ? loadLibrary() : loadDistrict(loader, i, hallStatus)
      notify(halls[i] + '正在加载，请稍后再试')
      return false
    }
    reset()
    p.set(view[0], floor(view[0], view[1]), view[1])
    hero.position.copy(p)
    yaw = view[2]
    hero.rotation.y = yaw + Math.PI
    pitch = i === 3 ? -0.067 : -0.018
    filteredY = p.y
    focusY = p.y + 1.27
  }
}
// Give the large stone mosaic enough room to fit in a top-down view.
function zoomLimit() {
  if (p.z < 290) return 12
  const [u, v] = southLocal(p.x, p.z)
  return Math.abs(u) < 16 && v > 36 && v < 86 ? Math.min(46, 24 / Math.min(1, cam.aspect)) : 12
}
const pad = controls(r.domElement, {
  travel,
  audio: startAudio,
  jump: () => {
    jump = 0.21
  },
  turn: (dx, dy) => {
    yaw -= dx
    pitch = clamp(pitch + dy, -0.18, zoomLimit() > 12 ? 1.55 : 1.32)
  },
  zoom: (delta) => {
    zoom = clamp(zoom + delta, 2.15, zoomLimit())
  },
})
onkeyup = (e) => keys.delete(e.code)
onblur = () => keys.clear()
// Mouse events also fire under pointer lock, where pointer capture may be unavailable.
r.domElement.onmousedown = (e) => {
  if (e.button === 0) keys.add('MouseLeft')
}
window.addEventListener('mouseup', (e) => {
  if (e.button === 0) keys.delete('MouseLeft')
})
r.domElement.onpointercancel = () => keys.delete('MouseLeft')
r.domElement.onpointerdown = (e) => {
  if (e.pointerType === 'touch') return
  startAudio()
  if (!document.pointerLockElement) r.domElement.setPointerCapture(e.pointerId)
}
r.domElement.onclick = () => {
  if (!mobile && !document.pointerLockElement) r.domElement.requestPointerLock?.()?.catch(() => {})
}
document.onpointerlockchange = () => {
  if (!document.pointerLockElement) keys.delete('MouseLeft')
  document.body.classList.toggle('play', !!document.pointerLockElement)
}
onmousemove = (e) => {
  if (document.pointerLockElement || e.buttons) {
    yaw -= e.movementX * 0.0037
    pitch = clamp(pitch + e.movementY * 0.0029, -0.18, zoomLimit() > 12 ? 1.55 : 1.32)
  }
}
onwheel = (e) => (zoom = clamp(zoom + e.deltaY * 0.007, 2.15, zoomLimit()))
// Keep collisions on the actual treads. Two low-pass stages smooth the visible
// root; a short look-ahead compensates their delay while running uphill.
function move(dt) {
  const { x, y, z } = p
  setLevel(p.y)
  const supported = ground
  integrate(dt)
  setLevel(p.y)
  stairs.advance(p, new V((p.x - x) / dt, 0, (p.z - z) / dt), ground && !climb, dt, phase)
  const root = hero.position
  root.x = p.x
  root.z = p.z
  const rising = supported && ground && Math.abs(p.y - y) > 0.001
  stairBlend = rising ? 1 : T.MathUtils.damp(stairBlend, 0, 4, dt)
  if (!ground || !supported) {
    // Preserve the jump arc and ease out any remaining stair offset.
    root.y = p.y + (root.y - y) * Math.exp(-32 * dt)
    filteredY = root.y
    return
  }
  const ahead = Math.min(0.046 / dt, 0.34 / (Math.hypot(p.x - x, p.z - z) || 1))
  const next = floor(p.x + (p.x - x) * ahead, p.z + (p.z - z) * ahead)
  const target = Math.abs(next - p.y) <= 0.205 ? next : p.y
  filteredY = T.MathUtils.damp(filteredY, target, 38, dt)
  root.y = T.MathUtils.damp(root.y, filteredY, 38, dt)
}
function integrate(dt) {
  landing = Math.max(0, landing - dt * 4.7)
  if (climb) {
    const t = Math.min(1, (climb.t += dt * 2.44)),
      u = T.MathUtils.smoothstep(t, 0.24, 1)
    p.lerpVectors(climb.a, climb.b, u)
    p.y =
      T.MathUtils.lerp(climb.a.y, climb.b.y, T.MathUtils.smoothstep(t, 0.08, 0.8)) +
      0.11 * Math.sin(Math.PI * t)
    if (t >= 1) {
      climb = null
      ground = true
      vy = 0
      landing = 0.48
    }
    return
  }
  let k = (a) => +keys.has('Key' + a),
    run = pad.run || keys.has('ShiftLeft') || keys.has('ShiftRight') || keys.has('MouseLeft'),
    dir = new V(pad.x + k('D') - k('A'), 0, pad.y + k('S') - k('W')).normalize().applyAxisAngle(up, yaw)
  const pace = stairs.speed(p, dir, run, ground)
  const lateral = dir.x * Math.cos(hero.rotation.y) - dir.z * Math.sin(hero.rotation.y)
  turnLean = T.MathUtils.damp(turnLean, ground ? lateral * Math.min(1, vel.length() / 5) : 0, 8, dt)
  brake = T.MathUtils.damp(brake, ground && !dir.lengthSq() ? Math.min(1, vel.length() / 4) : 0, 10, dt)
  vel.lerp(dir.multiplyScalar(pace), 1 - Math.exp(-dt * (ground ? 14 : 5.4)))
  if (ground) coyote = 0.109
  else coyote -= dt
  if (jump > 0 && coyote > 0 && !prep) {
    jump = 0
    prep = 0.077
  }
  jump -= dt
  if (prep > 0) {
    prep = Math.max(0, prep - dt)
    if (!prep) {
      vy = 6.52
      ground = false
      coyote = 0
      sound('jump')
    }
  }
  if (vel.length() > 0.12) {
    let a = Math.atan2(vel.x, vel.z) - hero.rotation.y
    hero.rotation.y += Math.atan2(Math.sin(a), Math.cos(a)) * (1 - Math.exp(-dt * 16))
  }
  for (let axis of ['x', 'z']) {
    let q = p.clone()
    q[axis] += vel[axis] * dt
    if (!valid(q.x, q.z)) continue
    let h = floor(q.x, q.z)
    if (h <= p.y + (ground ? 0.205 : 0.045)) p[axis] = q[axis]
    else if (!ground && h - p.y < 0.87 && h - p.y > 0.06 && Math.abs(vel[axis]) > 1 && vy > -2.5) {
      q[axis] += 0.52 * Math.sign(vel[axis])
      if (Math.abs(floor(q.x, q.z) - h) < 0.08 && valid(q.x, q.z)) {
        q.y = h
        climb = { a: p.clone(), b: q, t: 0 }
        vel.multiplyScalar(0.25)
        return
      }
    }
  }
  vy -= dt * (vy > 0 && !pad.jumping && !keys.has('Space') ? 35 : 21)
  p.y += vy * dt
  const base = floor(p.x, p.z)
  ground = p.y <= base || (ground && p.y - base < 0.21)
  if (ground) {
    if (vy < -3.3) {
      landing = Math.min(1, -vy * 0.145)
      sound('land')
      fx.puff(10)
    }
    p.y = base
    vy = 0
  }
}
function pose(dt) {
  const speed = vel.length(),
    walk = Math.min(1, speed / 2.8),
    run = clamp((speed - 3) / 4, 0, 1),
    t = elapsed
  phase = stairs.phase(phase + dt * walk * (9 + run * 5.6))
  let beat = Math.floor(phase / Math.PI)
  if (!stairs.plan && beat !== lastStep && ground && speed > 1.4) {
    sound('step')
    if (speed > 5) fx.puff(3)
  }
  lastStep = beat
  const wave = Math.sin(phase),
    lift = ground ? wave * wave * walk * (1 - 0.78 * stairBlend) : 0,
    bend = landing * 0.12 + prep * 1.42
  joints.Torso.position.y = 0.46 + lift * (0.036 + 0.039 * run) + 0.006 * Math.sin(t * 3.2) - bend
  joints.Torso.rotation.set(
    0.032 + run * 0.18 + (climb ? 0.44 : 0) + bend * 1.48 - brake * 0.24,
    0.11 * wave * walk,
    0.035 * wave * walk - turnLean * 0.25,
  )
  joints.Head.rotation.set(
    -0.043 - run * 0.12 + 0.026 * Math.sin(t * 2.7),
    turnLean * 0.34 - 0.077 * wave * walk + 0.19 * Math.sin(t * 1.48) * (1 - walk),
    0.028 * Math.cos(t * 1.55),
  )
  joints.Tuft.rotation.x = 0.19 * Math.sin(phase * 2) * walk + 0.089 * Math.sin(t * 3.7)
  joints.Pack.rotation.x = 0.054 + 0.13 * lift
  for (let s of [-1, 1]) {
    const k = s + 1,
      a = wave * s * walk,
      air = climb ? 1 : clamp((vy + 6) / 12, 0, 1)
    const target = [
      ground ? a * (0.68 + 0.44 * run) - bend * 3 : climb ? -2.68 : -1.24 - air * 0.98 + s * 0.35,
      ground ? -0.16 - run * 0.71 : -0.39,
      ground ? -a * (0.56 + 0.44 * run) - bend * 4 : s > 0 ? -0.97 : 0.29,
      ground ? Math.max(0, Math.cos(phase) * s) * walk * (0.56 + run * 0.7) + bend * 8 : 0.98,
    ]
    ;['Arm', 'Elbow', 'Thigh', 'Knee'].forEach((name, i) => {
      let o = joints[name + k]
      o.rotation.set(T.MathUtils.damp(o.rotation.x, target[i], 24, dt), 0, 0)
    })
    joints['Arm' + k].rotation.z = s * (ground ? 0.067 + run * 0.15 : climb ? 0.09 : 0.58)
    joints['Foot' + k].rotation.set(0.06 + a * 0.25, 0, 0)
    joints['Eye' + k].scale.y = clamp(Math.abs((t % 3.75) - 2.1) * 15, 0.05, 1)
  }
  stairs.apply(dt)
  const h = floor(p.x, p.z)
  shadow.position.set(p.x - 0.12, h + 0.049, p.z - 0.05)
  shadow.material.opacity = 0.86 / (1 + Math.max(0, p.y - h))
}
function southName(x, z) {
  if (z < 239) return ''
  const [u, v] = southLocal(x, z)
  if (v > 154) return '思源门'
  if (u > 30 || v < -21) return ''
  if (v > 79) return u < -44 ? '菁菁堂' : '菁菁堂广场'
  return v > 19 ? '仰思坪' : '雄鹰展翅'
}
let compassYaw
const raySample = new V()
function camera(dt) {
  const limit = zoomLimit()
  if (zoom > limit) zoom = T.MathUtils.damp(zoom, limit, 5, dt)
  if (limit === 12 && pitch > 1.32) pitch = T.MathUtils.damp(pitch, 1.32, 5, dt)
  focusY = T.MathUtils.damp(focusY, hero.position.y + 1.27, ground ? 34 : 16, dt)
  // When looking downhill, raise the boom over the stairs instead of repeatedly
  // shortening it against successive risers. Walls still use the collision ray.
  let previous = floor(p.x, p.z),
    lift = 0
  for (let d = 0.24; d <= zoom + 0.24; d += 0.24) {
    const h = floor(p.x + d * Math.sin(yaw), p.z + d * Math.cos(yaw))
    if (Math.abs(h - previous) > 0.21) break
    previous = h
    lift = Math.max(lift, Math.atan2(h + 0.48 - focusY, d) - pitch)
  }
  boomLift = T.MathUtils.damp(boomLift, lift, lift > boomLift ? 15 : 7, dt)
  const angle = pitch + boomLift
  const focus = new V(p.x, focusY, p.z),
    back = new V(Math.sin(yaw) * Math.cos(angle), Math.sin(angle), Math.cos(yaw) * Math.cos(angle))
  let desired = zoom
  for (let d = 0.18; d < zoom; d += 0.095) {
    const q = raySample.copy(focus).addScaledVector(back, d)
    if (floor(q.x, q.z, 0.12, q.y) > q.y - 0.09) {
      desired = Math.max(0.18, d - 0.16)
      break
    }
  }
  dist = Math.min(desired, T.MathUtils.damp(dist, desired, 10, dt))
  hero.visible = dist > 1.48
  cam.position.copy(focus).addScaledVector(back, dist)
  cam.lookAt(focus)
  if (yaw !== compassYaw) {
    $('compass').style.transform = `rotate(${yaw - 0.11}rad)`
    compassYaw = yaw
  }
  const place =
    southName(p.x, p.z) ||
    (p.z > 209 && p.x > 33
      ? '上院'
      : p.z > 121 && p.x > 62
        ? '中院'
        : p.z > 41 && p.x > 54
          ? '下院'
          : p.z > 41 || p.x < -55
            ? '思源湖畔'
            : p.z > 19 && p.x > 7
              ? '思源广场'
              : '包玉刚图书馆')
  if ($('place').textContent !== place) $('place').textContent = place
  if (sun.target.position.distanceTo(p) > 12 || sun.position.y < 20) {
    sun.target.position.copy(p)
    sun.position.copy(p).add(new V(59, 83, 28))
    r.shadowMap.needsUpdate = true
  }
}
const pacingControl = pacing(r, mobile)
let last = performance.now()
function frame(now) {
  if (!pacingControl.begin(now)) {
    requestAnimationFrame(frame)
    return
  }
  let dt = Math.min(0.069, (now - last) / 1000)
  last = now
  elapsed += dt
  for (let t = dt; t > 0; t -= 0.008) move(Math.min(0.008, t))
  pose(dt)
  fx.draw(dt)
  camera(dt)
  detail(p)
  animateSouth(elapsed, p)
  updateWorld(elapsed, cam)
  sound('shore', p.z)
  render(scene)
  pacingControl.end(now)
  requestAnimationFrame(frame)
}
halls.forEach((_, i) => hallStatus(i, 'loading'))
await new Promise((resolve, reject) =>
  requestAnimationFrame((now) => {
    try {
      frame(now)
      resolve()
    } catch (error) {
      reject(error)
    }
  }),
)
$('hud').hidden = false
$('status').style.opacity = '0'
$('status').style.pointerEvents = 'none'
setTimeout(() => $('status').remove(), 420)
requestAnimationFrame(() => {
  loadLibrary()
  for (let i = 0; i < 3; i++) loadDistrict(loader, i, hallStatus)
})
if (new URLSearchParams(location.search).has('inspect'))
  window.view = {
    p,
    hero,
    cam,
    r,
    scene,
    water,
    move,
    pose,
    stairs,
    keys,
    reset,
    floor,
    valid,
    go(x, z, a = 0, b = 0.12, d = 5.3) {
      reset()
      p.set(x, floor(x, z), z)
      hero.position.copy(p)
      filteredY = p.y
      yaw = a
      pitch = b
      zoom = dist = d
      focusY = p.y + 1.27
    },
    state: () => ({ ground, climb, vy, frames: pacingControl.frames }),
  }
