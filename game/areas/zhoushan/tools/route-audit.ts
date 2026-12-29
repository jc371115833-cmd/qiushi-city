import {auditScene,withScene} from '../../../tests/navigationScene.js'
import osm from '../src/osm.json' with {type:'json'}
import {architecture} from '../src/architecture.js'
import {createBikes} from '../src/bikes.js'
import {createTraffic} from '../src/traffic.js'
import {addCampusDetails} from '../src/campusDetails.js'
import {ground,grounds,northCampusRoutes} from '../src/grounds.js'
import {createInteriors} from '../../../engine/scene/interiors.js'
import {createSports} from '../../../engine/scene/sports.js'
import {buildSpiritStone} from '../src/spiritStone.js'
import {TRACK_Y} from '../src/stadium.js'
import {createIslandNetwork,islandLand} from '../src/navigation.js'
import {stops} from '../src/locations.js'
import {missions} from '../src/missionJournal.js'
import * as rooms from '../src/rooms.js'

auditScene(withScene((scene:Parameters<typeof grounds>[0],kit:Parameters<typeof grounds>[1])=>{
  const data=northCampusRoutes(osm)
  const entries=architecture(kit,data,ground,undefined)
  createSports(scene,data.sports,kit.colliders,TRACK_Y)
  const {surfaceHeight}=grounds(scene,kit,data)
  addCampusDetails(scene,kit,data,ground)
  buildSpiritStone(kit)
  createTraffic(scene,kit,data,surfaceHeight)
  createBikes(scene,kit,data,surfaceHeight)
  kit.finish()
  createInteriors(scene,kit,entries,rooms)
  const permitted=(x:number,z:number)=>islandLand(data,x,z)
  const network=createIslandNetwork({data,surfaceHeight,colliders:kit.colliders,permitted})
  return {network,entries,stops}
}),missions.filter(job=>job.id!=='regatta'))
