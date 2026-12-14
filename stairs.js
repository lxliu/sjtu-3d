import { MathUtils, Quaternion, Vector3 } from 'three'
import { floor } from './world.js'

const V = Vector3,
  smooth = MathUtils.smoothstep
const down = new V(0, -1, 0),
  forward = new V(0, 0, 1)
const sole = 0.11,
  offset = 0.037
const height = (v) => floor(v.x, v.z, 0)
const isStep = (d) => Math.abs(d) >= 0.12 && Math.abs(d) <= 0.19

// Probe the rendered tread, not the character's collision capsule: the latter
// touches a riser about half a tread before the centre of the shoe does.
function edge(origin, dir, limit) {
  const probe = origin.clone(),
    y = height(origin)
  for (let i = 1; i <= Math.ceil(limit / 0.04); i++) {
    let hi = Math.min(limit, i * 0.04),
      lo = (i - 1) * 0.04
    const dy = height(probe.copy(origin).addScaledVector(dir, hi)) - y
    if (Math.abs(dy) < 0.01) continue
    if (!isStep(dy)) return null
    for (let j = 0; j < 8; j++) {
      let mid = (lo + hi) / 2
      if (Math.abs(height(probe.copy(origin).addScaledVector(dir, mid)) - y) < 0.01) lo = mid
      else hi = mid
    }
    return hi
  }
  return null
}

// A wide lakeside tread takes two short strides. Keep the last stride aligned
// with the next riser so neither toe nor heel ends up hanging over its edge.
function stride(start, dir) {
  const inset = start.clone().addScaledVector(dir, 0.012)
  const d = edge(inset, dir, 1.04)
  if (d === null) return 0.38
  const width = d + 0.012
  return width / Math.max(1, Math.ceil(width / 0.48))
}
function anchor(start, dir, distance) {
  const a = start.clone().addScaledVector(dir, distance)
  a.y = height(a)
  return a
}

// Solve in hero space, then undo the parent's rotation so torso sway cannot
// displace a planted ankle. The existing rig's local rest axis is -Y.
function leg(joints, key, ankle, weight) {
  const torso = joints.Torso,
    thigh = joints['Thigh' + key],
    knee = joints['Knee' + key],
    shoe = joints['Foot' + key]
  const a = knee.position.length(),
    b = shoe.position.length()
  const hip = thigh.position.clone().applyQuaternion(torso.quaternion).add(torso.position)
  const delta = ankle.clone().sub(hip),
    len = MathUtils.clamp(delta.length(), Math.abs(a - b) + 0.0001, a + b - 0.0001)
  delta.normalize()
  const pole = forward.clone().addScaledVector(delta, -forward.dot(delta)).normalize()
  const along = (a * a - b * b + len * len) / (2 * len)
  const femur = delta
    .clone()
    .multiplyScalar(along)
    .addScaledVector(pole, Math.sqrt(Math.max(0, a * a - along * along)))
  const shin = delta.multiplyScalar(len).sub(femur)
  const upper = new Quaternion().setFromUnitVectors(down, femur.normalize())
  const lower = new Quaternion().setFromUnitVectors(down, shin.normalize())
  thigh.quaternion.slerp(torso.quaternion.clone().invert().multiply(upper), weight)
  knee.quaternion.slerp(upper.clone().invert().multiply(lower), weight)
  shoe.quaternion.slerp(lower.clone().invert(), weight)
}

export function stairGait(hero, joints, contact) {
  let plan,
    weight = 0,
    lastDir = new V(),
    stop = 0
  function reset() {
    plan = null
    weight = stop = 0
    lastDir.set(0, 0, 0)
  }
  function speed(p, input, running, supported) {
    const normal = running ? 7.12 : 3.14
    if (!supported || !input.lengthSq()) return normal
    const approach = edge(p, input, 1.18)
    const near = approach !== null || edge(p, input.clone().negate(), 0.76) !== null || plan
    return near ? (running ? 1.78 : 1.02) : normal
  }
  function advance(p, velocity, supported, dt) {
    if (!supported) {
      reset()
      return
    }
    const moving = velocity.lengthSq() > 0.0036
    if (moving) lastDir.copy(velocity).normalize()
    if (!lastDir.lengthSq()) return
    if (plan && lastDir.dot(plan.dir) < 0.91) reset()
    if (!lastDir.lengthSq()) return
    if (!plan) {
      const d = edge(p, lastDir, 0.38)
      if (d === null) return
      const dir = lastDir.clone(),
        start = p.clone().addScaledVector(dir, d - 0.38)
      plan = {
        dir,
        start,
        length: 0.38,
        foot: 0,
        previous: anchor(start, dir, -0.19),
        support: anchor(start, dir, 0.19),
        t: 0,
      }
    }
    const s = plan,
      progress = p.clone().sub(s.start).dot(s.dir)
    const end = s.start.clone().addScaledVector(s.dir, s.length)
    const nextLength = stride(end, s.dir)
    s.next = anchor(end, s.dir, nextLength / 2)
    s.t = MathUtils.clamp(progress / s.length, 0, 1)
    if (progress >= s.length) {
      s.start = end
      s.previous = s.support
      s.support = s.next
      s.length = nextLength
      s.next = anchor(
        end,
        s.dir,
        nextLength + 0.5 * stride(end.clone().addScaledVector(s.dir, nextLength), s.dir),
      )
      s.foot = 2 - s.foot
      s.t = 0
      if (weight > 0.4) contact()
    }
    const level = s.previous.y === s.support.y && s.next.y === s.support.y
    const leaving = level && edge(p, s.dir, 0.8) === null
    weight = MathUtils.clamp(weight + dt * (leaving ? -7 : 9), 0, 1)
    stop = MathUtils.damp(stop, moving ? 0 : 1, 14, dt)
    if (!weight && leaving) plan = null
  }
  function apply() {
    if (!plan || !weight) return
    const { support, previous, next, t, foot, dir } = plan,
      w = smooth(weight, 0, 1)
    const right = new V(dir.z, 0, -dir.x),
      swing = previous.clone().lerp(next, smooth(t, 0.015, 0.985))
    // Lift early on ascent; wait until the heel clears the edge on descent.
    const lift = smooth(t, 0, 0.22)
    const settle = smooth(t, 0.78, 1)
    const from = Math.max(previous.y, support.y)
    const to = Math.max(next.y, support.y)
    const arc = MathUtils.lerp(from, to, smooth(t, 0.26, 0.67)) + 0.055 * Math.sin(Math.PI * t)
    swing.y = MathUtils.lerp(MathUtils.lerp(previous.y, arc, lift), next.y, settle)
    swing.lerp(support, stop)
    const inv = hero.quaternion.clone().invert()
    const local = (point, key) =>
      point
        .clone()
        .addScaledVector(right, (key - 1) * 0.093)
        .addScaledVector(dir, -offset)
        .sub(hero.position)
        .applyQuaternion(inv)
        .addScaledVector(down, -sole)
    const feet = [local(support, foot), local(swing, 2 - foot)]
    // Lower the pelvis only as far as necessary to reach both ankle targets.
    const entry = Math.min(previous.y, support.y),
      exit = Math.min(support.y, next.y)
    const transfer = MathUtils.lerp(entry, exit, smooth(t, 0, 1))
    let pelvis = transfer - hero.position.y + 0.355 + 0.045 * Math.sin(Math.PI * t)
    joints.Torso.rotation.x = MathUtils.lerp(joints.Torso.rotation.x, next.y > previous.y ? 0.16 : 0.055, w)
    joints.Torso.rotation.y *= 1 - w
    joints.Torso.rotation.z = MathUtils.lerp(
      joints.Torso.rotation.z,
      (foot - 1) * 0.037 * Math.sin(Math.PI * t),
      w,
    )
    for (let i = 0; i < 2; i++) {
      const key = i ? 2 - foot : foot,
        hip = joints['Thigh' + key].position.clone().applyQuaternion(joints.Torso.quaternion)
      const lateral = (feet[i].x - hip.x) ** 2 + (feet[i].z - hip.z) ** 2
      pelvis = Math.min(pelvis, feet[i].y - hip.y + Math.sqrt(Math.max(0.01, 0.346 ** 2 - lateral)))
    }
    joints.Torso.position.y = MathUtils.lerp(joints.Torso.position.y, pelvis, w)
    leg(joints, foot, feet[0], w)
    leg(joints, 2 - foot, feet[1], w)
  }
  return {
    reset,
    speed,
    advance,
    apply,
    get weight() {
      return weight
    },
    get plan() {
      return plan
    },
  }
}
