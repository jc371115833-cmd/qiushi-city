import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { byId, readAreas } from '../../../../tools/areas.mjs'
import { startBrowser } from '../../../../tools/live.mjs'

const area = byId(readAreas({ preview: 'haining' }), 'haining')
if (area.preview) process.env.QIUSHI_PREVIEW_AREA = area.id
const server = await createServer({ optimizeDeps: { force: !!area.preview }, server: { host: '127.0.0.1', port: 0, hmr: false, watch: null }, logLevel: 'error' })
await server.listen()
const url = new URL(area.path, server.resolvedUrls.local[0]).href
let browser
const errors = []
async function visit(touch) {
  const options = touch ? { width: 390, height: 844 } : { width: 1366, height: 820 }
  const page = await browser.newPage({ viewport: options, isMobile: touch, hasTouch: touch, acceptDownloads: true })
  page.setDefaultTimeout(50000)
  page.on('response', (response) => {
    if (response.status() >= 400) console.error('HTTP', response.status(), new URL(response.url()).pathname)
  })
  page.on('pageerror', (e) => { console.error(e); errors.push(e.message) })
  page.on('console', (m) => {
    if (m.type() === 'error' || /VALIDATE_STATUS|INVALID_FRAMEBUFFER|WebGL: INVALID_|GL_INVALID_/.test(m.text())) {
      console.error(m.text())
      errors.push(m.text())
    }
  })
  const click = (s) => touch ? page.locator(s).tap() : page.locator(s).click()
  const key = (k) => page.keyboard.press(k)
  const book = () => page.evaluate(() => JSON.parse(localStorage.getItem('haining.adventure.1')))
  const shot = async (name) => {
    await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))))
    if (process.env.QIUSHI_SCENERY === '1') await page.screenshot({ path: 'artifacts/hn-' + options.width + '-' + name + '.jpg', quality: 90 })
  }
  const ready = async () => {
    await page.waitForFunction(() => document.querySelector('[data-boot]').hidden || document.documentElement.classList.contains('failed'))
    assert.equal(await page.locator('html.failed').count(), 0)
  }
  try {
    await page.goto(url, { waitUntil: 'domcontentloaded' })
    await ready()
    await shot('title')
    assert.equal(await book(), null)
    await click('#title [data-switch-area]')
    await click('[data-area-picker] button')
    if (area.preview && !touch) {
      await click('#title [data-switch-area]')
      await click('[data-area-picker] [data-destination="yuquan"]')
      await page.waitForSelector('html[data-area="yuquan"]')
      assert.equal(await page.locator('[data-boot] [data-destination="haining"]').count(), 0)
      await page.goBack({ waitUntil: 'domcontentloaded' })
      await ready()
      assert.equal(await page.getAttribute('html', 'data-area'), 'haining')
    }
    await click('[data-act=survey]')
    if (touch) {
      await click('#views button:nth-child(4)')
      await shot('survey')
    } else {
      assert.deepEqual(await page.locator('#views button').allTextContents(), ['南门', '东路口', '过街', '启尔桥', '全校'])
      for (let i = 0; i < 5; i++) {
        await click('#views button:nth-child(' + (i + 1) + ')')
        await shot('view-' + i)
      }
      await key('u')
      await page.locator('#camera-nav').waitFor({ state: 'hidden' })
      await key('u')
    }
    await click('#close-views')
    assert.equal(await page.locator('#world').evaluate((canvas) => getComputedStyle(canvas).touchAction), 'none')
    console.log('海宁标题与校核机位', options.width)
    await click(touch ? '#portrait-start' : '#begin')
    await page.locator('#hud').waitFor()
    await page.locator('#openMap:text-is("南门")').waitFor()
    await shot('gate')
    assert.deepEqual((await book()).visited, ['gate'])
    // Set the destination while standing at the gate, then change mode.
    // Getting on or off a bicycle must not silently cancel the chosen stop.
    await click('#map')
    await click('[data-place=bridge]')
    await click('#plan')
    await page.locator('#taskName:text-is("前往启尔桥")').waitFor()
    await page.locator('#taskHint:text-matches("^步行约")').waitFor()
    const checkRide = async () => {
      await page.locator('#taskHint:text-matches("骑行.+步行")').waitFor()
      await click('#map')
      await page.locator('[data-place=bridge][aria-current=true]').waitFor()
      await page.locator('.hn-target p:has-text("蓝线终点下车")').waitFor()
      assert.equal(await page.textContent('#plan'), '取消导航')
      await shot('ride-transfer')
      await click('[data-place=clock]')
      await page.locator('.hn-target p:text-matches("^骑行约")').waitFor()
      await click('#atlas [data-close]')
    }
    const checkFoot = async () => {
      await page.locator('#taskName:text-is("前往启尔桥")').waitFor()
      await page.locator('#taskHint:text-matches("^步行约")').waitFor()
      await click('#map')
      await click('#plan')
      await page.locator('#taskName:text-is("前往启尔桥")').waitFor({ state: 'hidden' })
    }
    if (!touch) {
      await key('0')
      await page.locator('#speed').waitFor()
      await checkRide()
      await key('Numpad0')
      await page.locator('#speed').waitFor({ state: 'hidden' })
      await checkFoot()
      await key('o')
      const before = (await book()).pin
      assert.ok(before)
      await page.keyboard.down('w')
      await shot('forward')
      await page.keyboard.up('w')
      await key('o')
      assert.ok((await book()).pin.z < before.z)
      await key('2')
      await key('3')
      await key('1')
      await key('Escape')
      await page.locator('.qs-pause-layer[open]').waitFor()
      await key('Escape')
      for (const k of ['k', 'y', 't']) {
        await key(k)
        await page.locator('[data-world-menu][open]').waitFor()
        await key('Escape')
      }
    } else {
      const pad = await page.locator('#stick').boundingBox()
      await page.touchscreen.tap(pad.x + pad.width / 2, pad.y + pad.height * 0.17)
      await page.locator('#stick:not(.active)').waitFor()
      await click('#action[data-act=mount]')
      await page.locator('#speed').waitFor()
      await checkRide()
      await page.mouse.move(pad.x + pad.width / 2, pad.y + pad.height * 0.17)
      await page.mouse.down()
      await page.locator('#stick.active').waitFor()
      await page.waitForFunction(() => parseInt(document.querySelector('#speed').textContent, 10) > 0)
      await page.mouse.up()
      await page.locator('#stick:not(.active)').waitFor()
      await click('#action[data-act=mount]')
      await page.locator('#speed').waitFor({ state: 'hidden' })
      await checkFoot()
    }
    await click('#map')
    await page.locator('#findPlace').fill('qiuzhen')
    await click('[data-place=lakeside]')
    await shot('map')
    await click('#plan')
    await page.locator('#taskName:text-is("前往求真湖西岸")').waitFor()
    await click('#missionHub')
    await click('#stopRoute')
    await page.locator('#taskName:text-is("前往求真湖西岸")').waitFor({ state: 'hidden' })
    await click('#map')
    await click('[data-place=bridge]')
    await click('#go')
    await page.locator('#openMap:text-is("启尔桥")').waitFor()
    await shot('bridge')
    await click('#action')
    await click('[data-mirror="0"]')
    await click('#activity [data-close]')
    assert.equal((await book()).best[0], 0)
    for (const [index, flips] of [[0, [0, 2]], [1, [0, 1, 3, 4, 6]], [2, [0, 1, 3, 4, 8]]]) {
      if (touch && index === 1) await page.setViewportSize({ width: 844, height: 390 })
      await page.locator('#openMap:text-is("' + ['启尔桥', '钟楼', '惟学书院'][index] + '")').waitFor()
      await page.locator('#action[data-act=interact]').waitFor()
      await shot('stop-' + index)
      await click('#action')
      await shot('lamp-' + index)
      const mirrors = await page.locator('[data-mirror]').evaluateAll((buttons) => buttons.every((button) => {
        const style = getComputedStyle(button, '::after')
        return parseFloat(style.height) >= 2.5 && parseFloat(style.width) >= 14
      }))
      assert.ok(mirrors, '镜片不可见')
      for (const n of flips) await click('[data-mirror="' + n + '"]')
      await page.locator('#nextLamp').waitFor()
      assert.equal((await book()).best[index], 100)
      if (index !== 2) await click('#nextLamp')
      else {
        const download = page.waitForEvent('download')
        await click('#nextLamp')
        assert.match((await download).suggestedFilename(), /海宁.*灯影.*png/)
      }
    }
    await click('#activity [data-close]')
    await page.reload({ waitUntil: 'domcontentloaded' })
    await ready()
    assert.deepEqual((await book()).best, [100, 100, 100])
    await click('#begin')
    await click('#hudPause')
    await click('.qs-pause-layer [data-act=leave]')
    await click('.qs-pause-layer [data-act=exit]')
    await page.locator('#title').waitFor()
    if (!touch) {
      await page.goto(url + '?travel=haining&anchor=college', { waitUntil: 'domcontentloaded' })
      await ready()
      await page.locator('#openMap:text-is("惟学书院")').waitFor()
      assert.equal(new URL(page.url()).searchParams.has('travel'), false)
      for (const minute of [1080, 1260, 600]) {
        await click('#time')
        await page.locator('#clock[data-minute="' + minute + '"]').waitFor()
        if (minute === 1260) await shot('night')
      }
    }
    console.log('海宁漫游、导航、灯影、纪念卡、读档与退出通过', options.width)
  } catch (error) {
    await page.screenshot({ path: 'artifacts/hn-error-' + options.width + '.jpg' }).catch(() => {})
    console.error((await page.locator('body').innerText()).slice(-570))
    throw error
  } finally {
    await page.close()
  }
}
try {
  browser = await startBrowser()
  await visit(false)
  await visit(true)
  assert.deepEqual(errors, [])
} finally {
  await browser?.close()
  await server.close()
}
