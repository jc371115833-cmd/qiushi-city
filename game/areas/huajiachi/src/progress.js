import { openSlot, readLocal, writeLocal } from '../../../platform/storage.ts'

const explorer = 'huajiachi.explorer.3'

export function openExplorer(get = readLocal, set = writeLocal) {
  const slot = openSlot(explorer, get, set)
  let profile = {}
  try {
    profile = JSON.parse(slot.initial) || {}
  } catch {
    /* A damaged profile can be replaced on the next explicit save. */
  }
  return { profile, save: slot.save }
}
