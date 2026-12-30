import assert from 'node:assert/strict'
import test from 'node:test'
import {campuses, campusInfo, campusName, landingIndex} from '../gameplay/campuses'
import {availableVehicles, journeySummary, readJourney, relay, vehicles} from '../gameplay/journey'
import {anchorNames, arrival, travelURL} from '../gameplay/travel'

type Labels = {places:string[], jobs:{id:string}[]}

// Validate the cross-campus contract against real scene data. Importing data
// adapters here does not ship a second map or its models with a game page.
for(const area of campuses){
  test(area.id+' arrivals, unlocks and analytics use the same public IDs',async()=>{
    const labels:Labels=await import(new URL('../areas/'+area.id+'/tools/labels.ts',import.meta.url).href)
    const destination={area:area.id, name:area.name, href:'./'+area.id+'/'}
    assert.equal(campusInfo(area.id),area)
    assert.equal(campusName(area.id),area.shortName??area.name.replace(/校区$/,''))
    for(const point of area.anchors){
      const url=new URL(travelURL(destination,point.id,'https://example.org/game/'))
      assert.equal(arrival(area.id,url.search),point.id)
      assert.equal(landingIndex(area.id,point.id),point.index)
      assert.equal(labels.places[point.index],point.name,area.id+' / '+point.id)
      assert.equal(anchorNames(area.id)[point.id],point.name)
    }
    assert.equal(landingIndex(area.id,'constructor'),area.anchors[0].index)
    assert.equal(landingIndex(area.id,'missing'),area.anchors[0].index)
    assert.deepEqual(availableVehicles(area.id,readJourney()),area.vehicles)
    const times:Record<string,number>={}
    for(const rule of area.unlocks??[]){
      assert.ok(labels.jobs.some(job=>job.id===rule.job),rule.job)
      times[area.id+'.'+rule.job]=1
    }
    const ready=availableVehicles(area.id,readJourney({times}))
    assert.deepEqual(ready,[...area.vehicles,...(area.unlocks??[]).map(rule=>rule.id)])
    for(const id of ready)assert.ok(Object.hasOwn(vehicles,id),id+' 缺少车库名称')
  })
}

test('旧档里 0 号钟楼仍是钟楼。未知之江站点降级为正门，义乌保留校名与简称',()=>{
  assert.equal(campusInfo('yiwu').name,'一带一路国际医学院')
  assert.equal(campusName('yiwu'),'义乌')
  assert.equal(landingIndex('zhijiang','clock'),0)
  assert.equal(landingIndex('zhijiang','gate'),1)
  assert.equal(landingIndex('zhijiang','invalid'),1)
})

test('导览保留之江活动进度和义乌护照回信，双语不改变存档',()=>{
  const j=readJourney({collections:['zhijiang.chime','zhijiang.photos.main','yiwu.reply.sw'],
    times:{'zhijiang.ascent':63.54},scores:{'yiwu.hall':95}})
  const snapshot=JSON.stringify(j)
  const en=(text:string,english?:string)=>english??text
  assert.match(journeySummary('zhijiang',j),/已敲钟 · 复拍 1\/6.*骑行 63\.54 秒/)
  assert.match(journeySummary('zhijiang',j,en),/Bell rung · Photos 1\/6.*Ride 63\.54 s/)
  assert.match(journeySummary('yiwu',j),/交流护照 1 \/ 3 站.*回信 1\/3/)
  assert.match(journeySummary('yiwu',j,en),/Passport 1 \/ 3 stops.*Replies 1\/3/)
  assert.equal(JSON.stringify(j),snapshot)
})

test('relay destinations survive additions and unlisted areas have no cross-campus powers',()=>{
  for(const step of relay)assert.ok(campuses.find(area=>area.id===step.area)?.anchors.some(a=>a.id===step.anchor))
  const draft=campusInfo('preview-campus')
  assert.equal(draft.dispatch,false)
  assert.deepEqual(availableVehicles(draft.id,readJourney()),[])
  assert.deepEqual(anchorNames(draft.id),{gate:'校门'})
  assert.equal(journeySummary(draft.id,readJourney()),'尚未到访')
  assert.equal(journeySummary(draft.id,readJourney({visited:[draft.id]})),'已到访')
})
