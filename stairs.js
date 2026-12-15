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
function anchor(start, dir, distance, foot) {
  const a = start.clone().addScaledVector(dir, distance)
  // On diagonal approaches, check the actual shoe lane. Keep some room for
  // the toe/heel instead of putting the shoe right across a riser.
  const lane = new V(dir.z, 0, -dir.x).multiplyScalar((foot - 1) * 0.093)
  const probe = a.clone().add(lane)
  const rear = edge(probe, dir.clone().negate(), 0.12)
  const front = edge(probe, dir, 0.12)
  if (rear !== null && front === null) a.addScaledVector(dir, 0.12 - rear)
  if (front !== null && rear === null) a.addScaledVector(dir, front - 0.12)
  a.y = height(probe.copy(a).add(lane))
  return a
}

// Solve in hero space, then undo the parent's rotation so torso sway cannot
// displace a planted ankle. The existing rig's local rest axis is -Y.
function leg(joints, key, ankle, weight, pitch) {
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
  const soleRotation = new Quaternion().setFromAxisAngle(new V(1, 0, 0), pitch)
  shoe.quaternion.slerp(lower.clone().invert().multiply(soleRotation), weight)
}

export function stairGait(hero, joints, contact) {
  let plan,
    weight = 0,
    stop = 0,
    release = 0,
    turn = 0
  const lastDir = new V()
  const bones = ['Thigh0', 'Knee0', 'Foot0', 'Thigh2', 'Knee2', 'Foot2'].map((k) => joints[k])
  const pose = bones.map((b) => b.quaternion.clone())
  let lastHip = 0.46
  function reset() {
    plan = null
    weight = stop = release = turn = 0
    lastDir.set(0, 0, 0)
  }
  function speed(p, input, running, supported) {
    const normal = running ? 7.12 : 3.14
    if (!supported || !input.lengthSq()) return normal
    // Brake over the approach, not at a trigger plane. Hold cadence through
    // the final weight transfer, then accelerate on the landing.
    const range = running ? 1.23 : 0.87
    const distance = edge(p, input, range)
    const approach = distance === null ? 0 : 1 - smooth(distance, 0.2, range)
    const load = Math.max(approach, plan ? smooth(weight, 0, 1) : 0)
    return MathUtils.lerp(normal, running ? 2.04 : 1.31, load)
  }
  // Keep one continuous oscillator for legs, arms and backpack. Correct its
  // phase along the shortest arc, leaving it in sync when the IK fades out.
  function phase(angle) {
    if (!plan) return angle
    const target = ((plan.foot - 1) * Math.PI) / 2 + Math.PI * plan.t
    const delta = target - angle
    return angle + Math.atan2(Math.sin(delta), Math.cos(delta)) * smooth(weight, 0, 1)
  }
  function advance(p, velocity, supported, dt, angle) {
    if (!supported) {
      reset()
      return
    }
    const moving = velocity.lengthSq() > 0.0036
    if (moving) lastDir.copy(velocity).normalize()
    if (!lastDir.lengthSq()) return
    if (
      plan &&
      (lastDir.dot(plan.dir) < 0.95 ||
        Math.abs((p.x - plan.start.x) * plan.dir.z - (p.z - plan.start.z) * plan.dir.x) > 0.085)
    ) {
      // A pivot invalidates the old line of travel, not the visible pose.
      turn = 1
      plan = null
      weight = 0
      stop = 0
    }
    if (!plan) {
      const d = edge(p, lastDir, 0.76)
      if (d === null) return
      const dir = lastDir.clone()
      const remaining = d > 0.38 ? d - 0.38 : d
      const start = p.clone().addScaledVector(dir, remaining - 0.38)
      const t = 1 - remaining / 0.38
      const foot = Math.sin(angle - Math.PI * t) > 0 ? 2 : 0
      plan = {
        dir,
        start,
        length: 0.38,
        foot,
        t,
        previous: anchor(start, dir, -0.19, 2 - foot),
        support: anchor(start, dir, 0.19, foot),
      }
      release = 0
    }
    const s = plan
    let progress = p.clone().sub(s.start).dot(s.dir)
    // Retain sub-step overshoot. Recompute only at foot contact, not on
    // every physics tick; a planted target stays fixed in world space.
    if (!s.next || progress >= s.length) {
      if (s.next) {
        progress -= s.length
        s.start.addScaledVector(s.dir, s.length)
        s.planted = false
        s.resume = 0
        stop = 0
        s.previous = s.support
        s.support = s.next
        s.length = s.nextLength
        s.foot = 2 - s.foot
        if (weight > 0.4) contact()
      }
      const end = s.start.clone().addScaledVector(s.dir, s.length)
      s.nextLength = stride(end, s.dir)
      s.next = anchor(end, s.dir, s.nextLength / 2, 2 - s.foot)
      s.level = s.previous.y === s.support.y && s.next.y === s.support.y && edge(end, s.dir, 0.8) === null
    }
    s.t = MathUtils.clamp(progress / s.length, 0, 1)
    release = s.level ? release + dt : 0
    weight = MathUtils.clamp(weight + dt * (release ? -6 : 7), 0, 1)
    const braking = velocity.lengthSq() < 0.16
    if (!braking && stop > 0.7 && s.t >= 0.67) s.planted = true
    if (!braking && stop > 0.7 && s.t < 0.67) {
      s.resume = s.t
      s.previous = s.support
      stop = 0
    }
    stop = MathUtils.clamp(stop + (braking ? 6 : -9) * dt, 0, 1)
    if (!weight && release) plan = null
  }
  function solve() {
    joints.Torso.position.z = 0
    if (!plan || !weight) return
    const { support, previous, next, t, foot, dir } = plan,
      w = smooth(weight, 0, 1)
    const u = plan.resume ? Math.max(0, (t - plan.resume) / (1 - plan.resume)) : t
    const right = new V(dir.z, 0, -dir.x),
      swing = previous.clone().lerp(next, smooth(u, 0.015, 0.985))
    // Lift early on ascent; wait until the heel clears the edge on descent.
    const lift = smooth(u, 0, 0.22)
    const settle = smooth(u, 0.78, 1)
    const from = Math.max(previous.y, support.y)
    const to = Math.max(next.y, support.y)
    const arc = MathUtils.lerp(from, to, smooth(u, 0.26, 0.67)) + 0.055 * Math.sin(Math.PI * u)
    swing.y = MathUtils.lerp(MathUtils.lerp(previous.y, arc, lift), next.y, settle)
    const descending = previous.y > support.y || support.y > next.y
    if (descending) {
      // Sweep the trailing shoe past the lip before lowering it. Avoid the
      // high knee lift used to clear an uphill riser.
      const travel = smooth(u, 0, 0.86) * 0.82 + smooth(u, 0.52, 1) * 0.18
      swing.lerpVectors(previous, next, travel)
      swing.y =
        MathUtils.lerp(previous.y, support.y, smooth(u, 0.32, 0.54)) +
        (next.y - support.y) * smooth(u, 0.74, 1) +
        0.019 * Math.sin(Math.PI * u)
    }
    // Clear the riser before bringing the free foot alongside the planted one.
    const rest = t >= 0.67 ? next : support
    const clearance = Math.max(swing.y, rest.y) + (rest === next ? 0 : 0.045)
    const y = MathUtils.lerp(swing.y, clearance, smooth(stop, 0, 0.32))
    swing.lerp(rest, smooth(stop, 0.1, 0.88))
    swing.y = MathUtils.lerp(y, rest.y, smooth(stop, 0.65, 1))
    if (plan.planted) swing.copy(next)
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
    // Roll about the ball of the foot, keeping the toe fixed through handoff.
    const landing = smooth(u, 0.55, 0.97)
    const liftHeel = smooth(t, 0.55, 1)
    const upper = previous.y > support.y, lower = support.y > next.y
    const roll = (1 - smooth(stop, 0, 1)) * (plan.planted ? 0 : 1)
    const stancePitch = roll * ((upper ? 0.29 * (1 - smooth(t, 0, 0.35)) : 0) + (lower ? 0.22 * liftHeel : 0))
    const swingPitch = roll * ((upper ? 0.22 * (1 - smooth(u, 0.14, 0.54)) : 0) + (lower ? 0.29 * landing : 0))
    // Carry the hips ahead of the rear ankle for the whole flight, not a
    // forward lurch at each contact. Ease in and out on the landings.
    const shift = (upper ? 1 : smooth(t, 0, 1)) * (lower ? 1 : 1 - smooth(t, 0, 1))
    joints.Torso.position.z = descending ? 0.074 * shift * w * roll : 0
    const toe = 0.133
    function pivot(ankle, angle) {
      const lever = new V(0, -sole, offset + toe)
      ankle.add(lever).sub(lever.applyAxisAngle(new V(1, 0, 0), angle))
    }
    pivot(feet[0], stancePitch)
    pivot(feet[1], swingPitch)
    plan.toe = stancePitch ? toe : 0
    // Lower the pelvis only as far as necessary to reach both ankle targets.
    const entry = Math.min(previous.y, support.y),
      exit = Math.min(support.y, next.y)
    const transfer = MathUtils.lerp(
      MathUtils.lerp(entry, exit, smooth(t, 0, 1)),
      Math.min(support.y, rest.y),
      smooth(stop, 0.35, 1),
    )
    let pelvis = transfer - hero.position.y + 0.355 + 0.045 * Math.sin(Math.PI * t)
    if (descending) {
      // Stay tall over the loaded leg until the free foot passes it. The
      // reach constraint below bends the supporting knee at touchdown.
      const drop = (support.y - next.y) * smooth(t, 0.41, 1)
      const standing = support.y + 0.458 + 0.016 * Math.cos(2 * Math.PI * t) - drop
      const target = MathUtils.lerp(standing, Math.min(support.y, rest.y) + 0.433, smooth(stop, 0.35, 1))
      const enter = previous.y === support.y ? smooth(t, 0, 0.45) : 1
      const leave = next.y === support.y ? 1 - smooth(t, 0.55, 1) : 1
      pelvis = MathUtils.lerp(pelvis, target - hero.position.y, enter * leave)
    }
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
      const lateral = (feet[i].x - hip.x) ** 2 + (feet[i].z - hip.z - joints.Torso.position.z) ** 2
      pelvis = Math.min(pelvis, feet[i].y - hip.y + Math.sqrt(Math.max(0.01, 0.346 ** 2 - lateral)))
    }
    joints.Torso.position.y = MathUtils.lerp(joints.Torso.position.y, pelvis, w)
    leg(joints, foot, feet[0], w, stancePitch)
    leg(joints, 2 - foot, feet[1], w, swingPitch)
  }
  function apply(dt) {
    solve()
    if (turn) {
      const blend = Math.exp(-dt * 12) * smooth(turn, 0, 0.82)
      bones.forEach((bone, i) => bone.quaternion.slerp(pose[i], blend))
      joints.Torso.position.y = MathUtils.lerp(joints.Torso.position.y, lastHip - hero.position.y, blend)
      turn = Math.max(0, turn - dt * 7)
    }
    bones.forEach((bone, i) => pose[i].copy(bone.quaternion))
    lastHip = joints.Torso.position.y + hero.position.y
  }
  return {
    reset,
    phase,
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
