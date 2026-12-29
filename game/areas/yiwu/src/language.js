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
    fields.push({element,property,zh:element[property],en})
  }
  for (const [attr, prop] of [
    ['data-en','textContent'], ['data-en-title','title'], ['data-en-href','href'],
    ['data-en-label','ariaLabel'], ['data-en-placeholder','placeholder'],
  ]) {
    for (const el of root.querySelectorAll('[' + attr + ']')) field(el,prop,el.getAttribute(attr))
  }
  const destinations = {
    yuquan:'Yuquan', zhoushan:'Zhoushan', xixi:'Xixi', huajiachi:'Huajiachi', zhijiang:'Zhijiang',
  }
  const picker = root.querySelector('[data-area-picker]')
  const change = root.querySelector('[data-switch-area]')
  const links = root.querySelectorAll('[data-areas] [data-destination]')
  field(change,'textContent',picker ? 'Campuses' : destinations[links[0]?.dataset.destination])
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
    for (const button of toggles) {
      button.lang = tr('en','zh')
      button.textContent = tr('English','中文')
      button.title = tr('Switch to English','切换为中文')
    }
  }
  language.watch(render)
  onControlChange(render)
}
