import { worldEnglish } from '../../../ui/worldEnglish.ts'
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

// Cycling from night to day keeps the weather from the shared settings.
const weather = {
  sun: ['晴昼','Day'], rain: ['阵雨','Rain'], mist: ['薄雾','Mist'],
  spring: ['春日','Spring'], fall: ['金秋','Autumn'],
}
export const daytimeName = climate => tr(...(weather[climate] ?? weather.sun))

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
  control('#shot', 'Save photo (P)')
  control('#hudPause', 'Pause (Esc)')
  control('#personal', 'Character and starting point', 'Character and starting point ({character})')
  control('#full', 'Full screen')
  control('#help', 'Controls', 'Controls ({how})')
  control('#buildings', 'Buildings', 'Buildings ({buildings})')
  control('#map', 'Campus map (M)')
  control('#openMap', null, 'Open campus map')
  control('#jump', 'Jump', 'Jump (Space)')
  for (const [index, label] of ['Follow', 'First person', 'Aerial'].entries())
    control('[data-mode="' + index + '"]', label, label + ' (' + (index + 1) + ')')
  for (const [id, label, key] of [['wave','Wave','G'], ['selfie','Portrait','6'], ['kick','Kick','L'], ['punch','Punch','{punch}']]) {
    control('#' + id, label, label + ' (' + key + ')')
    field(root.querySelector('#' + id + ' span'), 'textContent', label)
  }
  field(root.querySelector('#modes'), 'ariaLabel', 'Camera views')
  field(root.querySelector('#touch-bar'), 'ariaLabel', 'Shortcuts')
  field(root.querySelector('.top-readout .points'), 'title', 'Campus score')
  field(root.querySelector('#scoreboard small'), 'textContent', 'Basketball')
  field(root.querySelector('#scoreboard strong').lastChild, 'textContent', ' pts')
  field(root.querySelector('#jump span'), 'textContent', 'Jump')
  field(root.querySelector('#run span'), 'textContent', 'Run')
  field(root.querySelector('#shoot kbd').previousSibling, 'textContent', 'Shoot')
  field(root.querySelector('#putBall').firstChild, 'textContent', 'Drop')
  field(root.querySelector('#prompt .prompt-card').lastChild, 'textContent', ' Move · Mouse to look')
  field(root.querySelector('#prompt .gesture'), 'textContent', 'Left stick to move · Drag to look')
  for (const cap of root.querySelectorAll('#brake kbd, #shoot kbd')) field(cap, 'textContent', 'Space')
  const destinations = {
    yuquan:'Yuquan', zhoushan:'Zhoushan', xixi:'Xixi', huajiachi:'Huajiachi', haining:'Haining', zhijiang:'Zhijiang',
  }
  const picker = root.querySelector('[data-area-picker]')
  const change = root.querySelector('[data-switch-area]')
  const links = root.querySelectorAll('[data-areas] [data-destination]')
  const switchLabel = picker ? 'Campuses' : destinations[links[0]?.dataset.destination]
  field(change,'textContent',switchLabel)
  field(change,'ariaLabel',switchLabel)
  field(picker?.querySelector('[data-lobby]'),'textContent','Campus lobby · Edit avatar')
  const travelNotice = 'Your character travels with you. Each campus keeps its own activities and starting points.'
  field(change,'title',travelNotice)
  field(picker,'ariaLabel','Switch campus')
  field(picker?.querySelector('h2'),'textContent','Choose a campus')
  field(picker?.querySelector('p'),'textContent',travelNotice)
  field(picker?.querySelector('button'),'textContent','Stay here')
  // The shared travel guide reads canonical names from the startup links.
  // Translate only the picker clone, which is the visible set on this page.
  for (const link of picker?.querySelectorAll('[data-destination]') ?? [])
    field(link,'textContent',destinations[link.dataset.destination])
  const toggles = root.querySelectorAll('[data-language]')
  for (const button of toggles) button.onclick = () => {
    const saved = language.toggle()
    if (!saved) button.title = tr('语言偏好仅在本页有效','Language setting applies to this tab only')
  }
  function render() {
    root.documentElement.lang = tr('zh-CN','en')
    for (const {element,property,zh,en} of fields) element[property] = keyHints(tr(zh,en))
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
