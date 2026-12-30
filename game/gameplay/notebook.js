// Shared from sadlywo's Xixi and Huajiachi journals. See the campus NOTICE files.
// Local journals have independent storage keys, games and score arrays.
export function openNotebook(stops, story, read, write) {
  const route = story.route.map((index) => {
    const [label, x, z] = stops[index]
    return { label, x, z, index }
  })
  const state = { next: -1, best: route.map(() => 0), practice: 0 }
  const score = (n) => (Number.isInteger(n) && n >= 1 && n <= 100 ? n : 0)
  try {
    const raw = JSON.parse(read())
    state.best = state.best.map((_, i) => score(raw?.best?.[i]))
    if (Number.isInteger(raw?.next) && route[raw.next] && state.best.slice(0, raw.next).every(Boolean)) {
      state.next = raw.next
    }
    state.practice = score(raw?.practice)
  } catch {}
  function save() {
    try {
      write(JSON.stringify(state))
      return true
    } catch {
      return false
    }
  }
  return {
    state,
    route,
    story,
    get goal() {
      return route[state.next] ?? null
    },
    guide(enabled) {
      state.next = enabled ? 0 : -1
      return save()
    },
    win(points, practice) {
      if (!score(points)) return false
      if (practice) state.practice = Math.max(state.practice, points)
      else {
        if (state.next < 0) return false
        state.best[state.next] = Math.max(state.best[state.next], points)
        if (++state.next === route.length) state.next = -1
      }
      return save()
    },
  }
}
