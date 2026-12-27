import test from 'node:test'
import assert from 'node:assert/strict'
import {drive} from '../src/simulation/motion'
import {neutral,spawnPlayer,type Ride} from '../src/state'
import {groundY,drape,grade,gridAltitude,gardenCell} from '../src/world/relief'
import {padY} from '../src/world/grades'
import {roadProfile,slopeReading} from '../src/navigation/gradient'
import {Campus,roads} from '../src/world/campus'
import {sites} from '../src/world/survey'
import {PLACES} from '../src/world/places'
import {Game} from '../src/game'
import {chain,clamp,dist,heading,wrap} from '../src/math'

const world=new Campus()
test('main avenue, service zone and sports areas have distinct levels in the correct order',()=>{
  const heights=[0,-117,-238,-278,-380,-448,-499].map(z=>groundY(0,z))
  for(let i=1;i<heights.length;i++)assert.ok(heights[i]>heights[i-1],String(heights))
  assert.ok(heights.at(-1)!-heights[0]>10)
  assert.ok(groundY(20,-385)>groundY(449,-385)+3)
  assert.ok(groundY(449,-385)>groundY(835,-402)+4)
  assert.ok(groundY(456,-426)>groundY(465,-36)+5)
  for(const site of [sites.track,sites.court,sites.basketball,sites.fountain,sites.swim]){
    const y=padY(site.x,site.z)
    for(const p of site.p)assert.ok(Math.abs(groundY(...p)-y)<1e-5,site.name)
  }
})
test('pavement and vehicle suspension share the same terrain diagonal at both resolutions',()=>{
  for(const z of [-972,-792,-732,-684,-654,-612,-558,-429,-249,-132,-78,-21,81]){
    for(let x=-516;x<=912;x+=6){
      for(const t of [.042,.39,.53,.96]){
        const {size}=gardenCell(x,z),h=drape(x+size*t,z+size*t)
        assert.ok(Math.abs(h-(gridAltitude(x,z)*(1-t)+gridAltitude(x+size,z+size)*t))<.00001)
      }
      assert.ok(Math.abs(drape(x,z-.001)-drape(x,z+.001))<.003)
    }
  }
})
test('centre lines of both main avenues are free of cliff steps',()=>{
  for(const r of roads.filter(v=>['求是南路','求是北路','智泉路','树人路'].includes(v.name))){
    for(const q of chain(r.p,1.75,.1)){
      const tilt=Math.tan(grade(q.x,q.z,q.angle,4.1))
      assert.ok(Math.abs(tilt)<.106,JSON.stringify({q,tilt}))
    }
  }
})
test('same initial velocity coasts farther downhill and braking on a slope keeps a parked bike still',()=>{
  function coast(side:number,speed=8,kind:Ride['kind']='bike'){
    const x=24.2,z=-344,yaw=side>0?0:Math.PI
    const p=Object.assign(spawnPlayer(),{x,z,y:groundY(x,z),yaw,vz:-side*speed,ride:{kind,x,z,yaw}})
    for(let t=0;t<120;t++){
      const result=drive(p,{...neutral(yaw),brake:speed===0},1/60,world,()=>{},false,false)
      assert.equal(result.impact,0)
      assert.ok(p.grounded&&Math.abs(p.y-groundY(p.x,p.z))<.001)
    }
    return p
  }
  const a=coast(1),b=coast(-1)
  assert.ok(b.speed>8.3&&a.speed<6.6,[b.speed,a.speed].join(' '))
  assert.ok(b.z+344> -344-a.z)
  assert.ok(a.tilt>.04&&b.tilt<-.04)
  assert.ok(slopeReading(a)>4&&slopeReading(b)<-4)
  assert.equal(coast(-1,0).z,-344)
  assert.ok(coast(-1,7,'board').speed>coast(1,7,'board').speed+1.3)
})
test('height chart follows the street route, and the return trip swaps gain with loss',()=>{
  const g=new Game(world),a=PLACES[4]
  g.showMapTarget(a.x,a.z,a.name)
  const p=roadProfile(g.route),q=roadProfile([...g.route].reverse())
  assert.ok(p.rise>10&&p.rise<15&&p.fall<1&&p.d>480&&p.d<615)
  assert.ok(Math.abs(p.rise-q.fall)<.001&&Math.abs(p.fall-q.rise)<.001)
  assert.ok(Math.abs(p.rise-p.fall-groundY(a.x,a.z)+groundY(g.p.x,g.p.z))<.001)
})

test('the wooded road, trail approach and garden fork keep the road separate from the hillside',()=>{
  for(const r of roads.filter(v=>[340656385,340272702,494814578,1450851033].includes(v.id))){
    for(const q of chain(r.p,.5)){
      if(q.z> -606)continue
      const slope=Math.abs(Math.tan(grade(q.x,q.z,q.angle,1.6)))
      const bank=Math.abs(Math.tan(grade(q.x,q.z,q.angle+Math.PI/2,1.6)))
      assert.ok(slope<.142&&bank<.085,JSON.stringify({q,slope,bank}))
    }
  }
})
test('ride the forest bends, the fork and the climb from teaching block 7 in both directions',()=>{
  for(const [id,begin,end] of [[340272702,134,291],[494814578,1,132],[340656385,1,455]]){
    const way=chain(roads.find(r=>r.id===id)!.p,.5).slice(begin*2,end*2)
    const times=[]
    for(const reverse of [false,true]){
      if(reverse)way.reverse()
      const {x,z}=way[0],yaw=heading(way[0],way[4])
      const ride:Ride={kind:'bike',x,z,yaw}
      const p=Object.assign(spawnPlayer(),{x,z,yaw,y:groundY(x,z),ride})
      let i=1,frames=0
      while(i<way.length-1&&frames<4000){
        while(i<way.length-1&&dist(p,way[i])<3.4)i++
        const c={...neutral(p.yaw),forward:1,x:clamp(2.44*wrap(heading(p,way[i])-p.yaw),-1,1)}
        const result=drive(p,c,1/60,world,()=>{},false,false)
        assert.ok(p.grounded&&result.impact===0&&dist(p,way[i])<5,id+' at '+p.x+','+p.z)
        frames++
      }
      assert.equal(i,way.length-1)
      times.push(frames)
    }
    if(id===340272702)assert.ok(times[0]>times[1]*1.24)
    if(id===340656385)assert.ok(times[1]>times[0]*1.21)
  }
})
