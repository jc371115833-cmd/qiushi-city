import * as roomModel from '../../engine/scene/rooms.js'
import { buildDistrict } from '../../engine/scene/district.js'
import { branchGrounds } from '../../engine/scene/gardens.js'
import { createTraffic } from '../../gameplay/roaming/traffic.js'
import { createBikes } from '../../gameplay/roaming/bikes.js'
import { createPedestrians } from '../../gameplay/roaming/pedestrians.js'
import { playRoaming } from '../roaming/play.js'
import { createAdventures } from './adventures.js'
import './selection.css'

/** Xixi and Huajiachi supply their own routes, interior furnishings and games.
 * The notebook changes the content, never the lifecycle of a campus session. */
export function playCampus({ campus, nearbyStop, branchTraffic, campusWalks, furnishedRoom, activity, mapData }) {
  const { id, name, data, frame, permitted, stops } = campus
  const { programs, roomName } = roomModel
  return playRoaming({
    id, name, data, stops, nearbyStop, mapData, permitted, recoverAnchor: campus.recoverAnchor,
    map: { name, stops, frame, programs, roomName, location: campus.location },
    roomModel: { ...roomModel, furnishedRoom },
    findStart: key => stops.findIndex(stop => stop[6] === key),
    async build({ scene, kit, loader, sports }) {
      await loader.phase('正在搭建' + name + '…')
      const entries = buildDistrict(kit, scene, campus)
      sports(0.06)
      await loader.phase('正在铺设道路与湖岸…')
      const routes = branchTraffic(campus)
      const { waterUpdate, surfaceHeight } = branchGrounds(scene, kit, campus, entries, routes)
      await loader.phase('正在准备校园交通…')
      const traffic = createTraffic(scene, kit, data, surfaceHeight, routes)
      const cycles = createBikes(scene, kit, data, surfaceHeight, routes.bikes)
      return {
        entries, waterUpdate, surfaceHeight, traffic, cycles, boosts: routes.boosts,
        pedestrians: walker => createPedestrians(
          scene, walker, kit.colliders, surfaceHeight, campusWalks(campus, kit.colliders),
        ),
        missions: context => createAdventures({ ...context, campus, activity }),
      }
    },
  })
}
