import {abovePad} from '../src/world/grades'
import {test} from 'node:test'
import {strict as assert} from 'node:assert'
import {Campus} from '../src/world/campus'
import {PINS,PLACES} from '../src/world/places'
import {sites} from '../src/world/survey'
import {Game} from '../src/game'
import {neutral} from '../src/state'
import {dist} from '../src/math'
import {academy,estimatedPlots,optics,pump,summer,summerPosts} from '../src/world/scenery/gardenLayout'
const world=new Campus()
test('approximate sites keep their own area, entrance and map marker',()=>{
  for(const site of estimatedPlots){
    const i=PINS.indexOf(site)
    assert.ok(i>=0)
    assert.ok(PLACES[i].zone.includes('近似位置'))
    assert.ok(dist(PLACES[i],site)>6)
    assert.ok(!world.hit(PLACES[i].x,PLACES[i].z,.8))
    assert.ok(!world.nearRoad(site.x,site.z,1))
    if(site!==summer)assert.ok(world.hit(site.x,site.z,.12))
  }
  assert.ok(academy.x>0&&academy.z<0&&academy.z> -83)
  assert.ok(optics.x>30&&optics.x<53&&optics.z> -330&&optics.z< -279)
  assert.ok(pump.x< -80&&pump.x> -109&&pump.z< -470&&pump.z> -520)
  assert.ok(summer.x<235&&summer.z< -344&&summer.z> -375)
  assert.equal(PINS[47],sites.cedar)
})
test('the low steps in Mingchun Garden and the two entrances meet the pavilion floor',()=>{
  const g=new Game(world)
  for(const [x,z] of summerPosts)assert.ok(world.hit(x,z,.35))
  g.travel({x:summer.x,z:summer.z+5.13})
  const h=new Set<number>()
  for(let i=0;i<140;i++){
    g.tick(1/60,{...neutral(),forward:1})
    h.add(+abovePad(g.p).toFixed(4))
  }
  assert.ok(h.has(.265)&&h.has(.135)&&g.p.z<summer.z-4&&abovePad(g.p)===0)
})
test('the library portico can be approached between the handrails on all eight treads',()=>{
  const g=new Game(world)
  g.travel({x:2,z:-497.9},0)
  const h=new Set<number>()
  for(let i=0;i<148;i++){
    g.tick(1/60,{...neutral(),forward:1})
    if(g.p.z> -504&&abovePad(g.p)>0)h.add(+abovePad(g.p).toFixed(4))
    assert.ok(g.p.grounded)
  }
  assert.equal(h.size,8)
  assert.ok(h.has(.7545))
  assert.ok(abovePad(g.p)>.74&&g.p.z< -507,'the central glass doors now open into the foyer')
})
