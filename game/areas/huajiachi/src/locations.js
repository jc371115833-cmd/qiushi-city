import { stopLookup } from '../../../engine/scene/stops.js'
import { huajiachi } from './huajiachi.js'
import { prepareCampus } from '../../../engine/scene/campus.js'

export const campus = prepareCampus(huajiachi)
export const { stops } = campus

export const nearbyStop = stopLookup(stops)
