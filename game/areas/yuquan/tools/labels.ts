import {JOBS} from '../src/content'
import {PLACES} from '../src/world/places'

export const jobs=JOBS.map(({id,title})=>({id,title}))
export const places=PLACES.map(place=>place.name)
