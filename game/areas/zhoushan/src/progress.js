import { readLocal, writeLocal } from '../../../platform/storage.ts'

const paddle = 'zhoushan.paddle.six.1'

export function recordTime(seconds, best, get = readLocal, set = writeLocal) {
  const saved = Number(get(paddle))
  if (Number.isFinite(saved) && saved > 0 && (!best || saved < best)) best = saved
  if (best && best <= seconds) return { best, result: 'finished' }
  return { best: seconds, result: set(paddle, String(seconds)) ? 'record' : 'temporary' }
}
