import { limits } from './ground.js'
import { distance } from './places.js'
import { metres } from './model.js'

const { left, north, right, south } = limits
const width = right - left + 1
const count = width * (south - north + 1)
const directions = [1, -1, width, -width, width + 1, -width - 1, width - 1, 1 - width]
const index = (x, z) => (z - north) * width + x - left
const point = (id) => ({ x: left + id % width, z: north + Math.floor(id / width) })
export function length(points) {
  let value = 0
  for (let i = 1; i < points.length; i++) value += distance(points[i - 1], points[i])
  return Math.round(value * metres)
}

function push(queue, item) {
  let i = queue.length
  while (i && item.priority < queue[(i - 1) >> 1].priority) {
    queue[i] = queue[(i - 1) >> 1]
    i = (i - 1) >> 1
  }
  queue[i] = item
}
function pop(queue) {
  const first = queue[0], next = queue.pop()
  if (queue.length) {
    let i = 0
    while (i * 2 + 1 < queue.length) {
      let k = i * 2 + 1
      if (queue[k + 1]?.priority < queue[k].priority) k++
      if (queue[k].priority >= next.priority) break
      queue[i] = queue[k]
      i = k
    }
    queue[i] = next
  }
  return first
}

// Samples are only a search index. Every edge, including a diagonal or the
// final link to a saved point between samples, must also clear the real scene.
function createSearch(ground) {
  const tested = new Uint8Array(count), open = new Uint8Array(count)
  const cost = new Float64Array(count), previous = new Int32Array(count)
  function anchor(p) {
    let best, gap = Infinity
    const x = Math.round(p.x), z = Math.round(p.z)
    for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) {
      const candidate = { x: x + dx, z: z + dz }
      const d = distance(candidate, p)
      if (d < gap && ground.clear(p, candidate)) {
        best = candidate
        gap = d
        if (!d) return best
      }
    }
    return best
  }
  function simplify(reverse) {
    const line = []
    for (let i = reverse.length - 1; i > 0;) {
      line.push(reverse[i])
      let j = Math.max(0, i - 24)
      while (j < i - 1 && !ground.clear(reverse[i], reverse[j])) j++
      i = j
    }
    return line.concat(reverse[0])
  }
  return function route(from, to) {
    const start = { x: from.x, z: from.z }, finish = { x: to.x, z: to.z }
    if (ground.clear(start, finish)) return [start, finish]
    const a = anchor(start), b = anchor(finish)
    if (!a || !b) return []
    const origin = index(a.x, a.z), goal = index(b.x, b.z)
    const queue = [{ id: origin, spent: 0, priority: 0 }]
    cost.fill(Infinity)
    cost[origin] = 0
    while (queue.length) {
      const { id, spent } = pop(queue)
      if (spent > cost[id]) continue
      if (id === goal) {
        const path = [finish]
        for (let i = goal; i !== origin; i = previous[i]) path.push(point(i))
        return simplify(path.concat(a, start))
      }
      const cur = point(id)
      for (let i = 0; i < directions.length; i++) {
        const next = id + directions[i], bit = 1 << i
        if (next < 0 || next >= count || spent + 1 >= cost[next]) continue
        const dest = point(next)
        if (Math.abs(dest.x - cur.x) > 1) continue
        if (!(tested[id] & bit)) {
          const reverse = 1 << (i ^ 1)
          tested[id] |= bit
          tested[next] |= reverse
          if (ground.clear(cur, dest)) {
            open[id] |= bit
            open[next] |= reverse
          }
        }
        if (!(open[id] & bit)) continue
        const total = spent + (i < 4 ? 1 : Math.SQRT2) * (ground.height(dest.x, dest.z) < 0 ? 1.6 : 1)
        if (total >= cost[next]) continue
        cost[next] = total
        previous[next] = id
        push(queue, { id: next, spent: total, priority: total + distance(dest, b) })
      }
    }
    return []
  }
}

// The shared driver probes the four corners of a 0.74 × 1.86 m bicycle
// and blocks steps higher than 0.35 m. Its rule also governs the route.
function roadSurface(ground, x, z) {
  return !(Math.abs(x - 307) < 2.5 && z >= 258 && z <= 386)
    && ground.dry(x, z) && Math.abs(ground.height(x, z) * metres) <= 0.35
}
export function bikeSurface(ground, x, z) {
  return roadSurface(ground, x, z) && ground.can(x, z, 0.23)
}

// Leave room to turn between successive segments. Cache the clearance
// on the quarter-unit grid only after the first bicycle route is requested.
function bicycleSearch(ground) {
  const stride = (right - left) * 4 + 1
  const mask = new Uint8Array(stride * ((south - north) * 4 + 1))
  const clearance = 0.23 + Math.hypot(0.37, 0.93) / metres + 0.22
  function room(x, z) {
    if (x < left || x > right || z < north || z > south) return false
    const a = Math.round(x * 4), b = Math.round(z * 4)
    const key = a - left * 4 + (b - north * 4) * stride
    if (mask[key]) return mask[key] === 1
    mask[key] = 2
    if (!ground.can(a / 4, b / 4, clearance)) return false
    for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) {
      if (i * i + j * j <= 13 && !roadSurface(ground, (a + i) / 4, (b + j) / 4)) return false
    }
    mask[key] = 1
    return true
  }
  const clear = (a, b) => ground.clear(a, b, 0, room)
  return { room, clear, find: createSearch({ height: ground.height, clear }) }
}

const northRamps = [{ x: 303, z: 258 }, { x: 311, z: 258 }]
const landings = {
  bridge: [...northRamps, { x: 295, z: 387 }, { x: 317, z: 385 }],
  north: northRamps,
  zjui: [{ x: 292, z: 494 }],
  zje: [{ x: 322, z: 494 }],
  stadium: [{ x: 412, z: 233 }, { x: 396, z: 196 }, { x: 430, z: 196 }, { x: 412, z: 157 }],
}

// A dismount waypoint is part of the route, never a fast-travel target.
// Only the delegate for the active transport mode may simplify a leg.
export function createRoutes(ground) {
  const walk = createSearch(ground)
  let bike
  function route(from, to, riding = false) {
    if (!riding) return walk(from, to)
    bike ??= bicycleSearch(ground)
    if (bike.room(from.x, from.z)) {
      const choices = landings[to.id]?.slice() ?? []
      if (!choices.length && bike.room(to.x, to.z)) {
        const ride = bike.find(from, to)
        if (ride.length) return ride
      }
      choices.sort((a, b) => distance(a, from) - distance(b, from))
      for (const stop of choices) {
        const ride = bike.find(from, stop)
        if (!ride.length) continue
        const rest = walk(stop, to)
        if (!rest.length) continue
        ride.at(-1).dismount = true
        return ride.concat(rest.slice(1))
      }
    }
    // A rider may open the map while parked in a narrow space or near
    // another bicycle. Mark this leg as a walk rather than drawing a ride.
    const rest = walk(from, to)
    if (rest.length) rest[0].dismount = true
    return rest
  }
  // Guidance may shorten a bend only if the same vehicle can take it.
  route.clear = (a, b, riding) => riding ? (bike ??= bicycleSearch(ground)).clear(a, b) : ground.clear(a, b)
  return route
}

export function routeLabel(path, riding) {
  if (!path.length) return '暂时没有通行路线'
  const i = path.findIndex((p) => p.dismount)
  if (i < 0) return (riding ? '骑行约 ' : '步行约 ') + length(path) + ' 米'
  const ride = length(path.slice(0, i + 1)), walk = length(path.slice(i))
  return (ride <= 4 ? '请下车' : '骑行 ' + ride + ' 米') + ' · 步行 ' + walk + ' 米'
}
