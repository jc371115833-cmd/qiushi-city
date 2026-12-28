import {stops} from '../src/locations.js'
import {missions} from '../src/missionJournal.js'

export const jobs=[...missions.map(({id,title})=>({id,title})),{id:'kayak',title:'自由划艇计时'}]
export const places=stops.map(point=>point[0])
