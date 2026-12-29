import { MathUtils } from 'three'
import { playRoaming } from '../../../ui/roaming/play.js'
import { $ } from '../../../ui/roaming/widgets.js'
import { createTraffic } from '../../../gameplay/roaming/traffic.js'
import { createBikes } from '../../../gameplay/roaming/bikes.js'
import { bindSwitcher } from '../../../platform/switcher.ts'
import { enableStats } from '../../../platform/analytics.ts'
import { openSlot } from '../../../platform/storage.ts'
import { campus, stops, nearbyStop, anchors } from './locations.js'
import { language, bindLanguage, stationName, objectName, tr } from './language.js'
import { campusMap } from './ui.js'
import * as roomModel from './rooms.js'
import { createPassport } from './gameRules.js'
import { createAdventures } from './adventures.js'
import { atExhibit } from './cities.js'
import { plazaLamp } from './commons.js'
import { launchNear } from './kiteRules.js'
import { createKites } from './kiteFlight.js'
import { createWalks } from './walks.js'
import { buildDistrict } from './district.js'
import { branchGrounds } from './gardens.js'
import { branchTraffic, campusWalks, labelFleet } from './routes.js'
import { createPedestrians } from './pedestrians.js'
import { encounters } from './encounters.js'
import { createSpawn } from './spawn.js'
import './selection.css'

const { id, name, data, permitted } = campus
const passport = createPassport(campus, openSlot(id + '.adventure.1'))

// A narrow phone needs a wider lens for the bilingual signs and welcome tableau.
const views = {
  narrowFov: 76,
  indoorFov: aspect => MathUtils.lerp(96, 67, MathUtils.smoothstep(aspect, .46, .97)),
  stop(point, i, aspect) {
    point.name = i ? stationName(stops[i]) : ''
    if (aspect >= .85) return
    if (i === 0) point.yaw -= .088
    point.distance = i === 1 ? 8.3 : 6.8
    point.fov = i === 0 ? 91 : i === 1 ? 93 : views.narrowFov
  },
}

playRoaming({
  id, name, data, permitted, stops, nearbyStop, anchors, views, language, objectName, roomModel,
  sceneName: '义乌双江湖畔', sceneNameEn: 'the shore of Shuangjiang Lake',
  photo: {
    campus: '义乌', campusEn: 'Yiwu',
    landmarkName: label => stationName(stops.find(stop => stop[0] === label)),
  },
  spawnPicker: createSpawn,
  findStart: key => stops.findIndex(stop => stop[6] === key),
  mountHome() {
    bindSwitcher($('[data-switch-area]'))
    const stats = enableStats($('#preferences label'), language)
    language.connect(passport)
    bindLanguage(document)
    return stats
  },
  async build({ scene, kit, loader, sports, camera, hud, canvas, clearInput, notify }) {
    await loader.phase(tr('正在搭建' + name + '…', 'Building the Yiwu campus…'))
    const { entries, commons } = buildDistrict(kit, scene, campus)
    sports(.06)
    await loader.phase(tr('正在铺设道路与湖岸…', 'Adding paths and the lakeshore…'))
    const routes = branchTraffic(campus)
    const { waterUpdate, surfaceHeight } = branchGrounds(scene, kit, campus, entries, routes)
    await loader.phase(tr('正在准备校园交通…', 'Preparing campus traffic…'))
    const traffic = createTraffic(scene, kit, data, surfaceHeight, routes)
    const cycles = createBikes(scene, kit, data, surfaceHeight, routes.bikes)
    labelFleet(routes, traffic, cycles)
    const kites = createKites({
      scene, camera, hud, canvas, festival: commons.festival,
      slot: openSlot(id + '.kites.1'), clear: clearInput,
    })
    return {
      map: campusMap(campus, entries, kites.best),
      cameraActivity: kites,
      entries, waterUpdate, surfaceHeight, traffic, cycles, boosts: routes.boosts, encounters,
      pedestrians: walker => createPedestrians(
        scene, walker, kit.colliders, surfaceHeight, entries, campusWalks(campus, kit.colliders),
      ),
      companion: ({ people, player, travelTo, changed }) => createWalks({
        scene, campus, people, surfaceHeight, walls: kit.colliders, player,
        slot: openSlot(id + '.walks.1'), notify, changed,
        // Each partner starts on the station's original axis, even on
        // narrow phones. A resumed walk begins at the first design choice.
        meet: (route, origin) => travelTo(route.index, {
          ...origin, yaw: route.yaw, pitch: -.142, distance: 5.85,
        }),
      }),
      missions: context => createAdventures({ ...context, passport, walks: context.companion, kites }),
      greeting: guide => tr('和' + guide.name + '聊聊', 'Talk to ' + (guide.profile ? guide.name : 'Xiaoyi')),
      hostTip: () => tr('请走近伙伴，再按 E 交流', 'Move closer and press E to talk.'),
      exhibit: {
        at: pos => atExhibit(pos) ? 'letters' : launchNear(pos),
        label: site => site === 'letters' ? tr('看四城来信', 'City letters') : tr('放风筝', 'Fly a kite'),
        open: (missions, site) => site === 'letters' ? missions.letters() : kites.open(site),
      },
      update(time, day, missions, fill) {
        commons.update(time, day.isNight, missions.stamps)
        // Borrow the portrait light only while the player is out of selfie mode.
        if (!fill) return
        fill.position.copy(plazaLamp)
        fill.distance = 17
        fill.intensity = 98 * day.light.night + 23 * day.light.dusk
      },
    }
  },
})
