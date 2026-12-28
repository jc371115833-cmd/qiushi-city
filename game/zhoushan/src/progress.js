const explorer = 'zhoushan.explorer.3'
const paddle = 'zhoushan.paddle.six.1'

function read(key) {
  try {
    return localStorage.getItem(key)
  } catch {
    return undefined
  }
}
function write(key, value) {
  try {
    localStorage.setItem(key, value)
    return true
  } catch {
    return false
  }
}

// Compare the raw value, including a missing key. An older tab must not
// overwrite an appearance or a custom anchor saved in a newer tab.
export function openExplorer(get = read, set = write) {
  let previous = get(explorer)
  let profile = {}
  try {
    profile = JSON.parse(previous) || {}
  } catch { /* A damaged profile can be replaced on the next explicit save. */ }
  function save(data) {
    const current = get(explorer)
    if (previous === undefined || current === undefined) return 'blocked'
    if (current !== previous) return 'changed'
    const next = JSON.stringify(data)
    if (next !== previous && !set(explorer, next)) return 'blocked'
    previous = next
    return 'ok'
  }
  return { profile, save }
}

export function recordTime(seconds, best, get = read, set = write) {
  const saved = Number(get(paddle))
  if (Number.isFinite(saved) && saved > 0 && (!best || saved < best)) best = saved
  if (best && best <= seconds) return { best, result: 'finished' }
  return { best: seconds, result: set(paddle, String(seconds)) ? 'record' : 'temporary' }
}
