import { chromium } from './tmp/node_modules/playwright-core/index.mjs'
import assert from 'node:assert/strict'
const b = await chromium.launch({ channel: 'chrome' })
try {
  const p = await b.newPage({
    isMobile: true,
    hasTouch: true,
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
  })
  p.setDefaultTimeout(12000)
  const errors = []
  p.on('pageerror', (e) => {
    errors.push(e)
    console.log(e)
  })
  p.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url())
  })
  await p.addInitScript(() => Object.defineProperty(document, 'fullscreenEnabled', { value: false }))
  await p.goto((process.argv[2] || 'http://localhost:8080/') + '?inspect')
  await p.waitForFunction(() => window.view)
  await p.tap('#begin')
  await p.waitForSelector('#sheet', { state: 'hidden' })
  const c = await p.context().newCDPSession(p)
  const send = (type, ...pts) =>
    c.send('Input.dispatchTouchEvent', {
      type: 'touch' + type,
      touchPoints: pts.map(([x, y], id) => ({ x, y, id })),
    })
  const pos = () =>
    p.evaluate(() => [
      view.p.x,
      view.p.y,
      view.p.z,
      view.cam.rotation.y,
      view.cam.position.distanceTo(view.p),
    ])
  const wait = (ms) => p.waitForTimeout(ms)
  await wait(400)
  const portrait = await pos()
  assert(
    await p.evaluate(
      () =>
        document.querySelector('#menu').getBoundingClientRect().right <= visualViewport.width &&
        document.querySelector('#leap').getBoundingClientRect().bottom <= visualViewport.height,
    ),
  )
  assert(portrait[2] > 480)
  assert.equal(await p.getAttribute('#fps', 'data-limit'), '30')
  const actual = await p.evaluate(async () => {
    const t = performance.now(),
      n = view.state().frames
    await new Promise((r) => setTimeout(r, 1200))
    return ((view.state().frames - n) * 1000) / (performance.now() - t)
  })
  console.log('mobile rendered FPS', actual)
  assert(actual > 24 && actual < 32)
  await send('Start', [80, 650])
  await send('Move', [80, 590])
  await wait(350)
  assert((await pos())[2] < portrait[2] - 0.4)
  await send('End')
  await p.tap('#menu')
  await p.tap('#places button:nth-child(5)')
  await p.setViewportSize({ width: 844, height: 390 })
  await wait(350)
  assert(await p.isHidden('#sheet'))
  const a = await pos()
  await send('Start', [120, 270], [560, 180])
  await send('Move', [120, 238], [610, 180])
  await wait(350)
  let w = await pos()
  console.log(a, w)
  assert(w[2] < a[2] - 0.25 && Math.abs(w[3] - a[3]) > 0.1)
  await send('Move', [120, 200], [610, 180])
  await send('Start', [120, 200], [610, 180], [768, 316])
  await wait(280)
  const j = await pos()
  console.log(j)
  assert(j[1] > w[1] + 0.1 && j[2] < w[2] - 0.5)
  await send('End')
  await wait(900)
  let x = await pos()
  await send('Start', [470, 150], [570, 150])
  await send('Move', [440, 150], [650, 150])
  await send('End')
  await wait(600)
  let z = await pos()
  console.log(x, z)
  assert(z[4] < x[4] - 1 && Math.abs(z[2] - x[2]) < 0.05)
  // After a pinch, simulate browser UI resizing and a missing touchend.
  await send('Start', [120, 260])
  await p.evaluate(() => window.dispatchEvent(new Event('resize')))
  assert(await p.isVisible('#stick'))
  await p.evaluate(() =>
    window.addEventListener('touchend', (e) => e.stopImmediatePropagation(), { capture: true, once: true }),
  )
  await send('End')
  await send('Start', [165, 260])
  await send('Move', [165, 200])
  await wait(350)
  assert.equal(await p.locator('#stick').evaluate((el) => el.style.left), '165px')
  assert((await pos())[2] < z[2] - 0.4)
  await send('Cancel')
  assert(await p.isHidden('#stick'))
  await p.tap('#menu')
  await p.tap('#places button:nth-child(3)')
  assert.equal((await pos())[0], 140)
  await p.setViewportSize({ width: 390, height: 844 })
  await wait(250)
  assert(await p.isHidden('#sheet'))
  assert.equal((await pos())[0], 140)
  await p.tap('#menu')
  await p.waitForFunction(() =>
    document.querySelector('#places button:first-child')?.textContent.includes('思源门'),
  )
  await p.tap('#places button:first-child')
  const gate = await pos()
  assert(gate[2] > 480)
  await send('Start', [90, 660])
  await send('Move', [90, 590])
  await wait(420)
  await send('End')
  assert((await pos())[2] < gate[2] - 1)
  await p.tap('#fps')
  assert.equal(await p.getAttribute('#fps', 'data-limit'), '60')
  await p.reload()
  await p.waitForFunction(() => window.view)
  assert.equal(await p.getAttribute('#fps', 'data-limit'), '60')
  assert.equal(errors.length, 0)
  console.log('OK')
} finally {
  await b.close()
}
