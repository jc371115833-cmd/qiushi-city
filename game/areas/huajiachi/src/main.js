import { playCampus } from '../../../ui/notebook/play.js'
import { campus, nearbyStop } from './locations.js'
import { branchTraffic, campusWalks } from './routes.js'
import { furnish as furnishedRoom } from './furniture.js'
import { createPassport } from './gameRules.js'
import { cover, playPond as play, saveCard } from './games.js'

playCampus({
  campus, nearbyStop, branchTraffic, campusWalks, furnishedRoom,
  anchors: { gate: 0, garden: 1, island: 5 },
  activity: { createPassport, cover, play, saveCard, poem: false },
  mapData: import.meta.env.DEV ? '/areas/huajiachi/src/huajiachi.json' : '../huajiachi-osm-odbl.json',
})
