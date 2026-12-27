import type {Campus} from '../campus'
import {type Point,PI} from '../../math'
import {strip} from '../survey'

// Residential blocks facing Yugu Road, inside OSM way 28907127.
// Five or six storeys are typical here. The individual eaves are estimates.
export const estateFront=new Set([28727718,28727717,28537883,28727719,28537735])
export const estateLong=new Set([28722010,28721996,28721982,28721981,28721980,28721979,28721977,28537942,28537898,28537894,28537741])
export const housingHeight=Object.fromEntries([...estateFront,...estateLong].map(id=>[id,[28727718,28537735,28721996].includes(id)?15.82:18.92]))
export const villageEdges:[Point,Point][]=[
  [[265.4,53.4],[295.48,53.01]],[[304.92,52.88],[417.67,51.35]],
  [[417.67,51.35],[442.1,51.5]],[[442.1,51.5],[442.22,62.08]],
  [[442.26,69.74],[442.44,105.93]],[[265.4,53.4],[265.65,81.42]]
]
export const villageRoads:Point[][]=[
  [[300.1,37.1],[300.2,53.01],[300.28,61.44],[300.91,82.89]],
  [[265.8,82.67],[300.91,82.89],[335.92,82.4],[378.98,82],[419.38,81.64]],
  [[419.56,101.6],[419.38,81.64],[419.28,55.09]],
  [[419.3,65.92],[442.17,65.92],[467.11,66.2]],
  [[337.1,104],[335.92,82.4],[335.32,55.41]]
]
export const villagePass={name:'浙大求是村',x:300.17,z:44.61,yaw:PI-.053,zone:'玉古路 · 小桥门对面',
  plot:{x:300.38,z:53.27}}
export const alongHouses:number[][]=[]
for(let i=0;i<17;i++){
  const x=269.42+i*10.38
  if(Math.abs(x-300)<5.46||x>413&&x<424)continue
  alongHouses.push([x,51.533-(x-265.4)*.0136,.747+(i%3)*.121,i%4===3?2:0])
  if(i%2)alongHouses.push([x,55.89-(x-265.4)*.0136,.764,3])
}
for(const x of [278.84,282.1,294.13,306.26,333.04,363.54,390.2,414.53])alongHouses.push([x,80.34,.74,0])
export function estateSolids(w:Campus){
  for(const [a,b] of villageEdges)w.solid(strip(a,b,.293),2.329,'求是村围栏')
  w.solid(strip([295.44,52.87],[295.44,55.91],2.28),2.968,'小区门房')
  for(const x of [297.38,303.29])w.post(x,53.14,.28,1.243,'小区道闸')
}
