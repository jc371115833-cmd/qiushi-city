import {TAU,cos,sin,rect,type Point,type V2,type V3,dist} from '../../math'
import type {Campus} from '../campus'
import {sites} from '../survey'
import {abovePad} from '../grades'

// The surveyed 19-point footprint stays authoritative for the pond bed
// and map. The circular coping spans the chords between those samples.
export const jade=sites.fountain
export const pond={bed:.147,line:.351,inner:8.638,outer:9.264,lip:.553,segments:48} as const
export const lily={base:1.249,top:.471,scroll:1.112,crown:1.307,finial:3.402} as const
export const bowls=[
  {y:1.483,r:.954,h:.555,flutes:28},
  {y:2.256,r:.64,h:.467,flutes:20}
]
export const vases=[-1,1].map(side=>({x:jade.x+side*7.673,z:jade.z-4.876}))
export const gardenLights=[-1,1].map(side=>({x:jade.x+side*4.977,z:jade.z-10.564}))
export const turfPine={x:jade.x-11.395,z:jade.z-48.45,r:.267,rot:.119,scale:1.088,height:16.416}
export const hedge={width:28.8,z:jade.z-11.566}
export const topiary=[-1,1].flatMap(side=>Array.from({length:4},(_,i)=>({
  x:jade.x+side*(8.91+i*3.561),z:jade.z-10.044+i*.802,r:[1.856,1.661,1.964,1.611][i]
})))

// Frame the library without converting the two roadside rows into an arch.
export function lawnTreeScale(x:number,z:number,scale:number){
  const u=Math.abs(x-jade.x),d=jade.z-z
  if(d<21||d>91||u>36)return scale
  const limit=.548+.00297*d+.036*sin(x+z*.571)+(u>18?.094:0)
  return Math.min(scale,limit)
}

export function pondLampClear(p:V2){
  return Math.abs(p.z-jade.z)<13.5&&Math.abs(p.x-jade.x)<14.93
}

export const spouts={n:24,r:1.533,start:pond.line+.025,up:3.985,out:2.315}
export const jetFlight=(spouts.up+Math.sqrt(spouts.up**2+19.62*(spouts.start-pond.line)))/9.81
export const landing=spouts.r+spouts.out*jetFlight
export function inShallows(p:V3){
  if(Math.abs(p.z-jade.z)>9||Math.abs(p.x-jade.x)>9)return false
  const d=dist(p,jade)
  return d<pond.inner&&d>lily.base&&Math.abs(abovePad(p)-pond.bed)<.215
}
export const around=(r:number,a:number):Point=>[jade.x+r*sin(a),jade.z+r*cos(a)]
const ring=(r:number)=>Array.from({length:24},(_,i)=>around(r,TAU*i/24))

export function jadeSolids(world:Pick<Campus,'solid'|'post'>){
  // Separate the rim from the water. A foot or wing can land on stone,
  // drop into shallow water, then jump out across any part of the rim.
  world.solid(jade.p,pond.bed,'水池')
  for(let i=0;i<pond.segments;i++){
    const a=i*TAU/pond.segments,b=(i+1)*TAU/pond.segments
    world.solid([around(pond.outer,a),around(pond.outer,b),around(pond.inner,b),around(pond.inner,a)],pond.lip,'碧玉池沿')
  }
  world.solid(ring(lily.base),lily.top,'碧玉池石座')
  world.solid(ring(lily.scroll),lily.crown,'碧玉池石雕',lily.top)
  world.solid(ring(.178),lily.finial,'碧玉池宝顶',lily.crown)
  // Recess the upper plate's collision to its throat. There is just
  // enough space for a glider's feet on the lower plate's outer edge.
  for(const [i,{y,r,h}] of bowls.entries())world.solid(ring(i?r-.058:r),y+h,'碧玉池石盘',y)
  for(const p of vases){
    world.solid(rect(p.x,p.z,.912,.912),1.075,'碧玉池花座')
    world.solid(rect(p.x,p.z,1.186,1.186),1.982,'碧玉池花钵',1.075)
  }
  world.solid(rect(jade.x,hedge.z,hedge.width,.933),1.069,'碧玉池绿篱')
  for(const p of topiary)world.post(p.x,p.z,p.r*.764,1.719,'碧玉池灌木')
  for(const side of [-1,1])world.solid(rect(jade.x+side*13.123,jade.z,4.211,13.422),1.044,'碧玉池绿篱')
  for(const p of gardenLights)world.post(p.x,p.z,.096,.874,'碧玉池庭灯')
}
