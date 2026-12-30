import { playCampus } from '../../../ui/notebook/play.js'
import { campus, nearbyStop } from './locations.js'
import { branchTraffic, campusWalks } from './routes.js'
import { furnish as furnishedRoom } from './furniture.js'
import { createPassport } from './gameRules.js'
import { journal, playPond as play } from './games.js'

playCampus({
  campus, nearbyStop, branchTraffic, campusWalks, furnishedRoom,
  activity: { createPassport, journal, play },
  mapData: import.meta.env.DEV ? '/areas/huajiachi/src/huajiachi.json' : '../huajiachi-osm-odbl.json',
})
