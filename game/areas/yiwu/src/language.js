import { campusName } from '../../../gameplay/campuses.ts'
import { worldEnglish } from '../../../ui/worldEnglish.ts'
import { refreshToolbarTitles } from '../../../ui/hud/toolbar.ts'
import { keyLabel, onControlChange } from '../../../engine/controls.ts'

// A single live passport owns the preference. Change labels in place so a
// language switch never respawns the player or resets a draft appearance.
export function createLanguage() {
  let passport
  const labels = new Set()
  const english = () => passport?.state.language === 'en'
  const tr = (zh, en) => english() ? en : zh
  const render = () => {
    for (const update of labels) update()
  }
  return {
    get code() { return english() ? 'en' : 'zh' },
    get english() { return english() },
    tr,
    connect(source) {
      passport = source
      render()
    },
    watch(update) {
      labels.add(update)
      update()
      return () => labels.delete(update)
    },
    toggle() {
      const saved = passport.toggleLanguage()
      render()
      return saved
    },
  }
}

export const language = createLanguage()
export const { tr } = language
export const objectName = entry => tr(entry.name,entry.en ?? entry.name)
export const wardrobeName = entry => tr(entry.name, worldEnglish(entry.name))
export const stationName = stop => tr(stop[0],stop[7])

// The narrow selector has space for a short caption. The whole name stays
// on its title and accessible name, and is used for the destination map.
const shortStops = {
  welcome: 'Welcome Plaza', hall: "Int'l Hall", tower: 'Research Lab C', forum: 'Exchange Ctr',
  teaching: 'Teaching B', residence: 'Residence E', sports: 'Sports Hall', track: 'Track',
  hushan: 'Hushan Rd', avenue: 'Sci. Gallery', admin: 'Admin Ctr', shore: 'Lake Walk',
}
export const compactStation = stop => tr(stop[0],shortStops[stop[6]] ?? stop[7])

// Static copy is declared on leaf elements. Keep all icons, keyboard hints,
// focus targets, native links and the platform picker’s navigation handlers.
// Copy uses explicit action placeholders so the same text works with
// either keyboard scheme. Never infer an action from a translated label.
export const keyHints = copy => copy.replace(/\{([a-zA-Z]+)\}/g, (_, action) => keyLabel(action))

export function bindLanguage(root) {
  const fields = []
  const field = (element, property, en) => {
    if (!element || !en) return
    fields.push({element,property,zh:element[property] ?? element.title ?? '',en})
  }
  for (const [attr, prop] of [
    ['data-en','textContent'], ['data-en-title','title'], ['data-en-href','href'],
    ['data-en-label','ariaLabel'], ['data-en-placeholder','placeholder'],
  ]) {
    for (const el of root.querySelectorAll('[' + attr + ']')) field(el,prop,el.getAttribute(attr))
  }
  // Translate the shared controls in place. Only replace the text around the
  // icons and key caps, leaving their event targets and per-frame values live.
  const control = (selector, label, title = label) => {
    const el = root.querySelector(selector)
    field(el, 'ariaLabel', label)
    if (!el || !title) return
    const action = el.dataset.binding
    if (action) {
      el.title = el.dataset.bindingTitle + '（{' + action + '}）'
      el.removeAttribute('data-binding')
      el.removeAttribute('data-binding-title')
    }
    field(el, 'title', title)
  }
  control('#clock', 'Time and weather')
  control('#shot', 'Camera (P)')
  control('#hudPause', 'Pause (Esc)')
  control('#title [data-act="full"]', 'Full screen')
  field(root.querySelector('#title .game-logo'), 'ariaLabel', 'GTA: Qiushi City')
  field(root.querySelector('#title .home-foot div span'), 'textContent', 'Yiwu / ZJU International School of Medicine')
  field(root.querySelector('#studio .studioTitle b'), 'textContent', 'ZJU International School of Medicine')
  field(root.querySelector('#studio .studioTitle small'), 'textContent', 'ZHEJIANG UNIVERSITY · YIWU')
  control('#map', 'Campus map (M)')
  control('#openMap', null, 'Open campus map')
  control('#jump', 'Jump', 'Jump (Space)')
  for (const [id, label, key] of [['wave','Wave','G'], ['selfie','Portrait','6'], ['kick','Kick','L'], ['punch','Punch','{punch}']]) {
    control('#' + id, label, label + ' (' + key + ')')
    field(root.querySelector('#' + id + ' span'), 'textContent', label)
  }
  field(root.querySelector('.top-readout .points'), 'title', 'Campus score')
  field(root.querySelector('#scoreboard small'), 'textContent', 'Basketball')
  field(root.querySelector('#scoreboard strong').lastChild, 'textContent', ' pts')
  field(root.querySelector('#jump span'), 'textContent', 'Jump')
  field(root.querySelector('#shoot kbd').previousSibling, 'textContent', 'Shoot')
  field(root.querySelector('#putBall').firstChild, 'textContent', 'Drop')
  field(root.querySelector('#prompt .prompt-card').lastChild, 'textContent', ' or arrows to move · Move mouse to look')
  field(root.querySelector('#prompt .hud-gesture'), 'textContent', 'Left stick to move · Drag to look')
  for (const cap of root.querySelectorAll('#brake kbd, #shoot kbd')) field(cap, 'textContent', 'Space')
  const destination = link => worldEnglish(campusName(link.dataset.destination))
  const picker = root.querySelector('[data-area-picker]')
  const change = root.querySelector('[data-switch-area]')
  const first = root.querySelector('[data-areas] [data-destination]')
  const campusLabel = picker ? 'Campuses' : first && destination(first)
  field(change?.querySelector('span') ?? change,'textContent',campusLabel)
  field(change,'ariaLabel',campusLabel)
  const travelNotice = 'Your character travels with you. Each campus keeps its own activities and starting points.'
  field(change,'title',travelNotice)
  field(picker,'ariaLabel','Switch campus')
  field(picker?.querySelector('h2'),'textContent','Choose a campus')
  field(picker?.querySelector('p'),'textContent',travelNotice)
  field(picker?.querySelector('button'),'textContent','Stay here')
  field(picker?.querySelector('[data-lobby]'),'textContent','Campus lobby · Edit avatar')
  // The shared travel guide reads canonical names from the startup links.
  // Translate only the picker clone, which is the visible set on this page.
  for (const link of picker?.querySelectorAll('[data-destination]') ?? [])
    field(link.lastChild,'textContent',destination(link))
  const toggles = root.querySelectorAll('[data-language]')
  for (const button of toggles) button.onclick = () => {
    const saved = language.toggle()
    if (!saved) button.title = tr('语言偏好仅在本页有效','Language setting applies to this tab only')
  }
  function render() {
    root.documentElement.lang = tr('zh-CN','en')
    for (const {element,property,zh,en} of fields) element[property] = keyHints(tr(zh,en))
    refreshToolbarTitles(root)
    const clock = root.querySelector('#clock')
    if (clock?.textContent) clock.setAttribute('aria-label', clock.title + ' · ' + clock.textContent)
    for (const button of toggles) {
      button.lang = tr('en','zh')
      button.textContent = tr('English','中文')
      button.title = tr('Switch to English','切换为中文')
    }
  }
  language.watch(render)
  onControlChange(render)
}
