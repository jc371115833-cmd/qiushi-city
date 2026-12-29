import { places as stops } from '../src/places.js'

export const jobs: {id:string, title:string}[] = []
export const places = stops.map((place) => place.name)
