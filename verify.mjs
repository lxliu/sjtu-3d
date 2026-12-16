// Run with a static HTTP server and playwright-core installed in tmp/.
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
  await page.goto((process.argv[2] || 'http://localhost:8080/') + '?inspect')
  await page.waitForFunction(() => window.view)
  assert(await page.evaluate(() => view.p.z > 480))
  assert.equal(await page.getAttribute('#fps', 'data-limit'), '60')
  await page.click('#fps')
  assert.equal(await page.getAttribute('#fps', 'data-limit'), '30')
  await page.keyboard.press('f')
  assert.equal(await page.getAttribute('#fps', 'data-limit'), '60')
  await page.waitForFunction(() => document.querySelector('nav span:last-child')?.textContent === '包图')
  await page.keyboard.press('5')
  assert(await page.evaluate(() => view.p.z === 38))
  await page.keyboard.press('r')
  assert(await page.evaluate(() => view.p.z > 480 && view.valid(view.p.x, view.p.z)))
  await page.evaluate(() => {
    const a = 0.236
    view.go(-4.7 + 56.4 * Math.sin(a), 270 + 56.4 * Math.cos(a), a, 1.5)
  })
  await page.mouse.wheel(0, 3600)
  await page.waitForFunction(() => view.cam.position.distanceTo(view.p) > 22)
  await page.keyboard.press('1')
  await page.mouse.move(500, 400)
  await page.mouse.down()
  await page.mouse.move(520, 400)
  assert.ok(await page.evaluate(() => view.keys.has('MouseLeft')))
  await page.keyboard.down('Shift')
  await page.mouse.up()
  assert.ok(await page.evaluate(() => !view.keys.has('MouseLeft') && view.keys.has('ShiftLeft')))
  await page.keyboard.up('Shift')
  const transitions = await page.evaluate(() => {
    const { go, keys, move, pose, p, stairs, hero } = view
    return [
      ['lower', 80.12, 64.42, Math.PI],
      ['middle', 94.12, 149.42, Math.PI],
      ['upper', 80.12, 234.42, Math.PI],
      ['diagonal', 0, 16, Math.PI / 4],
      ['reverse', 0, 16, 0],
      ['stop', 0, 16, 0],
      ['parallel', 0, 15.22, Math.PI / 2],
      ['ShiftLeft', 0, 35, 0],
      ['MouseLeft', 0, 35, 0],
    ].map(([name, x, z, yaw]) => {
      go(x, z, yaw)
      let plants = 0,
        maxHip = 0,
        last,
        rest,
        drift
      for (let frame = 0; frame < 165; frame++) {
        keys.clear()
        if (name === 'MouseLeft' || name === 'ShiftLeft') keys.add(name)
        if (name !== 'stop' || frame < 46 || frame > 90)
          keys.add(name === 'reverse' && frame > 60 ? 'KeyS' : 'KeyW')
        for (let i = 0; i < 3; i++) move(1 / 180)
        pose(1 / 60)
        const y = hero.getObjectByName('Torso').getWorldPosition(p.clone()).y
        if (frame) maxHip = Math.max(maxHip, Math.abs(y - last))
        last = y
        if (stairs.weight === 1) plants++
        if (frame === 76) rest = p.clone()
        if (frame === 90) drift = rest.distanceTo(p)
      }
      keys.clear()
      return { name, plants, maxHip, drift, y: p.y, z: p.z }
    })
  })
  for (const test of transitions) {
    assert.ok(test.maxHip < 0.06, test.name)
    if (['lower', 'middle', 'upper'].includes(test.name)) assert.ok(test.y >= 1.8 && test.plants > 0)
    if (test.name === 'parallel') assert.equal(test.plants, 0)
    if (test.name === 'stop') assert.ok(test.drift < 0.001 && test.y > 0.8)
    if (test.name === 'diagonal') assert.ok(test.y > 0.8)
    if (test.name === 'reverse') assert.ok(test.z > 16)
  }
  assert.equal(transitions.at(-1).z, transitions.at(-2).z)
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
    // Compare the same elapsed second at both render cadences. Movement
    // and gravity must not be accidentally tied to the number of frames.
    const cadence = [30, 60].map((hz) => {
      go(0, 23)
      keys.clear()
      keys.add('KeyS')
      keys.add('ShiftLeft')
      dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' }))
      let height = 0
      for (let i = 0; i < hz; i++) {
        for (let t = 1 / hz; t > 0; t -= 0.008) move(Math.min(t, 0.008))
        height = Math.max(height, p.y)
      }
      keys.clear()
      return { hz, height, distance: p.z - 23 }
    })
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
          minDownClearance = Infinity,
          minRearReach = Infinity,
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
            const { foot, support, previous, next, t } = view.stairs.plan
            // A planted sole alone cannot detect a crouch during downhill transfer.
            if (previous.y > support.y && support.y > next.y && t >= 0.4 && t <= 0.55)
              minDownClearance = Math.min(minDownClearance, hip - support.y)
            // At handoff the upper leg must not collapse onto the rear shoe.
            if (support.y > next.y && t > 0.94) {
              const hip = view.hero.getObjectByName('Thigh' + foot).getWorldPosition(p.clone())
              const ankle = view.hero.getObjectByName('Foot' + foot).getWorldPosition(p.clone())
              minRearReach = Math.min(minRearReach, hip.distanceTo(ankle))
            }
            // During heel lift the toe, not the centre of the sole, is stationary.
            const { toe, dir } = view.stairs.plan
            const sole = view.hero
              .getObjectByName('Foot' + foot)
              .localToWorld(p.clone().set(0, -0.11, 0.037 + toe))
            levels.add(Math.round(sole.y * 100))
            maxSlip = Math.max(
              maxSlip,
              Math.abs(sole.z - support.z - dir.z * toe),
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
          minDownClearance: down ? minDownClearance : null,
          minRearReach: down ? minRearReach : null,
          maxSlip,
          levels: levels.size,
          reversals,
          height: view.hero.position.y,
        })
      }
    function traverse(x, z, points, elevated = false, yaw = 0) {
      go(x, z, yaw)
      const cs = Math.cos(yaw),
        sn = Math.sin(yaw)
      for (const [index, [u, v]] of points.entries()) {
        let hit = false
        for (let i = 0; i < 2200; i++) {
          const dx = (u - p.x) * cs - (v - p.z) * sn,
            dz = (u - p.x) * sn + (v - p.z) * cs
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
    // Survey landmarks in the entrance frame, followed by the existing eastern lake walk.
    const axis = 0.236,
      south = (u, v) => [
        -4.7 + u * Math.cos(axis) + v * Math.sin(axis),
        270 - u * Math.sin(axis) + v * Math.cos(axis),
      ]
    const path = (points) => points.map(([u, v]) => south(u, v))
    courts.gateToLibrary = traverse(
      ...south(4, 228),
      [
        ...path([
          [4, 150],
          [4, 122],
          [8.6, 88],
          [8.6, 70],
          [5, 51],
          [4, 38],
          [3, 19],
          [10, 10],
          [10, -9],
          [18, -18],
          [26, -19],
          [31, -26],
          [33, -36],
        ]),
        [25, 232],
        [34, 244],
        [35, 229],
        [35, 219],
        [51, 206],
        [68, 198],
        [72, 187],
        [70, 164],
        [64, 152],
        [59, 120],
        [57, 101],
        [55, 90],
        [53, 82],
        [54, 76],
        [37, 60],
        [32, 49],
        [30, 34],
        [21, 22],
        [0, 19],
        [0, -3.1],
      ],
      false,
      axis,
    )
    if (p.y < 2.5) throw Error('Library landing not reached')
    courts.auditorium = traverse(
      ...south(-4, 224),
      path([
        [-4, 120],
        [-40, 120],
        [-52, 129],
        [-66, 134],
        [-73, 131],
        [-76, 129],
      ]),
      false,
      axis,
    )
    if (Math.abs(p.y - 1.55) > 0.01) throw Error('Jingjing landing not reached')
    for (const side of [-1, 1]) {
      if (view.valid(...south(side * 14, 167))) throw Error('River bank open')
      courts['footpath' + side] = traverse(
        ...south(side * 9.43, 224),
        path([
          [side * 9.43, 195],
          [side * 9.43, 153],
          [side * 9.43, 118],
        ]),
        false,
        axis,
      )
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
      [...south(4, 210), axis, -0.08],
      [...south(-50, 118), axis + 1.63, -0.15],
      [...south(0, 15), axis, -0.17],
    ]) {
      go(...args)
      for (let i = 0; i < 8; i++) await new Promise(requestAnimationFrame)
      const t = performance.now(),
        n = view.state().frames
      for (let i = 0; i < 60; i++) await new Promise(requestAnimationFrame)
      fps.push(+(((view.state().frames - n) * 1000) / (performance.now() - t)).toFixed(1))
    }
    return {
      loop,
      entrance,
      jump,
      cadence,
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
  const [slow, fast] = report.cadence
  assert.ok(slow.height > 0.9 && slow.distance > 6)
  assert.ok(Math.abs(slow.height - fast.height) < 0.03 && Math.abs(slow.distance - fast.distance) < 0.03)
  assert.ok(report.grab.climbed)
  assert.ok(report.bank.end[1] < -0.9)
  for (const s of report.stairs) {
    assert.ok(s.maxDelta < 0.075 && s.reversals === 0)
    assert.ok(s.levels === 18 && s.maxSlip < 0.002 && s.maxHipDelta < 0.06)
    if (s.down) {
      assert.ok(Number.isFinite(s.minDownClearance) && s.minDownClearance > 0.4)
      assert.ok(Number.isFinite(s.minRearReach) && s.minRearReach > 0.27)
    }
    assert.ok(Math.abs(s.height - (s.down ? 0 : 2.55)) < 0.01)
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
