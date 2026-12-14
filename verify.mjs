// Run with a local Vite server and playwright-core installed in tmp/.
import { chromium } from './tmp/node_modules/playwright-core/index.mjs'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'chrome' }),
  errors = []
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.goto((process.argv[2] || 'http://localhost:5174/') + '?inspect')
  await page.waitForFunction(() => window.view)
  const report = await page.evaluate(async () => {
    const { go, keys, move, p, state, r } = view
    go(0, 19)
    const loop = []
    for (const [x, z] of [
      [-54, 19],
      [-54, -7],
      [-59, -9],
      [-59, -29],
      [-48, -40],
      [22, -40],
      [49, -13],
      [32, 9],
      [32, 22],
      [0, 22],
      [0, 19],
    ]) {
      let hit = false
      for (let j = 0; j < 1800; j++) {
        const dx = x - p.x,
          dz = z - p.z
        keys.clear()
        if (Math.hypot(dx, dz) < 0.25) {
          hit = true
          break
        }
        if (Math.abs(dx) > 0.18) keys.add(dx > 0 ? 'KeyD' : 'KeyA')
        if (Math.abs(dz) > 0.18) keys.add(dz > 0 ? 'KeyS' : 'KeyW')
        if (Math.hypot(dx, dz) > 2.5) keys.add('ShiftLeft')
        move(0.008)
      }
      loop.push([x, z, hit])
      if (!hit) break
    }
    const step = (dir, time, jump = false) => {
      keys.clear()
      keys.add('ShiftLeft')
      keys.add('Key' + dir)
      if (jump) dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' }))
      let peak = 0,
        climbed = false
      for (let i = 0; i < time * 125; i++) {
        move(0.008)
        peak = Math.max(peak, p.y)
        climbed ||= !!state().climb
      }
      keys.clear()
      return { end: p.toArray(), peak, climbed }
    }
    go(0, 32)
    let entrance = step('W', 11)
    go(0, 23)
    let jump = step('S', 0.9, true)
    go(-33, -46.3)
    let grab = step('W', 1.1, true)
    go(0, 47)
    let bank = step('S', 5)
    const stairs = []
    for (const run of [false, true])
      for (const down of [false, true]) {
        go(0, down ? -1 : 17)
        keys.add(down ? 'KeyS' : 'KeyW')
        if (run) keys.add('ShiftLeft')
        let maxDelta = 0,
          reversals = 0,
          maxSlip = 0,
          maxHipDelta = 0,
          lastHip
        const levels = new Set()
        for (let frame = 0; frame < (run ? 460 : 850); frame++) {
          const before = view.hero.position.y
          for (let i = 0; i < 3; i++) move(1 / 180)
          view.pose(1 / 60)
          const hip = view.hero.getObjectByName('Torso').getWorldPosition(p.clone()).y
          if (lastHip !== undefined) maxHipDelta = Math.max(maxHipDelta, Math.abs(hip - lastHip))
          lastHip = hip
          if (view.stairs.weight === 1) {
            const { foot, support } = view.stairs.plan
            const sole = view.hero.getObjectByName('Foot' + foot).localToWorld(p.clone().set(0, -0.11, 0.037))
            levels.add(Math.round(sole.y * 100))
            maxSlip = Math.max(
              maxSlip,
              Math.abs(sole.z - support.z),
              Math.abs(sole.y - view.floor(sole.x, sole.z, 0)),
            )
          }
          const delta = (view.hero.position.y - before) * (down ? -1 : 1)
          maxDelta = Math.max(maxDelta, Math.abs(delta))
          if (delta < -0.001) reversals++
        }
        keys.clear()
        stairs.push({
          run,
          down,
          maxDelta,
          maxHipDelta,
          maxSlip,
          levels: levels.size,
          reversals,
          height: view.hero.position.y,
        })
      }
    function traverse(x, z, points, elevated = false) {
      go(x, z)
      for (const [index, [u, v]] of points.entries()) {
        let hit = false
        for (let i = 0; i < 2200; i++) {
          const dx = u - p.x,
            dz = v - p.z
          keys.clear()
          if (Math.hypot(dx, dz) < 0.175) {
            hit = true
            break
          }
          if (Math.abs(dx) > 0.115) keys.add(dx < 0 ? 'KeyA' : 'KeyD')
          if (Math.abs(dz) > 0.115) keys.add(dz < 0 ? 'KeyW' : 'KeyS')
          if (Math.hypot(dx, dz) > 2.6) keys.add('ShiftLeft')
          move(0.008)
          if (elevated && index > 2 && Math.abs(p.y - 3.75) > 0.01)
            throw Error(`Left skywalk near ${p.toArray()}`)
        }
        keys.clear()
        for (let i = 0; i < 70; i++) move(0.008)
        if (!hit) throw Error(`Route blocked at ${p.toArray()} before ${u},${v}`)
      }
      return points.length
    }
    const courts = {
      skywalk: traverse(
        80.12,
        63,
        [
          [80.12, 69.2],
          [81.88, 69.2],
          [81.88, 63.8],
          [86.4, 63.8],
          [86.4, 66.8],
          [101, 66.8],
          [101, 113],
          [105, 113],
          [105, 117],
          [109, 117],
          [109, 121],
          [113, 121],
          [113, 155],
          [115, 155],
          [115, 198],
          [109, 198],
          [109, 202],
          [77, 202],
          [77, 208],
          [71, 208],
          [71, 243],
        ],
        true,
      ),
      lower: traverse(136, 71, [
        [95, 71.5],
        [88, 71.5],
      ]),
      middle: traverse(147, 155, [
        [105, 155],
        [96, 155],
      ]),
      upper: traverse(110, 243, [[50, 243]]),
      shore: traverse(30, 34, [
        [32, 49],
        [37, 60],
        [54, 76],
        [53, 82],
        [55, 90],
        [57, 101],
        [59, 120],
        [64, 152],
        [70, 164],
        [72, 187],
        [68, 198],
        [51, 206],
        [35, 219],
        [35, 229],
        [34, 244],
        [64, 243],
      ]),
    }
    const fps = []
    for (const args of [
      [-6.8, 38, -0.158, -0.067],
      [0, 51, Math.PI, 0.15],
      [-15, -39, Math.PI, 0],
      [128, 71.5, 1.57, -0.018],
      [140, 156.5, 1.57, -0.018],
      [101, 243.5, 1.57, -0.018],
      [61, 132, 1.57, 0.08],
    ]) {
      go(...args)
      for (let i = 0; i < 8; i++) await new Promise(requestAnimationFrame)
      let t = performance.now()
      for (let i = 0; i < 60; i++) await new Promise(requestAnimationFrame)
      fps.push(+(60000 / (performance.now() - t)).toFixed(1))
    }
    return {
      loop,
      entrance,
      jump,
      grab,
      bank,
      stairs,
      courts,
      fps,
      resolution: [r.domElement.width, r.domElement.height],
    }
  })
  console.log(JSON.stringify(report, null, 2))
  assert.ok(report.loop.length === 11 && report.loop.every((a) => a[2]))
  assert.ok(report.entrance.end[1] > 2.5 && report.entrance.end[2] < -3)
  assert.ok(report.jump.peak > 0.95 && report.jump.end[1] === 0)
  assert.ok(report.grab.climbed)
  assert.ok(report.bank.end[1] < -0.9)
  for (const s of report.stairs) {
    assert.ok(s.maxDelta < 0.075 && s.reversals === 0)
    assert.ok(s.levels === 18 && s.maxSlip < 0.002 && s.maxHipDelta < 0.06)
    assert.ok(Math.abs(s.height - (s.down ? 0 : 2.55)) < 0.01)
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
