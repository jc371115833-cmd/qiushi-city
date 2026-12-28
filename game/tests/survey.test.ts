import {padY,abovePad} from '../src/world/grades'
import {test} from 'node:test'
import {strict as assert} from 'node:assert'
import {Campus,buildings,greenIslands,water,roads,plazas} from '../src/world/campus'
import {Game} from '../src/game'
import {dist,inPoly,lerp,vec} from '../src/math'
import {sites,sculptures,lawns,pitches,waters,landscapeFloor,bronzeCourt,bronzeBase,bronzeLevel,terrace,terraceLanding,terraceTop,terraceWalls,terracePots} from '../src/world/survey'
import {PINS,PLACES,SPORTS,placeBuildings,RAMPS,JUMP_PADS} from '../src/world/places'
import {gatesAt} from '../src/world/streets/entries'
import {flagPost,flagStop,flagPaving,lawnSidewalks,lawnBays} from '../src/world/scenery/lawn'
import {neutral} from '../src/state'
import {drive,stopPlayer} from '../src/simulation/motion'

const world=new Campus()
test('the entrance, squares, two statues and fountain follow the mapped east–west sequence',()=>{
  const axis=[sites.gate,sites.entranceLawn,sites.eastLawn,sites.monument,sites.fountain,sites.zhu,sites.libraryCourt]
  const along=[0,48.55,181.05,278.08,379.81,448.8,493.67]
  for(const [i,s] of axis.entries()){
    assert.ok(Math.abs(s.x)<3&&Math.abs(s.z+along[i])<.15,s.name)
    if(i)assert.ok(axis[i-1].z>s.z)
  }
  assert.equal(sites.monument.source,'way/681615266')
  assert.equal(sites.fountain.source,'way/529027100')
  assert.equal(sites.zhu.source,'node/14144103785')
  const {monument:m,fountain:f}=sites
  assert.ok(dist(m,sites.gate)>277&&dist(m,sites.gate)<279)
  assert.equal(world.hit(0,-103,.85),null)
  assert.equal(world.hit(m.x,m.z,.36,padY(m.x,m.z)+4.9)?.tag,m.name)
  assert.equal(world.hit(f.x,f.z,.32)?.tag,'水池')
  assert.ok(inPoly(f.x,f.z,sites.poolIsland.p))
  assert.ok(inPoly(sites.unity.x,sites.unity.z,sites.libraryNorth.p))
  assert.ok(inPoly(sites.ascent.x,sites.ascent.z,sites.librarySouth.p))
  assert.ok(inPoly(m.x,m.z,sites.westLawn.p))
  assert.ok(roads.find(r=>r.id===1408201220)?.p.every(([,z])=>z>m.z&&z<sites.eastLawn.z))
  assert.ok(roads.find(r=>r.id===468227425)?.p.some(([,z])=>z<m.z&&z>f.z))
})
test('the 1982 flagpole is on the east end of the lawn, with a separate landing and mast collision',()=>{
  const {x,z,h}=flagPost,i=PLACES.indexOf(flagStop)
  assert.ok(i>0&&PINS[i]===flagPost&&inPoly(x,z,sites.eastLawn.p))
  assert.ok(z<sites.entranceLawn.z&&z>sites.eastLawn.z&&inPoly(x,z,flagPaving))
  assert.ok(plazas.includes(flagPaving)&&lawnSidewalks.every(p=>plazas.includes(p)))
  assert.equal(world.hit(x,z,.4,padY(x,z)+0)?.tag,'旗台')
  assert.equal(world.hit(x,z,.4,padY(x,z)+1)?.tag,'旗座')
  assert.equal(world.hit(x,z,.4,padY(x,z)+h-.2)?.tag,'国旗杆')
  assert.equal(world.hit(x,z,.4,padY(x,z)+h+.1),null)
  assert.equal(world.hit(flagStop.x,flagStop.z,.64),null)
  assert.ok(flagStop.z>z&&dist(flagStop,flagPost)>10)
})
test('every pedestrian loop clears the mapped buildings, turnstiles, trees and lamps',()=>{
  const {peers}=new Game(world).crowd
  const routes=new Set(peers.filter(n=>n.route.length).map(n=>n.route))
  assert.ok(routes.size>=55)
  // Sample the closing segment too. The 5 cm margin covers the gaps
  // between samples for a 26 cm pedestrian capsule.
  for(const path of routes)for(const [i,a] of path.entries()){
    const b=path[(i+1)%path.length],steps=Math.max(1,Math.ceil(dist(a,b)/.1))
    for(let j=0;j<steps;j++){
      const x=lerp(a.x,b.x,j/steps),z=lerp(a.z,b.z,j/steps)
      const hit=world.hit(x,z,.31,undefined,1.7)
      if(hit)assert.fail(`Pedestrian route hits ${hit.tag} at ${x}, ${z}`)
    }
  }
})
test('mounting a parked vehicle with no input cannot push either wheel out of scenery',()=>{
  const g=new Game(world),p=g.p
  for(const v of g.crowd.parked){
    Object.assign(p,{x:v.x,z:v.z,yaw:v.yaw,ride:{...v}})
    stopPlayer(p)
    drive(p,neutral(v.yaw),1/60,world,()=>{},false,false)
    assert.ok(dist(p,v)<.003,`${v.kind} at ${v.x}, ${v.z} moved ${dist(p,v)} m`)
  }
})
test('parked cars keep the teaching building entrances and both tree-lined footpaths clear',()=>{
  const g=new Game(world)
  const row=g.crowd.parked.filter(p=>Math.abs(p.x)>28&&Math.abs(p.x)<30&&p.z< -126&&p.z> -236)
  assert.ok(row.length>=12)
  for(const p of row){
    assert.ok(lawnBays.some(z=>Math.abs(p.z-z)<.2))
    assert.equal(world.hit(p.x,p.z,1.95),null)
    assert.ok(Math.abs(p.z+181)>7&&dist(p,{x:-30,z:-171})>4)
    assert.ok(dist(p,{x:29.6,z:-162.85})>3)
  }
  for(const side of [-1,1]){
    for(let z=-126;z>-236;z-=.3){
      assert.equal(world.hit(19.74*side,z,.63),null)
      assert.equal(world.hit(25.18*side,z,1.36),null)
    }
    assert.ok(world.trees.filter(t=>t.kind===5&&t.z< -124&&t.z> -240&&t.x*side>17&&t.x*side<19).length>=8)
  }
})
test('detached artworks have one pin and physical geometry, with no through road',()=>{
  for(const k of [...sculptures,'fountain'] as const){
    const t=sites[k]
    assert.equal(PINS.filter(v=>v===t).length,1,k)
    assert.ok(world.hit(t.x,t.z,.25),k)
    assert.equal(world.nearRoad(t.x,t.z,.12,true),undefined,k)
    assert.ok(!world.trees.some(q=>dist(t,q)<2.44),k)
  }
  assert.ok(!world.blocks.some(b=>b.tag==='钟亭'||b.tag==='旗杆'))
  assert.ok(!roads.some(r=>r.id<0&&r.kind==='lawn'))
})
test('the ground, walls and map use shared mapped outlines',()=>{
  for(const k of lawns)assert.ok(greenIslands.includes(sites[k].p),k)
  for(const k of pitches)assert.ok(SPORTS.includes(sites[k].p),k)
  for(const k of waters){
    assert.ok(water.includes(sites[k].p))
    assert.ok(world.blocks.some(b=>b.p===sites[k].p))
  }
  for(const k of ['theatreCourt','libraryCourt'] as const)assert.ok(plazas.includes(sites[k].p))
  for(const [i,id] of Object.entries(placeBuildings)){
    const b=buildings.find(b=>b.id===id)!,pin=PINS[+i]
    assert.ok(inPoly(pin.x,pin.z,b.p),b.name)
  }
})
test('all marked approaches can be visited on foot and unlock the intended location',()=>{
  const g=new Game(world)
  for(const [i,t] of PLACES.entries()){
    assert.ok(g.travel(t,t.yaw))
    g.tick(1/60,neutral(t.yaw))
    assert.ok(dist(g.p,t)<.15,t.name)
    assert.equal(g.place,i,t.name)
  }
  assert.equal(g.journal.places.length,PLACES.length)
  for(const v of g.park.things)assert.equal(world.hit(v.x,v.z,v.radius),null,JSON.stringify(v.home))
})
test('guardhouses, riverbanks and boundary walls leave the mapped portals open',()=>{
  for(const v of gatesAt){
    for(let d=-8;d<=8;d+=.41){
      const [x,z]=v.pos(0,d)
      // The older survey assumed all gates were car-sized. Test the
      // pedestrian gap and separately require the road bollards to stop cars.
      const clearance=(v.key==='south'||v.key==='west'||v.key==='xiaoqiao')?.635:.94
      if(v.key==='xiaoqiao'&&Math.abs(d+1.21)<.213)assert.equal(world.hit(x,z,.94)?.tag,'小桥门闸机')
      assert.equal(world.hit(x,z,clearance),null,v.name+' at '+d)
      if(v.key==='south'&&Math.abs(d-.498)<.21)assert.equal(world.hit(x,z,.94)?.tag,'车止柱')
    }
  }
  for(const v of [sites.gate,sites.gateIn,sites.gateOut,sites.gateSide,sites.bridgeIn,sites.bridgeOut]){
    assert.equal(world.hit(v.x,v.z,.87),null,v.source)
  }
})
test('walk up the broad stairs to the landing without clipping through the upper wall',()=>{
  const g=new Game(world),t=PLACES[27],m=sites.monument
  g.travel(t,t.yaw)
  const levels=new Set<number>()
  for(let i=0;i<450;i++){
    g.tick(1/60,{...neutral(0),forward:1})
    levels.add(Math.round(abovePad(g.p)/terrace.rise))
    assert.ok(g.p.z>m.z+5.27)
  }
  assert.equal(levels.size,terrace.steps+1)
  assert.equal(landscapeFloor(g.p.x,g.p.z),terraceLanding)
  assert.ok(g.p.z>m.z+terrace.upper.front)
})
test('the two narrower stairways connect the landing to the upper deck',()=>{
  const m=sites.monument,t=terrace.upper
  for(const side of [-1,1]){
    const g=new Game(world),x=m.x+side*(t.inner+t.outer)*.5
    g.travel({x,z:m.z+16.84},0)
    const levels=new Set<number>()
    for(let i=0;i<440&&g.p.z>m.z;i++){
      g.tick(1/60,{...neutral(0),forward:1})
      levels.add(+abovePad(g.p).toFixed(5))
    }
    assert.equal(levels.size,terrace.steps+t.steps+1)
    assert.ok(g.p.z<=m.z)
    assert.equal(g.p.y,padY(g.p.x,g.p.z)+terraceTop)
    assert.equal(g.p.x,x)
  }
  for(const {x,z} of terraceWalls)assert.equal(world.hit(x,z,.32,padY(x,z)+1.41)?.tag,'平台挡墙')
  for(const {x,z} of terracePots)assert.equal(world.hit(x,z,.32)?.tag,'广场花箱')
})
test('the pool is interactive, and scenery stays free of launch pads until enabled',()=>{
  const g=new Game(world),f=sites.fountain
  g.travel({x:f.x,z:f.z+11.2},0)
  assert.equal(g.action()?.kind,'spray')
  g.interact();assert.equal(g.spray,36)
  g.interact();assert.equal(g.spray,0)
  for(const a of [vec(JUMP_PADS[1]),RAMPS[0]]){
    Object.assign(g.p,{x:a.x,z:a.z,y:padY(a.x,a.z)})
    g.tick(1/60,neutral(0))
    assert.equal(abovePad(g.p),0)
  }
})

test('the library approach has three treads, a low dark base and a 3.2 m bronze',()=>{
  const v=sites.zhu,g=new Game(world)
  g.travel(PLACES[25],PLACES[25].yaw)
  assert.equal(bronzeCourt.height,3.2)
  assert.equal(world.roof(v.x,v.z,padY(v.x,v.z)+20),padY(v.x,v.z)+(bronzeBase+bronzeCourt.height))
  assert.equal(world.roof(v.x+1.2,v.z+.53,padY(v.x,v.z)+8),padY(v.x,v.z)+bronzeBase)
  const levels=new Set<number>()
  for(let t=0;t<201;t++){
    g.tick(1/60,{...neutral(PLACES[25].yaw),forward:1})
    if(abovePad(g.p)>.1)levels.add(Math.round(abovePad(g.p)*1000))
  }
  assert.deepEqual([...levels],[165,287,409])
  assert.ok(Math.abs(abovePad(g.p)-bronzeLevel)<.001&&g.p.grounded)
  assert.ok(g.p.z-v.z>bronzeCourt.plinthD*.5)
  assert.equal(g.heatLevel,0)
  assert.equal(world.hit(v.x,v.z-2.29,.321)?.tag,'铜像后篱')
})
