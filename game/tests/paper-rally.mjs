import assert from 'node:assert/strict'
import { readAreas } from '../tools/areas.mjs'
import { startSession } from '../tools/live.mjs'

// Three gates are too far from a classmate. Use the ordinary personal
// bookmark and recall action rather than mutating the running simulation.
const records = {
  yuquan: ['yuquan.v1.journal', { pin: { x: 3.3, z: 14.4, yaw: 0 } }],
  haining: ['haining.adventure.1', { version: 1, pin: { x: 309.2, z: 542.2, yaw: 0 } }],
  zhijiang: ['zhijiang.journal.1', { anchor: 'gate', bookmark: { x: 50.5, z: 96, yaw: Math.PI, pitch: -.09, view: 1 } }],
  yiwu: ['yiwu.adventure.1', { language: 'en' }],
}
const phones = { zhoushan: [390, 844], xixi: [568, 320], yiwu: [667, 375] }

async function play(browser, base, { id, path }) {
  const mobile = id in phones
  const [width, height] = phones[id] ?? [1280, 720]
  const page = await browser.newPage({ viewport: { width, height }, isMobile: mobile, hasTouch: mobile })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  const badge = page.locator('#paperRally')
  const key = name => page.keyboard.press(name)
  const phase = name => page.locator('#paperRally[data-phase=' + name + ']:visible').waitFor({ timeout: 5500 })
  const wave = () => mobile ? page.locator('[data-gesture=wave]:visible').first().tap() : key('g')
  function pass() {
    if (!mobile) return key('q')
    if (id === 'yiwu') return badge.tap()
    return page.locator('#paper:visible, #actions [data-key=KeyQ]:visible').first().tap()
  }
  try {
    page.setDefaultTimeout(6000)
    if (records[id]) await page.addInitScript(([key, data]) => localStorage.setItem(key, JSON.stringify(data)), records[id])
    await page.goto(base + path.slice(1) + '?travel=' + id + '&anchor=gate', { waitUntil: 'commit', timeout: 30000 })
    await page.locator('#life-tracker').waitFor({ timeout: 90000 })
    if (records[id]?.[1].pin || records[id]?.[1].bookmark) await key('Shift+r')
    await page.locator('#paper:visible, #actions [data-key=KeyQ]:visible').first().waitFor()
    await wave()
    await phase('invite')
    assert.equal(await badge.locator('b').innerText(), id === 'yiwu' ? 'Paper rally' : '纸飞机接力')
    const occluded = await badge.evaluate(el => {
      const r = el.getBoundingClientRect()
      const target = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
      if (!el.contains(target)) return [target?.id ?? 'outside screen']
      const list = document.querySelectorAll('#toast, .top-left button, .hud-tools button, .top-readout')
      return [...list].filter(other => {
        const box = other.getBoundingClientRect()
        if (!box.width || !box.height || getComputedStyle(other).visibility === 'hidden') return false
        return r.left < box.right && r.right > box.left && r.top < box.bottom && r.bottom > box.top
      }).map(node => node.id || node.className)
    })
    assert.deepEqual(occluded, [], '接力提示应在手指可点的空白处')
    const boost = page.locator('#boost')
    const stock = async () => Number((await boost.getAttribute('data-meter')).split('/')[0])
    const initial = await stock()
    await pass()
    for (let score = 0; score < 3; score++) {
      await page.waitForFunction(score => {
        const el = document.getElementById('paperRally')
        return !el.hidden && el.dataset.phase === 'ready' && el.querySelector('span').textContent === score + '/3'
      }, score, { timeout: 6000 })
      await pass()
    }
    await phase('result')
    assert.equal(await badge.getAttribute('data-success'), 'true')
    assert.equal(await stock(), Math.min(initial + 1, 3))
    // The refill notification is wider than the resting meter. A rotated
    // touch HUD also has to keep the two hit targets separate.
    const [x, q] = await Promise.all([
      boost.boundingBox(), page.locator('#paper:visible, #actions [data-key=KeyQ]:visible').first().boundingBox(),
    ])
    assert.ok(x && q && (x.x + x.width <= q.x || q.x + q.width <= x.x ||
      x.y + x.height <= q.y || q.y + q.height <= x.y), '纸飞机和补给按钮不得互相遮挡')
    if (id === 'xixi') {
      // Mounting must hand Q back to driving instead of consuming a catch.
      await wave()
      await phase('invite')
      await pass()
      await phase('back')
      await key('f')
      await page.locator('#drive .gauge').waitFor()
      await badge.waitFor({ state: 'hidden' })
      assert.equal(await stock(), Math.min(initial + 1, 3))
    }
    assert.deepEqual(errors, [])
    console.log('PASS', id, width + '×' + height)
  } catch (error) {
    console.error(id, errors, await badge.textContent({ timeout: 600 }).catch(() => '未出场'))
    throw error
  } finally {
    await page.close()
  }
}

const { areas, home } = readAreas()
const only = process.argv.slice(2)
for (const id of only) assert.ok(areas.some(area => area.id === id), id)
const { browser, base, close } = await startSession(home)
try {
  for (const area of areas) if (!only.length || only.includes(area.id)) await play(browser, base, area)
} finally {
  await close()
}
