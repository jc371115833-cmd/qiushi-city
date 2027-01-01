import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { byId, readAreas } from '../../../../tools/areas.mjs'
import { startBrowser } from '../../../../tools/live.mjs'
import { clickHud, expectMouse } from '../../../../tests/mouse.mjs'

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
  const click = (s) => touch ? page.locator(s).tap() : clickHud(page.locator(s))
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
  const lake = (selector) => page.locator('#lakeShow[open]' + selector).waitFor()
  const minute = (n) => page.locator('#clock[data-minute="' + n + '"]').waitFor({ state: 'attached' })
  const preferences = () => page.evaluate(() => {
    const { camera, weather, clock, autoTime } = JSON.parse(localStorage.getItem('qiushi.profile.2'))
    return { camera, weather, clock, autoTime }
  })
  async function fitControls() {
    const issues = await page.locator('#lakeShow').evaluate((panel) => {
      const items = [...panel.querySelectorAll('header, .hn-deck, button, input')]
      const misses = items.filter((el) => {
        const r = el.getBoundingClientRect()
        return r.width < 28 || r.height < 28 || r.left < -1 || r.right > innerWidth + 1 || r.top < -1 || r.bottom > innerHeight + 1
      })
      const head = panel.querySelector('header').getBoundingClientRect()
      const deck = panel.querySelector('.hn-deck').getBoundingClientRect()
      const rotated = panel.closest('#stage').classList.contains('rotated')
      if (rotated ? head.left <= deck.right : head.bottom >= deck.top) misses.push(panel)
      return misses.map((el) => el.id || el.className || el.tagName)
    })
    assert.deepEqual(issues, [], '取景栏或按钮超出可见范围')
  }
  async function align(slot) {
    const dial = page.locator('#lakeDial')
    if (touch) {
      const box = await dial.boundingBox()
      const x = 8 + (box.width - 16) * slot / 14
      await page.touchscreen.tap(box.x + x, box.y + box.height / 2)
      // Native sliders differ slightly in thumb size across platforms.
      const current = Number(await dial.inputValue())
      assert.ok(Math.abs(current - slot) <= 1, '触屏滑杆未定位到桥孔')
      if (current !== slot) await click(current < slot ? '#lakeNext' : '#lakePrev')
    } else {
      const steps = slot - Number(await dial.inputValue())
      for (let i = 0; i < Math.abs(steps); i++) await key(steps > 0 ? 'ArrowRight' : 'ArrowLeft')
    }
    await lake('[data-phase=aim][data-aligned=true]')
  }
  async function lightShow() {
    const saved = await book(), original = await preferences()
    await click('#afterLights')
    await lake('[data-bank=west][data-phase=aim]')
    await minute(1260)
    assert.equal(await page.locator('#hud').isVisible(), false)
    await fitControls()
    await shot('lake-first')
    const cast = () => touch ? click('#lakeCast') : key('e')
    const swap = () => touch ? click('#lakeSwitch') : key('q')
    await align(7)
    await cast()
    await lake('[data-phase=wave]')
    await shot('lake-wave')
    if (!touch) assert.equal(await page.evaluate(() => document.activeElement.id), 'lakeCast')
    await cast()
    await lake('[data-step="1"][data-phase=aim]')
    await cast()
    await lake('[data-step="1"][data-phase=aim][data-aligned=false]')
    assert.match(await page.textContent('#lakeHint'), /东岸/)
    await swap()
    await lake('[data-bank=east]')
    assert.match(await page.textContent('#lakePrev'), /南/)
    await align(12)
    await cast()
    await lake('[data-step="2"][data-phase=aim]')
    if (touch) {
      await page.setViewportSize({ width: 320, height: 667 })
      await fitControls()
    }
    await swap()
    await align(12)
    await lake('[data-settled=true]')
    await shot('lake-south')
    await cast()
    await lake('[data-phase=pan]')
    await cast()
    await lake('[data-paused=true]')
    await click('#lakeDial')
    assert.ok(Math.abs(Number(await page.inputValue('#lakeDial')) - 6) <= 0.2)
    await fitControls()
    await shot('lake-pan')
    await swap()
    await lake('[data-bank=east][data-paused=true]')
    const photo = page.waitForEvent('download')
    if (touch) await click('#lakePhoto')
    else await key('p')
    const jpg = await photo
    assert.match(jpg.suggestedFilename(), /海宁-湖桥映灯-东岸\.jpg/)
    assert.equal(await jpg.failure(), null)
    if (touch) await click('#lakeCut')
    else await key('r')
    await lake('[data-phase=aim][data-bank=west][data-step="0"]')
    if (touch) await click('#lakeLeave')
    else await key('Escape')
    await page.locator('#hud').waitFor()
    await minute(1080)
    await page.locator('#place:text-is("惟学书院")').waitFor()
    assert.deepEqual(await book(), saved)
    assert.deepEqual(await preferences(), original)
    if (touch) await page.setViewportSize({ width: 844, height: 390 })
    else await key('1')
    await click('#time')
    await minute(1260)
    await shot('college-lights')
    await click('#time')
    await minute(600)
  }
  async function replay() {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await click('#map')
    await click('#places [data-id=lakeside]')
    await click('#map-box [data-act=route]')
    await click('#action[data-act=mount]')
    await page.locator('#speed').waitFor()
    await click('#missionHub')
    await click('#watchLake')
    await lake('[data-phase=aim]')
    if (touch) {
      await page.setViewportSize({ width: 390, height: 844 })
      await page.locator('#stage.rotated').waitFor()
      await fitControls()
      await click('#lakeNext')
      assert.equal(await page.inputValue('#lakeDial'), '5')
      await shot('lake-rotated')
      await page.setViewportSize({ width: 844, height: 390 })
      await page.locator('#stage:not(.rotated)').waitFor()
    }
    await click('#lakeCut')
    await lake('[data-phase=pan][data-paused=true]')
    await click('#lakeLeave')
    await page.locator('#speed').waitFor()
    await page.locator('.hud-route small:has-text("求真湖西岸")').waitFor()
    await click('#map')
    await click('#places [data-id=lakeside]')
    await click('#map-box [data-act=travel]')
    await page.locator('#action:has-text("湖桥映灯")').waitFor()
    await shot('lotus')
    await click('#action')
    await lake('[data-phase=aim]')
    await click('#lakeLeave')
    await minute(600)
    await page.locator('#place:text-is("求真湖西岸")').waitFor()
    await page.emulateMedia({ reducedMotion: 'no-preference' })
  }
  try {
    await page.goto(url, { waitUntil: 'domcontentloaded' })
    await ready()
    await shot('title')
    assert.equal(await book(), null)
    await click('#title [data-home-setup]')
    await click('#activity #wide')
    await click('#activity [data-spawn=bridge]')
    if (touch) await click('#startCharacter')
    else await key('k')
    const studio = page.locator('#q-avatar[open]')
    await studio.waitFor()
    if (touch) await click('#q-cancel')
    else await key('Escape')
    await studio.waitFor({ state: 'detached' })
    await page.locator('#activity[open] [data-spawn=bridge][aria-pressed=true]').waitFor()
    assert.equal(await page.locator('#activity #wide').isChecked(), false)
    await click('#activity [data-close]')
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
    await expectMouse(page, !touch)
    await page.locator('#place:text-is("南门")').waitFor()
    await shot('gate')
    assert.deepEqual((await book()).visited, ['gate'])
    // Opening a map releases the entry lock. Previewing a different stop
    // and boarding or leaving a bike must preserve the chosen destination.
    if (touch) await click('#map')
    else await key('m')
    await expectMouse(page, false)
    await click('#places [data-id=bridge]')
    await page.locator('#map-box small:has-text("步行")').waitFor()
    await click('#map-box [data-act=route]')
    const bridgeRoute = page.locator('.hud-route small:has-text("启尔桥")')
    await bridgeRoute.waitFor()
    const checkRide = async () => {
      await click('.hud-route')
      await page.locator('#map-box small:text-matches("骑行.+步行")').waitFor()
      await shot('ride-transfer')
      await click('#places [data-id=clock]')
      await page.locator('#map-box small:text-matches("^骑行")').waitFor()
      await click('#atlas .atlas-close')
    }
    const checkFoot = async () => {
      await bridgeRoute.waitFor()
      await click('#map')
      await page.locator('#map-box small:text-matches("^步行")').waitFor()
      await click('#map-box [data-act=unpin]')
      await click('#atlas .atlas-close')
      await bridgeRoute.waitFor({ state: 'hidden' })
    }
    if (!touch) {
      await key('0')
      await page.locator('#speed').waitFor()
      await checkRide()
      await key('Numpad0')
      await page.locator('#speed').waitFor({ state: 'hidden' })
      await checkFoot()
      await key('Shift+r')
      await page.locator('#toast').filter({ hasText: '还没有可用的存点' }).waitFor()
      await key('o')
      await page.locator('#toast').filter({ hasText: 'Shift+R 返回' }).waitFor()
      const before = (await book()).pin
      assert.ok(before)
      await page.keyboard.down('w')
      await expectMouse(page, true)
      await shot('forward')
      await page.keyboard.up('w')
      await key('o')
      assert.ok((await book()).pin.z < before.z)
      const pin = (await book()).pin
      await key('r')
      await page.locator('#toast').filter({ hasText: '已就近复位' }).waitFor()
      assert.deepEqual((await book()).pin, pin)
      await key('Shift+r')
      await page.locator('#toast').filter({ hasText: '抵达 · 个人存点' }).waitFor()
      await key('2')
      await key('3')
      await key('1')
      await key('Backquote')
      await expectMouse(page, false)
      await key('Escape')
      await page.locator('.qs-pause-layer[open]').waitFor()
      await expectMouse(page, false)
      await key('Escape')
      for (const [k, tab] of [['i', 'building'], ['b', 'fleet'], ['m', 'landmark']]) {
        await key(k)
        if (k === 'b') await click('[data-world-menu][open] [data-local-garage]')
        await page.locator('#atlas[open] #' + tab + 'Tab[aria-pressed=true]').waitFor()
        await key(k)
        await page.locator('#atlas').waitFor({ state: 'hidden' })
      }
      // K opens the editor directly. Esc returns to the field, with no
      // world menu left behind. Y and T select their own handbook tabs.
      await key('k')
      await studio.waitFor()
      assert.equal(await page.locator('[data-world-menu][open]').count(), 0)
      await key('Escape')
      await studio.waitFor({ state: 'detached' })
      for (const [k, tab] of [['y', 'travel'], ['t', 'settings']]) {
        await key(k)
        await page.locator('[data-world-menu][open] [data-world-tab=' + tab + '][aria-pressed=true]').waitFor()
        await key('Escape')
        await page.locator('[data-world-menu][open]').waitFor({ state: 'hidden' })
      }
    } else {
      const pad = await page.locator('#joystick').boundingBox()
      await page.touchscreen.tap(pad.x + pad.width / 2, pad.y + pad.height * 0.17)
      await page.locator('#joystick:not(.active)').waitFor()
      await click('#action[data-act=mount]')
      await page.locator('#speed').waitFor()
      await checkRide()
      await page.mouse.move(pad.x + pad.width / 2, pad.y + pad.height * 0.17)
      await page.mouse.down()
      await page.locator('#joystick.active').waitFor()
      await page.waitForFunction(() => parseInt(document.querySelector('#speed').textContent, 10) > 0)
      await page.mouse.up()
      await page.locator('#joystick:not(.active)').waitFor()
      await click('#action[data-act=mount]')
      await page.locator('#speed').waitFor({ state: 'hidden' })
      await checkFoot()
    }
    // Classic R recalls a pin, but the visible recovery button must never teleport.
    const reset = '#touch-bar [data-hud-action=reset]'
    async function keys(scheme) {
      await click('#clock')
      await click('[data-preference=controls]')
      await click('[data-option=keys][value=' + scheme + ']')
      await click('[data-world-menu][open] .qw-close')
    }
    await keys('legacy')
    assert.equal(await page.getAttribute(reset, 'aria-keyshortcuts'), null)
    await click(reset)
    await page.locator('#toast:text-is("已就近复位")').waitFor()
    await key('r')
    await page.locator('#toast').filter({ hasText: touch ? '抵达 · 南门' : '抵达 · 个人存点' }).waitFor()
    await keys('unified')
    assert.equal(await page.getAttribute(reset, 'aria-keyshortcuts'), 'R')
    await click('#map')
    await click('#find-open')
    await page.locator('#find-query').fill('qiuzhen')
    await click('#find-rows [data-place="10"]')
    await shot('map')
    await click('#map-box [data-act=route]')
    await page.locator('.hud-route small:has-text("求真湖西岸")').waitFor()
    await click('#missionHub')
    await click('[data-task-pick=clock]')
    await page.locator('.tb-detail[data-job=clock]').waitFor()
    await click('.tb-actions [data-act=preview]')
    await page.locator('#map-box strong:has-text("钟楼")').waitFor()
    await click('#atlas .atlas-close')
    await page.locator('.hud-route small:has-text("求真湖西岸")').waitFor()
    await click('#missionHub')
    await click('#stopRoute')
    await page.locator('.hud-route small:has-text("求真湖西岸")').waitFor({ state: 'hidden' })
    await click('#missionHub')
    await click('.hn-journal [data-act=birds]')
    await page.locator('#map-box strong:has-text("东南河湾")').waitFor()
    await click('#map-box [data-act=travel]')
    await page.locator('#action:has-text("观鸟")').waitFor()
    const original = await book()
    if (touch) await click('#action')
    else await key('e')
    await page.locator('#photo.recognized #photo-target:has-text("小白鹭")').waitFor({ state: 'attached' })
    await shot('egret')
    if (touch) await click('#photo [data-act=snap]')
    else await key('Space')
    await page.locator('#album .shot-info:has-text("河湾观鸟")').waitFor()
    assert.equal((await book()).egrets.length, 1)
    assert.deepEqual((await book()).best, original.best)
    assert.deepEqual((await book()).pin, original.pin)
    await click('#album [data-act=photoBack]')
    await page.locator('#action:has-text("1/3")').waitFor()
    await click('#map')
    await click('#places [data-id=bridge]')
    await click('#map-box [data-act=travel]')
    await page.locator('#place:text-is("启尔桥")').waitFor()
    await shot('bridge')
    await click('#action')
    await click('[data-mirror="0"]')
    await click('#activity [data-close]')
    assert.equal((await book()).best[0], 0)
    for (const [index, flips] of [[0, [0, 2]], [1, [0, 1, 3, 4, 6]], [2, [0, 1, 3, 4, 8]]]) {
      if (touch && index === 1) await page.setViewportSize({ width: 844, height: 390 })
      await page.locator('#place:text-is("' + ['启尔桥', '钟楼', '惟学书院'][index] + '")').waitFor()
      await page.locator('#action[data-act=interact]').waitFor()
      await shot('stop-' + index)
      if (index === 2) {
        if (!touch) await key('3')
        await click('#time')
        await minute(1080)
      }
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
      if (index !== 2) {
        assert.equal(await page.locator('#afterLights').isVisible(), false)
        await click('#nextLamp')
      } else {
        const download = page.waitForEvent('download')
        await click('#nextLamp')
        assert.match((await download).suggestedFilename(), /海宁.*灯影.*png/)
      }
    }
    await lightShow()
    await page.reload({ waitUntil: 'domcontentloaded' })
    await ready()
    assert.deepEqual((await book()).best, [100, 100, 100])
    assert.equal((await book()).egrets.length, 1)
    await click('#begin')
    await replay()
    await click('#hudPause')
    await click('.qs-pause-layer [data-act=leave]')
    await click('.qs-pause-layer [data-act=exit]')
    await page.locator('#title').waitFor()
    if (!touch) {
      await page.goto(url + '?travel=haining&anchor=college', { waitUntil: 'domcontentloaded' })
      await ready()
      await page.locator('#place:text-is("惟学书院")').waitFor()
      assert.equal(new URL(page.url()).searchParams.has('travel'), false)
      for (const minute of [1080, 1260, 600]) {
        await click('#time')
        await page.locator('#clock[data-minute="' + minute + '"]').waitFor()
        if (minute === 1260) await shot('night')
      }
    }
    console.log('海宁漫游、导航、河湾观鸟、灯影、纪念卡、湖桥映灯、两岸拍照、读档与退出通过', options.width)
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
