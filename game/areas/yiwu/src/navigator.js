// Keep passport progress independent of the active language and route planner.
// The gold ring, stop detector and shared HUD must agree on its exact radius.
export const radius = 4.5

export function passportDestination(site, english) {
  if (!site) return null
  const { x, z, index, label, labelEn } = site
  return { x, z, radius, id: 'passport-' + index, label: english ? labelEn : label }
}

const turns = {
  left: 'Turn left', right: 'Turn right', uturn: 'Make a U-turn',
  straight: 'Continue straight', arrive: 'Almost there', walk: 'Continue on foot',
}

export function englishInstruction(info) {
  const turn = turns[info.kind]
  if (!turn) return { ...info, text: 'Follow the bearing' }
  const distance = info.gap >= 5 && !['straight', 'arrive'].includes(info.kind)
    ? ' in ' + Math.round(info.gap) + ' m' : ''
  return { ...info, text: turn + distance }
}
