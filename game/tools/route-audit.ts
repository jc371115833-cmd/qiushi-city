import {strict as assert} from 'node:assert'
import {Game} from '../src/game'
import {PLACES} from '../src/world/places'
import {Campus} from '../src/world/campus'
import {dist,type V2} from '../src/math'
import {walkGate} from '../src/navigation/trailMap'

const world=new Campus(),g=new Game(world)
const issues:string[]=[]
const check=(path:V2[],radius:number,pair:string)=>{
  for(let i=1;i<path.length;i++){
    if(!g.nav.clear(path[i-1],path[i],radius)){
      issues.push(pair+' '+JSON.stringify(path.slice(i-1,i+1)))
      return
    }
  }
}
for(const riding of [false,true]){
  let count=0,transfers=0
  for(const i of [-1,14,15,69,12,17]){
    const a=i===-1?g.p:PLACES[i]
    for(const b of PLACES){
      const end=world.clearSpot(b.x,b.z,1.35)
      const trip=g.nav.itinerary(a,end,!riding,riding),start=i===-1?'出生点':PLACES[i].name
      const pair=start+' → '+b.name+' · '+(riding?'驾车':'步行')
      if(!trip.complete)issues.push(pair+' · 未到达')
      check(trip.ride,riding?.925:.32,pair)
      if(trip.walk.length){
        transfers++
        assert.ok(riding&&dist(trip.ride.at(-1)!,walkGate)<.01&&dist(trip.walk[0],walkGate)<.01)
        check(trip.walk,.32,pair+' · 下车后')
      }
      count++
    }
  }
  console.log({riding,count,transfers})
}
assert.deepEqual(issues,[])
