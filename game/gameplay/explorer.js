import { openSlot, readLocal, writeLocal } from '../platform/storage.ts'

// Older builds understand only three outfits. Changing a spawn anchor must
// never silently replace a local preset with a visiting player's look.
export function localOutfit(legacy, look, face, changed = false) {
  if (changed && Number.isInteger(look) && look >= 0 && look < 3) return { look, face }
  const hasLook = Number.isInteger(legacy.look) && legacy.look >= 0 && legacy.look < 3
  const hasFace = Number.isInteger(legacy.face) && legacy.face >= 0 && legacy.face < 4
  return { look: hasLook ? legacy.look : look < 3 ? look : 0, face: hasFace ? legacy.face : face }
}

export function openExplorer(area, get = readLocal, set = writeLocal) {
  const slot = openSlot(area + '.explorer.3', get, set)
  let profile = {}
  try {
    profile = JSON.parse(slot.initial) || {}
  } catch {
    /* A damaged profile can be replaced on the next explicit save. */
  }
  return { profile, save: slot.save, status: slot.status }
}
