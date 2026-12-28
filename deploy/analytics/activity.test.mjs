import {test} from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {DatabaseSync} from 'node:sqlite'
import {rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {activity,valid} from './activity.mjs'

const labels={jobs:{morning:'早八'},places:['正大门']}
const view={visitor:randomUUID(),page:randomUUID(),event:'view'}
const enter={...view,event:'enter',play:randomUUID(),seq:1,seconds:0}
const t=Date.UTC(2026,11,28,15,59,0)/1000

test('area-specific ids and totals remain distinct, including old Yuquan clients',ctx=>{
  const multi={areas:{
    yuquan:{...labels,name:'玉泉',path:'/'},
    zhoushan:{jobs:{kayak:'划艇'},places:['南门','码头'],name:'舟山',path:'/zhoushan/'}
  }}
  const db=activity(':memory:',multi)
  ctx.after(()=>db.close())
  const zs={...enter,area:'zhoushan',page:randomUUID(),play:randomUUID()}
  const job={event:'job_win',visitor:view.visitor,page:zs.page,play:zs.play,area:'zhoushan',attempt:randomUUID(),job:'kayak'}
  for(const area of ['__proto__','unknown',null,{},false])assert.ok(!valid({...view,area},multi))
  assert.ok(!valid({...job,area:'yuquan'},multi))
  assert.ok(!valid({...job,extra:0},multi))
  for(const e of [view,enter,{...view,area:'zhoushan',page:zs.page},zs,job,
      {...view,event:'place',play:enter.play,place:0},
      {...view,event:'place',area:'zhoushan',page:zs.page,play:zs.play,place:0}]){
    assert.ok(valid(e,multi))
    assert.ok(db.record(e,'手机',t))
    assert.ok(!db.record(e,'手机',t))
  }
  assert.ok(db.record({...zs,event:'exit',seq:2,seconds:12},'手机',t+12))
  const s=db.stats(1,t+12)
  assert.deepEqual([s.pv,s.uv,s.players,s.games,s.duration,s.online],[2,1,1,2,6,1])
  assert.deepEqual(s.areas,[
    {name:'玉泉',pv:1,uv:1,players:1,games:1,duration:0,online:1},
    {name:'舟山',pv:1,uv:1,players:1,games:1,duration:12,online:0}
  ])
  assert.deepEqual(s.places.map(p=>p.title).sort(),['玉泉 · 正大门','舟山 · 南门'])
  assert.equal(s.jobs[0].title,'舟山 · 划艇')
  assert.equal(db.stats(30,t+91*86400).games,0)
})

test('only the fixed event schema and known ids are accepted',()=>{
  for(const e of [view,enter,{...view,event:'place',play:enter.play,place:0}])assert.ok(valid(e,labels))
  for(const e of [null,{...view,url:'/'},{...view,visitor:'00000000-0000-0000-0000-000000000000'},
    {...enter,seconds:-1},{...enter,seconds:99999999},{...enter,seq:2},{...enter,event:'beat',seq:2,seconds:31},
    {...view,event:'place',play:enter.play,place:1},
    {...view,event:'job_win',play:enter.play,job:'constructor',attempt:randomUUID()}])assert.ok(!valid(e,labels))
})

test('refresh, concurrent tabs, pause, reordering, abandoned jobs and Beijing dates',()=>{
  const db=activity(':memory:',labels)
  const record=(e,delta=0)=>db.record(e,'手机',t+delta)
  const stats=(delta=0)=>db.stats(1,t+delta)
  record(view);record(view);record({...view,page:randomUUID()})
  assert.equal(stats().pv,2);assert.equal(stats().uv,1);assert.equal(stats().players,0)
  record(enter);record({...enter,play:randomUUID()})
  assert.equal(stats().online,1);assert.equal(stats().games,2);assert.equal(stats(51).online,0)
  record({...enter,event:'pause',seq:3,seconds:20},20)
  record({...enter,event:'beat',seq:2,seconds:15},21)
  assert.equal(stats(21).duration,10)
  const place={...view,play:enter.play,place:0,event:'place'}
  record(place);record(place)
  assert.equal(stats().places[0].total,1)
  const job={...view,play:enter.play,event:'job_start',job:'morning',attempt:randomUUID()}
  record({...job,event:'job_win'});record(job);record({...job,event:'job_win'})
  record({...job,attempt:randomUUID(),event:'job_abort'})
  assert.deepEqual({...stats().jobs[0]},{title:'早八',job:'morning',total:2,wins:1,losses:0,aborted:1})
  assert.equal(stats(61).cohort,1);assert.equal(stats(61).returned,0)
  record({...enter,play:randomUUID()},62)
  assert.equal(stats(62).returned,1);assert.equal(stats(62).uv,0)
  assert.equal(stats(92*86400).cohort,0)
  db.close()
})

test('a lost opening event can recover from a beat or exit without double counting',tctx=>{
  const db=activity(':memory:',labels)
  tctx.after(()=>db.close())
  const beat={...enter,event:'beat',seq:2,seconds:15}
  assert.ok(db.record(beat,'手机',t+15))
  assert.ok(!db.record(enter,'手机',t+16))
  assert.ok(!db.record({...beat,visitor:randomUUID(),seq:3},'手机',t+17))
  assert.ok(db.record({...beat,event:'exit',seq:3,seconds:20},'手机',t+20))
  assert.ok(!db.record({...beat,seq:4,seconds:30},'手机',t+30))
  assert.equal(db.stats(1,t+30).online,0)
  assert.equal(db.stats(1,t+30).duration,20)
  db.record({...beat,event:'exit',play:randomUUID(),seq:10,seconds:180},'手机',t+31)
  assert.equal(db.stats(1,t+31).duration,25)
  assert.equal(db.stats(1,t+31).players,1)
  assert.equal(db.stats(1,t+31).games,2)
})

test('a session crossing midnight stays online but only a new play counts for next-day return',tctx=>{
  const db=activity(':memory:',labels)
  tctx.after(()=>db.close())
  db.record(enter,'手机',t+55)
  db.record({...enter,event:'beat',seq:2,seconds:15},'手机',t+70)
  const s=db.stats(1,t+70)
  assert.deepEqual([s.cohort,s.returned,s.players,s.games,s.online],[1,0,0,0,1])
  for(let i=0;i<2;i++)db.record({...enter,play:randomUUID()},'手机',t+75+i)
  assert.equal(db.stats(1,t+80).returned,1)
  assert.equal(db.stats(1,t+80).players,1)
  assert.equal(db.stats(7,t+80).duration,5)
})

test('previous play data remains readable and legacy visits still expire',tctx=>{
  const path=join(tmpdir(),'qiushi-analytics-'+randomUUID()+'.sqlite')
  tctx.after(()=>{for(const suffix of ['','-wal','-shm'])rmSync(path+suffix,{force:true})})
  const old=new DatabaseSync(path)
  old.exec(`CREATE TABLE visits(visitor TEXT,day INTEGER,PRIMARY KEY(visitor,day));
    CREATE TABLE plays(play TEXT PRIMARY KEY,visitor TEXT,day INTEGER,started INTEGER,
      last INTEGER,online INTEGER,seconds INTEGER,seq INTEGER)`)
  const day=Math.floor((t+28800)/86400)
  old.prepare('INSERT INTO plays VALUES(?,?,?,?,?,?,?,?)').run(enter.play,enter.visitor,day,t,t,1,0,1)
  old.prepare('INSERT INTO visits VALUES(?,?)').run(enter.visitor,day+1)
  old.close()
  const db=activity(path,labels)
  try{
    assert.equal(db.stats(7,t+61).games,1)
    assert.equal(db.stats(7,t+61).returned,0)
    db.stats(1,t+92*86400)
    for(let i=0;i<2;i++)db.record({...enter,play:randomUUID()},'手机',t+93*86400+i)
  }finally{db.close()}
  const disk=new DatabaseSync(path,{readOnly:true})
  try{
    assert.deepEqual(disk.prepare('SELECT day FROM visits').all().map(r=>r.day),[day+93])
    assert.equal(disk.prepare('SELECT count(*) n FROM plays').get().n,2)
  }finally{disk.close()}
})
