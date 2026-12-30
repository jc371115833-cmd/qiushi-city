import assert from 'node:assert/strict'
import { Scene } from 'three'
import { makeKit } from '../engine/scene/kit.js'
import { buildDistrict } from '../engine/scene/district.js'
import { branchGrounds } from '../engine/scene/gardens.js'
import { createSports } from '../engine/scene/sports.js'
import { createTraffic } from '../gameplay/roaming/traffic.js'
import { createBikes } from '../gameplay/roaming/bikes.js'
import { createInteriors } from '../engine/scene/interiors.js'
import * as rooms from '../engine/scene/rooms.js'
import { createLandNetwork } from '../gameplay/navigation/campus.ts'
import { dist, heading, lerp } from '../engine/navigation/geometry.ts'
import { Guidance } from '../gameplay/navigation/guidance.ts'

// Only texture loading and canvas drawing are stubbed. Build the same
// collision sets, rooms, terrain and parked vehicles used by the game.
export function withScene(build) {
  const brush = new Proxy({}, {
    get: (_, name) => name === 'createImageData'
      ? (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : () => brush,
  })
  const { document, Image } = globalThis
  globalThis.document = {
    createElement: () => ({ getContext: () => brush }),
    createElementNS: () => ({ addEventListener() {}, removeEventListener() {} }),
  }
  globalThis.Image = class {
    set src(_) { this.onload() }
  }
  try {
    const scene = new Scene()
    return build(scene, makeKit(scene, null))
  } finally {
    if (document === undefined) delete globalThis.document
    else globalThis.document = document
    if (Image === undefined) delete globalThis.Image
    else globalThis.Image = Image
  }
}

export function landScene(campus, branchTraffic, furnishedRoom) {
  return withScene((scene, kit) => {
    const { data } = campus
    const entries = buildDistrict(kit, scene, campus)
    createSports(scene, data.sports, kit.colliders, 0.06)
    const routes = branchTraffic(campus)
    const { surfaceHeight } = branchGrounds(scene, kit, campus, entries, routes)
    const cars = createTraffic(scene, kit, data, surfaceHeight, routes)
    const cycles = createBikes(scene, kit, data, surfaceHeight, routes.bikes)
    kit.finish()
    createInteriors(scene, kit, entries, { ...rooms, furnishedRoom })
    const network = createLandNetwork({ ...campus, colliders: kit.colliders, surfaceHeight })
    return { network, entries, stops: campus.stops, routes, cars, cycles, colliders: kit.colliders, surfaceHeight }
  })
}

// Move a player through the route, including every slope and level change.
// Endpoints alone cannot catch an arrow that points back up the ramp or a
// goal that never registers because it has lost the tower's elevation.
function follow(network, a, b, label) {
  const actor = { pos: a, yaw: 0 }
  let reached = false, time = 0
  const guide = new Guidance(() => network, () => { reached = true })
  guide.set({ ...b, label })
  guide.tick(actor, time)
  const route = guide.route
  assert.ok(route?.complete, label)
  const path = route.path.slice()
  for (let i = 1; i < path.length && !reached; i++) {
    const from = path[i - 1], to = path[i]
    const n = Math.max(1, Math.ceil(dist(from, to) / 2))
    actor.yaw = heading(from, to)
    for (let j = 1; j <= n && !reached; j++) {
      actor.pos = {
        x: lerp(from.x, to.x, j / n),
        z: lerp(from.z, to.z, j / n),
        y: lerp(from.y, to.y, j / n),
      }
      time += 300
      guide.tick(actor, time)
      if (!reached) {
        assert.equal(guide.route, route, label + ' 不应偏航')
        assert.ok(Number.isFinite(guide.info.remaining), label)
      }
    }
  }
  assert.ok(reached, label)
  assert.equal(guide.info, null, label)
}

export function auditScene({ network, stops, entries }, missions = []) {
  const issues = []
  let walking = 0, driving = 0, transfers = 0
  const route = (a, b, label, riding = false) => {
    const trip = network.itinerary(a, b, riding ? { w: 1.94, d: 4.72 } : undefined)
    if (!trip.complete) {
      issues.push(label + ' ' + trip.reason)
      return
    }
    for (const leg of [trip.ride, trip.walk]) {
      for (let i = 1; i < leg.length; i++) {
        const r = riding && leg === trip.ride ? 1.07 : 0.38
        if (!network.clear(leg[i - 1], leg[i], r)) {
          issues.push(label + ' blocked: ' + JSON.stringify(leg.slice(i - 1, i + 1)))
          break
        }
      }
    }
    assert.ok(trip.path.every(p => Number.isFinite(p.y)), label)
    assert.ok(dist(trip.path[0], a) < 0.1, label)
    assert.ok(dist(trip.path.at(-1), b) < 0.1, label)
    assert.equal(network.lower(a), network.lower(trip.path[0]), label)
    assert.equal(network.lower(b), network.lower(trip.path.at(-1)), label)
    if (network.lower(a) !== network.lower(b)) {
      assert.ok(trip.path.some(p => network.onRamp(p)), label)
    }
    if (trip.walk.length) {
      assert.equal(riding, true, label)
      assert.ok(dist(trip.ride.at(-1), trip.walk[0]) < 0.1, label)
      transfers++
    }
    if (riding) driving++
    else walking++
  }
  const sites = stops.map(([name, x, z, , y]) => ({ name, x, z, y }))
  const origin = sites[0]
  for (const from of sites) for (const to of sites) {
    if (from === to) continue
    const name = from.name + ' → ' + to.name
    route(from, to, name)
    route(from, to, '驾车 · ' + name, true)
    if (from === origin || to === origin) follow(network, from, to, name)
  }
  for (const e of entries) {
    const [x, z] = rooms.pointAt(e, 0, e.kind === 'tower' ? 2.38 : 4.62)
    route(origin, { x, z }, e.name + '门口')
    route({ x, z }, origin, e.name + '门口 → 起点')
    route(origin, { x, z }, '驾车 · ' + e.name + '门口', true)
  }
  for (const task of missions) {
    let prev = origin
    for (const point of task.route) {
      if (dist(prev, point) > 0.5) route(prev, point, task.title + ' · ' + point.label, task.icon === 'bike')
      prev = point
    }
  }
  assert.ok(driving > transfers)
  console.log({ walking, driving, transfers, followed: (sites.length - 1) * 2, stops: sites.length, entries: entries.length })
  assert.deepEqual(issues, [])
}
