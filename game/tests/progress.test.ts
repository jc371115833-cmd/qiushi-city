import {strict as assert} from 'node:assert'
import {test} from 'node:test'
import {JOBS,rideOrder} from '../src/content'
import {Game} from '../src/game'
import {achievements,badgeStatus} from '../src/progress'
import {fresh} from '../src/save'
import {Campus} from '../src/world/campus'
import {PHOTOS,PLACES} from '../src/world/places'

const badge=(name:string)=>achievements.find(a=>a.name===name)!
const grade={best:30,time:30,count:1,medal:3}

test('badge identifiers are unique, measurable and unearned at first launch',()=>{
  const j=fresh()
  assert.equal(new Set(achievements.map(a=>a.name)).size,achievements.length)
  for(const a of achievements){
    assert.ok(a.target>0&&Number.isFinite(a.count(j)),a.name)
    assert.equal(badgeStatus(j,a).earned,false,a.name)
  }
})

test('v1 collections stay earned after expansion and do not pay twice',()=>{
  const j=fresh()
  const original=['morning','race','soup','football','photo','cats','escape','flight','downhill','finale'] as const
  for(const id of original)j.jobs[id]=grade
  j.rides=rideOrder.slice(0,7)
  j.photos=Array.from({length:26},(_,i)=>i)
  j.places=Array.from({length:139},(_,i)=>i)
  const expanded=['全勤奖','车库管理员','玉泉光影志','玉泉活地图']
  j.achievements=[...expanded,'骑车上学','最佳机位','饭后消食','毕业快乐']
  const g=new Game(new Campus(),j)
  for(const name of expanded){
    const status=badgeStatus(j,badge(name))
    assert.ok(status.earned&&!status.complete&&status.count<status.target,name)
  }
  g.save()
  assert.equal(j.score,0)
  for(const {id} of JOBS)j.jobs[id]=grade
  j.rides=[...rideOrder]
  j.photos=PHOTOS.map((_,i)=>i)
  j.places=PLACES.map((_,i)=>i)
  g.save()
  for(const name of expanded)assert.ok(badgeStatus(j,badge(name)).complete)
  assert.equal(j.score,0)
})

test('simultaneous records are awarded before the next tick and saved only once',()=>{
  const g=new Game(new Campus()),j=g.journal
  j.jobs.finale=grade
  j.lunchBest=5
  g.save()
  assert.deepEqual(j.achievements,['毕业快乐','手稳不抖'])
  assert.equal(g.events.filter(e=>e.type==='save').length,1)
  assert.equal(j.score,160)
  g.save()
  assert.equal(j.score,160)
  assert.equal(g.events.filter(e=>e.type==='toast').length,2)
})
