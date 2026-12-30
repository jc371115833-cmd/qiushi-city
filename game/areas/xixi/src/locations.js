import { stopLookup } from '../../../engine/scene/stops.js'
import { xixi } from './xixi.js'
import { prepareCampus } from '../../../engine/scene/campus.js'

export const campus = prepareCampus(xixi)
export const { stops } = campus

export const nearbyStop = stopLookup(stops)
