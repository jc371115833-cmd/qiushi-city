import { Mesh } from 'three'
import { withScene } from '../../../tests/navigationScene.js'
import { createLandNetwork } from '../../../gameplay/navigation/campus.ts'
import { createTraffic } from '../../../gameplay/roaming/traffic.js'
import { createBikes } from '../../../gameplay/roaming/bikes.js'
import { createSports } from '../../../engine/scene/sports.js'
import { createInteriors } from '../../../engine/scene/interiors.js'
import { campus } from '../src/locations.js'
import { buildDistrict } from '../src/district.js'
import { branchGrounds } from '../src/gardens.js'
import { branchTraffic, labelFleet } from '../src/routes.js'
import * as rooms from '../src/rooms.js'

// The globe reads country outlines through Path2D. Only texture rendering is
// stubbed. Road tests use the same collision set, including courts and rooms.
export function campusScene() {
  const previous = globalThis.Path2D
  globalThis.Path2D = class {}
  try {
    return withScene((scene, kit) => {
      const { data, stops } = campus
      // Observe the actual sign text and exhibits before their draw calls
      // are batched. Use the same colliders for route and landmark tests.
      const signs = [], gallery = []
      let lawn
      const captureSigns = poster => (x, y, z, w, h, rot, draw) => {
        const text = []
        poster(x, y, z, w, h, rot, (context, width, height) => {
          const brush = new Proxy(context, {
            get: (g, key) => key === 'fillText' ? value => text.push(value) : g[key],
          })
          draw(brush, width, height)
        })
        if (text[0]?.startsWith('#')) signs.push(text)
      }
      const { entries, commons } = buildDistrict({ ...kit, poster: captureSigns(kit.poster) }, scene, campus)
      createSports(scene, data.sports, kit.colliders, 0.06)
      const routes = branchTraffic(campus)
      const { surfaceHeight: height, waterUpdate } = branchGrounds(scene, {
        ...kit,
        grouped(geometry, material, cast) {
          if (geometry.type === 'PlaneGeometry' && geometry.parameters.width === 4200)
            lawn = new Mesh(geometry, material)
          kit.grouped(geometry, material, cast)
        },
      }, campus, entries, routes)
      const cars = createTraffic(scene, kit, data, height, routes)
      const cycles = createBikes(scene, kit, data, height, routes.bikes)
      labelFleet(routes, cars, cycles)
      kit.finish()
      createInteriors(scene, kit, entries, {
        ...rooms,
        fitRoom(room, entry, materials) {
          return rooms.fitRoom({
            ...room, poster: captureSigns(room.poster),
            grouped(plane, material, cast) {
              gallery.push({ id: entry.id, plane, material })
              room.grouped(plane, material, cast)
            },
          }, entry, materials)
        },
      })
      const { colliders } = kit
      const network = createLandNetwork({ ...campus, colliders, surfaceHeight: height })
      return { campus, stops, network, entries, colliders, routes, cars, cycles, height,
        festival: commons.festival, scene, lawn, gallery, signs, waterUpdate }
    })
  } finally {
    if (previous === undefined) delete globalThis.Path2D
    else globalThis.Path2D = previous
  }
}
