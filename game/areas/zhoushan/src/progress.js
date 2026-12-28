import { openSlot, readLocal, writeLocal } from '../../../platform/storage.ts'

const explorer = 'zhoushan.explorer.3'
const paddle = 'zhoushan.paddle.six.1'

export function openExplorer(get = readLocal, set = writeLocal) {
  const slot = openSlot(explorer, get, set)
  let profile = {}
  try {
    profile = JSON.parse(slot.initial) || {}
  } catch { /* A damaged profile can be replaced on the next explicit save. */ }
  return { profile, save: slot.save }
}

export function recordTime(seconds, best, get = readLocal, set = writeLocal) {
  const saved = Number(get(paddle))
  if (Number.isFinite(saved) && saved > 0 && (!best || saved < best)) best = saved
  if (best && best <= seconds) return { best, result: 'finished' }
  return { best: seconds, result: set(paddle, String(seconds)) ? 'record' : 'temporary' }
}
