import assert from 'node:assert/strict'
import test from 'node:test'
import { setControlScheme } from '../engine/controls'
import { icon } from '../ui/icons'
import { interactionMarkup } from '../ui/hud/interaction'
import { bindToolbar, toolbarMarkup } from '../ui/hud/toolbar'

test('四校快捷栏的常驻操作和相机顺序一致，保留本校入口且不占用菜单事件', () => {
  for (const [thirdView, local] of [['远景', 'progress'], ['航拍', 'anchor']]) {
    const html = toolbarMarkup({ thirdView, local })
    const [row, drawer] = html.split('<div id="hudShortcuts" hidden>')
    const actions = part => Array.from(part.matchAll(/data-hud-action="(\w+)"/g), hit => hit[1])
    assert.deepEqual(actions(row), ['perspective', 'garage', 'reset'])
    assert.match(row, /id="hudMore"[^>]+aria-expanded="false" aria-controls="hudShortcuts"/)
    assert.deepEqual(actions(drawer), [
      'view0', 'view1', 'view2', 'character', 'buildings', local, 'weather', 'full', 'how',
    ])
    assert.deepEqual(Array.from(drawer.matchAll(/data-mode="(\d)"/g), hit => hit[1]), ['0', '1', '2'])
    assert(drawer.includes(thirdView))
    assert.equal(drawer.includes('id="personal"'), local === 'anchor')
    assert.doesNotMatch(html, /data-act=/)
  }
})

test('切换键位刷新快捷栏，关闭后不吞掉下一次 Esc，键盘打开时聚焦当前视角', t => {
  const previous = globalThis.window
  const win = globalThis.window = new EventTarget()
  const button = (hudAction, label) => ({
    dataset: { hudAction }, 'aria-label': label, badge: {},
    setAttribute(name, value) { this[name] = value },
    getAttribute(name) { return this[name] },
    querySelector() { return this.badge },
    focus() { this.focused = true },
  })
  const garage = button('garage', '车库'), full = button('full', '全屏'), trigger = button()
  const modes = [0, 1, 2].map(id => button('view' + id))
  const drawer = {
    hidden: true, querySelectorAll: () => modes,
    querySelector: () => modes.find(mode => mode['aria-pressed'] === 'true'),
  }
  const bar = Object.assign(new EventTarget(), {
    querySelector: id => id === '#hudMore' ? trigger : drawer,
    querySelectorAll: () => [garage, full],
  })
  const toolbar = bindToolbar({ querySelector: () => bar })
  t.after(() => {
    toolbar.close()
    setControlScheme('unified')
    if (previous === undefined) delete globalThis.window
    else globalThis.window = previous
  })
  assert.equal(garage.title, '车库（B）')
  assert.equal(full.title, '全屏（F8）')
  assert.equal(full.badge.textContent, 'F8')
  assert(!full.badge.hidden)
  setControlScheme('legacy')
  assert.equal(garage.badge.textContent, 'I')
  assert.equal(full.title, '全屏（F）')
  assert(!full.badge.hidden)
  toolbar.selectView(1)
  trigger.onclick({ detail: 0 })
  assert(!drawer.hidden && modes[1].focused)
  assert.equal(trigger['aria-expanded'], 'true')
  const escape = () => win.dispatchEvent(Object.assign(new Event('keydown', { cancelable: true }), { key: 'Escape' }))
  assert.equal(escape(), false)
  assert(drawer.hidden && trigger.focused)
  assert.equal(trigger['aria-expanded'], 'false')
  assert.equal(escape(), true)
  for (const reason of ['pointerdown', 'focusin', 'blur']) {
    trigger.onclick({ detail: 1 })
    assert(!drawer.hidden)
    win.dispatchEvent(new Event(reason))
    assert(drawer.hidden)
  }
})

test('与载具同时出现的对话按钮保持独立图标，骑行和划艇提示使用对应图标', () => {
  for (const glyph of ['bike', 'kayak', 'fork', 'board']) {
    const html = interactionMarkup('交谈', '上车', 'phone', glyph)
    assert(html.includes(icon('phone', 19)))
    assert(html.includes(icon(glyph, 19)))
    assert(!html.includes(icon('car', 19)))
  }
})
