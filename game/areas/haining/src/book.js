import { openSlot } from '../../../platform/storage.ts'
import { byId, places } from './places.js'
import { lamps } from './light.js'

export const bookKey = 'haining.adventure.1'
const validScore = (n) => Number.isInteger(n) && n >= 40 && n <= 100 && n % 4 === 0

export function readBook(value, ground) {
  let data
  try { data = JSON.parse(value ?? 'null') } catch { /* malformed older preview */ }
  const best = lamps.map((_, i) => Array.isArray(data?.best) && validScore(data.best[i]) ? data.best[i] : 0)
  const visited = places.filter((s) => Array.isArray(data?.visited) && data.visited.includes(s.id)).map((s) => s.id)
  const book = { version: 1, best, anchor: byId(data?.anchor).id, visited }
  const saved = data?.pin
  if (saved && [saved.x, saved.z, saved.yaw].every(Number.isFinite) && ground.can(saved.x, saved.z)) {
    book.pin = { x: saved.x, z: saved.z, yaw: saved.yaw % (Math.PI * 2) }
  }
  return { book, future: data?.version != null && data.version !== 1 }
}

// The local lamps and bookmark are saved together. A tab with an older
// revision or a newer, unknown format never overwrites a different tab.
export function openBook(ground, slot = openSlot(bookKey)) {
  const { book, future } = readBook(slot.initial, ground)
  function visit(id, stats) {
    const place = places.find((s) => s.id === id)
    if (!place) return false
    // PlayStats counts once per play. The book remembers every prior play.
    stats?.place(place.index)
    if (book.visited.includes(id)) return false
    book.visited.push(id)
    return true
  }
  function score(index, points) {
    if (!validScore(points) || !lamps[index] || points <= book.best[index]) return false
    book.best[index] = points
    return true
  }
  return { book, visit, score, save: () => future ? 'changed' : slot.save(book) }
}
