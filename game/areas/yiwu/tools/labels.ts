import {stops} from '../src/locations.js'

export const jobs: {id:string,title:string}[]=[]
export const places=stops.map((point: [string, ...unknown[]]) => point[0])
