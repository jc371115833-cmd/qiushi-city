import {test} from 'node:test'
import {strict as assert} from 'node:assert'
import {Campus} from '../src/world/campus'
import {type Traffic,spawnPlayer,neutral} from '../src/state'
import {addXixiTraffic,driveAvenue} from '../src/world/streets/yugu'
import {dist} from '../src/math'
import {PLACES} from '../src/world/places'
import {sites} from '../src/world/survey'
import {northOutside,qf,qfSteps,teaWindow,xixi} from '../src/world/streets/xixi'
import {Game} from '../src/game'
import {blocksLine} from '../src/world/streets/perimeter'
import {Navigator} from '../src/navigation/navigation'

const w=new Campus()
test('Qingfeng shop numbering follows POIs, the northern milk tea window works independently',()=>{
  for(const [site,key] of [[sites.sashimi,6],[sites.oneTea,8],[sites.pharmacy,1],[sites.tmarket,4],[sites.fruit,3]] as const){
    const p=qf.toLocal(site.x,site.z)
    assert.ok(p.u>qfSteps[key]&&p.u<qfSteps[key+1]&&Math.abs(p.d)<2.1,site.name)
  }
  const g=new Game(w),v=northOutside[0]
  assert.equal(g.travel(v,v.yaw),true)
  for(let i=0;i<210&&g.shop<0;i++)g.tick(1/60,{...neutral(v.yaw),forward:1})
  assert.equal(g.shop,4)
  assert.equal(teaWindow(g.p),true)
  assert.equal(g.shopAction(4,2),true)
  assert.equal(g.brew,2)
  assert.ok(dist(PLACES[69],v)>500)
})
test('routes between the north door and storefronts use the staffed approach',()=>{
  const nav=new Navigator(w)
  for(const v of [...northOutside,PLACES[14]]){
    const path=nav.path(PLACES[71],v)
    assert.ok(dist(path.at(-1)!,v)<.11,v.name)
    assert.ok(!path.some((p,i)=>i&&blocksLine(path[i-1],p)),v.name)
    assert.ok(path.slice(1).reduce((d,p,i)=>d+dist(p,path[i]),0)<dist(v,PLACES[71])*1.68,v.name)
  }
})
test('Xixi traffic stays in the carriageway and completes the route in both directions',()=>{
  const cars:Traffic[]=[],p=spawnPlayer()
  addXixiTraffic(cars)
  const lengths=cars.map(()=>0)
  for(let t=0;t<5400;t++)for(const [i,c] of cars.entries()){
    c.clock+=1/30;driveAvenue(c,p,cars,1/30);lengths[i]+=c.speed/30
    if(t%12)continue
    assert.ok(Math.abs(c.x-xixi(c.z))<6.02,c.x+' '+c.z)
    assert.equal(w.hit(c.x,c.z,.969),null)
    for(let k=0;k<i;k++)assert.ok(dist(c,cars[k])>1.95)
  }
  assert.ok(Math.min(...lengths)>1100,String(lengths))
})
