import { playRoaming } from '../../../ui/roaming/play.js'
import * as roomModel from './rooms.js'
import { createPaddler } from './paddling.js'
import { TRACK_Y } from './stadium.js'
import { islandLand } from './navigation.js'
import { createMissions } from './missions.js'
import { createTraffic } from './traffic.js'
import { createBikes } from './bikes.js'
import { createKayaking } from './kayakHud.js'
import { createPedestrians } from './pedestrians.js'
import osm from './osm.json' with { type: 'json' }
import { buildSpiritStone } from './spiritStone.js'
import { architecture } from './architecture.js'
import { loadLighthouse, createLighthouse } from './lighthouse.js'
import { addCampusDetails } from './campusDetails.js'
import { grounds, ground, northCampusRoutes } from './grounds.js'
import { nearbyStop, stops } from './locations.js'
import { below, grade } from './garage.js'
import { views, islandStart, afterStart } from './arrivals.js'
import { createLookout } from './lookout.js'
import { islandMap } from './ui.js'

const data = northCampusRoutes(osm)

async function build({ scene, kit, loader, model, sports, onWaterEvent, notify }) {
  await loader.phase('正在搭建南门和图书馆…')
  const towerModel = await model
  const entries = architecture(kit, data, ground, towerModel)
  const lighthouse = createLighthouse(scene, towerModel, ground)
  const lookout = createLookout(entries.find(e => e.kind === 'tower'), lighthouse)
  sports(TRACK_Y)
  await loader.phase('正在铺设道路与湖岸…')
  const { waterUpdate, surfaceHeight } = grounds(scene, kit, data)
  addCampusDetails(scene, kit, data, ground)
  buildSpiritStone(kit)
  await loader.phase('正在准备校园交通…')
  const traffic = createTraffic(scene, kit, data, surfaceHeight)
  const cycles = createBikes(scene, kit, data, surfaceHeight)
  const kayaking = createKayaking(scene, status => onWaterEvent('kayak', status))
  let showedGateTip = false
  return {
    entries, waterUpdate, surfaceHeight, traffic, cycles, kayaking, lookout,
    below, grade, onNight: value => lighthouse.setNight(value),
    pedestrians: walker => createPedestrians(scene, walker, kit.colliders, surfaceHeight, entries),
    gateHint: car => car.type === 'm4' && car.position.distanceToSquared({ x: -9.2, y: 0, z: 316.2 }) < 4,
    onMove(pos, dz) {
      if (!showedGateTip && pos.z > 292 && pos.z < 293 && Math.abs(pos.x + 3) < 13 && dz < 0) {
        notify('请从校名石墙两侧的通道入校')
        showedGateTip = true
      }
    },
    limitCamera(camera) {
      if (camera.position.z < 244) camera.position.y = Math.min(-1.73, camera.position.y)
    },
    adjustHeight(pos) {
      if (Math.abs(pos.x + 4) < 6.5 && Math.abs(pos.z - 126) < 4.5)
        pos.y = Math.abs(pos.x + 4) < 5 && Math.abs(pos.z - 126) < 3.5 ? 0.36 : 0.264
      if (Math.abs(pos.x - 226) < 13 && pos.z > 123.04 && pos.z < 126.3)
        pos.y = 0.11 + 0.06 * Math.round((126 - pos.z) / 0.54)
    },
    missions: context => createMissions({ ...context, kayaking, setBeacon: lighthouse.setBeacon }),
  }
}

// Only local geometry, wayfinding, activities and exceptional spawn views
// belong here. Input, simulation, persistence and rendering follow the shared path.
playRoaming({
  id: 'zhoushan', name: islandMap.name, map: islandMap, data, stops, nearbyStop,
  mapData: import.meta.env.DEV ? '/areas/zhoushan/src/osm.json' : '../zhoushan-osm-odbl.json',
  permitted: (x, z) => islandLand(data, x, z),
  anchors: { gate: 0, dock: 3, tower: 2 },
  extra: [{ key: 'pool', label: '圆池馆', kind: 'round' }],
  roomModel, views, build, prepare: loadLighthouse, createPaddler, far: 2700,
  findStart: islandStart, afterStart,
})
