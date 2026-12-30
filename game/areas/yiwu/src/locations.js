import { stopLookup } from '../../../engine/scene/stops.js'
import { yiwu } from './yiwu.js'
import { prepareCampus } from '../../../engine/scene/campus.js'

export const campus = prepareCampus(yiwu)
export const { stops } = campus

export const nearbyStop = stopLookup(stops)
