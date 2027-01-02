import test from 'node:test'
import assert from 'node:assert/strict'
import {FlightSuit,type FlightHost} from '../engine/flight/flightSuit'
import {FlightCall} from '../engine/flight/flightCall'

function setup(){
  const host:FlightHost={
    p:{x:0,z:0,y:12,yaw:0,grounded:false,speed:0,vx:0,vy:0,vz:0,steer:0,lean:0,tilt:0,gliding:true,boosting:false},
    world:{hit:()=>false,ceiling:()=>Infinity},available:()=>true,blocked:()=>false,
    groundY:()=>0,sfx(){},send(){},toast(){},
  }
  const suit=new FlightSuit(host)
  suit.phase='fly'
  return {host,p:host.p,suit}
}
const control={x:0,forward:1,yaw:0,pitch:0,fast:true,brake:false,jump:false,aim:false,release:false,look:false,chest:false,chestRelease:false}

test('dispatch rejects blocked sites without losing the current task or duplicating a pad',()=>{
  const {suit,host}=setup()
  host.supportsSite=(_x,z)=>z>0
  assert.ok(suit.dispatch('cargo'))
  const first=suit.call!
  assert.ok(first.sites.every(p=>p.z>0))
  assert.equal(new Set(first.sites.map(p=>p.x+','+p.z)).size,6)
  host.supportsSite=()=>false
  assert.equal(suit.dispatch('relay'),false)
  assert.equal(suit.call,first)
  assert.ok(suit.dispatch())
  assert.equal(suit.targets.length,4)
  assert.equal(suit.call,undefined)
})

test('备用作业点按实际距离借用最近的双语地标，65 米及以外不借名',()=>{
  const {host}=setup()
  // Only the northbound fallback is clear near the first stop. The library
  // scores better for the planned leg, but the canteen is closer to the pad.
  host.supportsSite=(x,z)=>{
    const d=Math.hypot(x,z+370)
    return d<1||d>120
  }
  const first=(landmarks:FlightHost['landmarks'])=>FlightCall.plan({...host,landmarks},'cargo',-1.1)!.sites[0]
  const library={x:40,z:-370,name:'图书馆',en:'Library'}
  const canteen={x:0,z:-392,name:'食堂',en:'Canteen'}
  const pad=first([])
  assert.deepEqual([pad.x,pad.y,pad.z],[0,0,-370])
  assert.deepEqual(first([library,canteen]),{...pad,name:canteen.name,en:canteen.en})
  assert.deepEqual(first([{...library,x:65},{...canteen,z:-440}]),pad)
})

test('cargo needs six steady hovers, blocks boost and climbs while a load is obstructed',()=>{
  const {suit,p,host}=setup()
  suit.dispatch('cargo')
  const job=suit.call!
  for(const [i,point] of job.sites.entries()){
    Object.assign(p,point,{y:12,vx:12,vy:0,vz:0})
    job.update(p,true,1)
    assert.equal(job.hold,0)
    p.vx=0
    for(let j=0;j<60;j++)job.update(p,true,1/60)
    assert.equal(job.carrying,i%2===0)
    assert.equal(job.done,Math.floor((i+1)/2))
    if(job.carrying){
      host.world.hit=()=>true
      for(let j=0;j<16;j++)suit.steer(p,control,1/60)
      assert.equal(p.boosting,false)
      assert.equal(p.vz,0)
      assert.ok(p.vy>0)
      host.world.hit=()=>false
    }
  }
  assert.equal(job.finished,true)
  const elapsed=job.elapsed
  job.update(p,true,4)
  assert.equal(job.elapsed,elapsed)
})

test('relay holds reset at the wrong height and only the next beacon progresses',()=>{
  const {host,p}=setup()
  const job=FlightCall.plan(host,'relay',0)!
  Object.assign(p,job.sites[2])
  job.update(p,true,2)
  assert.equal(job.done,0)
  for(const site of job.sites){
    Object.assign(p,site)
    job.update(p,true,.8)
    assert.ok(job.hold>0)
    p.y+=7
    job.update(p,true,1)
    assert.equal(job.hold,0)
    Object.assign(p,site)
    job.update(p,true,1.7)
  }
  assert.equal(job.done,5)
  assert.equal(job.goal,undefined)
})

test('a double hit scores once, the second wave rejects old targets and a reset clears the job',()=>{
  const {suit}=setup()
  suit.dispatch('intercept')
  const [a,b,c]=suit.targets
  suit.strike(a);suit.strike(a)
  assert.equal(suit.hits,1)
  suit.strike(b);suit.strike(c)
  assert.equal(suit.call!.wave,2)
  assert.equal(suit.targets.length,4)
  for(const mark of [...suit.targets])suit.strike(mark)
  assert.equal(suit.targets.length,5)
  assert.equal(suit.call!.wave,3)
  for(const mark of suit.targets)suit.strike(mark)
  assert.equal(suit.hits,12)
  assert.equal(suit.call!.finished,false)
  assert.equal(suit.call!.wave,4)
  assert.equal(suit.call!.goal,suit.call!.boss)
  suit.reset()
  assert.equal(suit.call,undefined)
  assert.equal(suit.targets.length,0)
})

test('each leg covers a different district, including starts, empty returns and new patrols',()=>{
  const {p,host}=setup()
  for(const kind of ['cargo','relay','intercept'] as const){
    const job=FlightCall.plan(host,kind,0)!
    assert.equal(job.legs.length,{cargo:6,relay:5,intercept:4}[kind])
    for(const [i,next] of job.sites.entries()){
      const from=job.sites[i-1]??p
      assert.ok(Math.hypot(from.x-next.x,from.z-next.z)>=300)
      assert.ok(job.sites.slice(0,i).every(s=>Math.hypot(s.x-next.x,s.z-next.z)>=125))
    }
  }
})

test('patrol changes position, turns and accelerates between sectors without reviving drones',()=>{
  const {host,p}=setup()
  const task=FlightCall.plan(host,'intercept',0)!
  let last=0
  for(const count of [3,4,5]){
    const [dead,live]=task.targets
    assert.equal(task.targets.length,count)
    task.hit(dead)
    const prev={...dead}
    let length=0
    for(let i=0;i<200;i++){
      const {x,z}=live
      task.update(p,true,.1)
      length+=Math.hypot(live.x-x,live.z-z)
    }
    assert.deepEqual(dead,prev)
    assert.ok(length>last)
    last=length
    for(const mark of [...task.targets])task.hit(mark)
  }
  assert.equal(task.done,12)
})

test('a landing keeps dispatch active while ejection safely releases the pump',()=>{
  const {suit,p}=setup()
  suit.dispatch('cargo')
  const call=suit.call!
  Object.assign(p,call.goal,{y:10})
  call.update(p,true,1.2)
  suit.toggle()
  assert.equal(call.carrying,false)
  assert.equal(call.goal,call.sites[0])
  suit.rearm()
  p.grounded=true
  suit.afterDrive()
  assert.equal(suit.phase,'ready')
  assert.equal(suit.call,call)
})

function duel(){
  const rig=setup(),{suit,p}=rig
  assert.ok(suit.dispatch('intercept'))
  const job=suit.call!
  for(let i=0;i<12;i++)suit.strike(job.targets.find(t=>!t.cool)!)
  const boss=job.boss!
  assert.equal(job.finished,false)
  assert.equal(suit.targets.length,1)
  Object.assign(p,{x:job.station!.x,y:job.station!.y-1,z:job.station!.z+88})
  return {...rig,boss,job}
}

test('三份委托独立倒计时，查看路线停表，到时清除吊物和敌机，重接恢复全部时间',()=>{
  const {suit,p}=setup()
  for(const kind of ['cargo','relay','intercept'] as const){
    const limit={cargo:240,relay:120,intercept:270}[kind]
    assert.ok(suit.dispatch(kind))
    const c=suit.call!
    assert.equal(c.remaining,limit)
    if(kind==='cargo'){
      Object.assign(p,c.goal,{y:10})
      c.update(p,true,1)
      assert.ok(c.carrying)
    }
    c.update(p,false,c.remaining-1)
    c.paused=true
    c.update(p,false,50)
    assert.equal(c.remaining,1)
    c.paused=false
    suit.control(control,1)
    assert.ok(c.timedOut&&c.failed&&!c.finished)
    assert.equal(c.goal,undefined)
    assert.equal(c.carrying,false)
    assert.equal(suit.targets.length,0)
    assert.equal(c.remaining,0)
    assert.ok(suit.dispatch(kind))
    assert.equal(suit.call!.remaining,limit)
    assert.ok(!suit.call!.ended)
  }
})

test('超时与最后一击同帧时不结算胜利，提前击落则剩余时间与成绩冻结',()=>{
  for(const wins of [false,true]){
    const {job,boss,p}=duel()
    job.elapsed+=job.remaining-.2
    for(let i=0;i<4;i++)job.hit(boss,'chest',1)
    job.update(p,true,wins?.1:.21)
    assert.equal(job.hit(boss,'chest',1),wins)
    job.update(p,true,3)
    assert.equal(job.finished,wins)
    assert.equal(job.timedOut,!wins)
    assert.equal(job.remaining>0,wins)
  }
})

function stormDuel(level:'easy'|'hard'='hard'){
  const rig=setup(),{suit,p}=rig
  assert.ok(suit.dispatch('storm',level))
  const job=suit.call!
  for(const n of [3,4]){
    assert.equal(job.targets.length,n)
    for(const mark of [...job.targets]){
      job.hit(mark,'palm',0)
      assert.equal(mark.cool,0)
      job.hit(mark,'palm',1)
    }
  }
  assert.equal(job.done,7)
  const boss=job.boss!
  Object.assign(p,{x:job.station!.x,y:job.station!.y-1,z:job.station!.z+80})
  return {...rig,job,boss}
}

test('风暴守校两档各自计时，守卫三处地标后才结算，旧任务时限不变',()=>{
  for(const mode of ['easy','hard'] as const){
    const {job,boss,p}=stormDuel(mode)
    assert.equal(job.remaining,mode==='easy'?330:120)
    assert.equal(job.scoreKey,mode==='easy'?'storm':'stormHard')
    assert.ok(job.legs.every(d=>d>=350))
    assert.equal(boss.hp,1500)
    job.hit(boss,'palm',0)
    job.hit(boss,'chest',0)
    assert.equal(boss.hp,1489)
    for(let i=0;i<10;i++)job.hit(boss,'chest',1)
    assert.equal(job.done,8)
    job.update(p,true,1)
    assert.ok(job.showResult&&job.finished&&!job.failed)
  }
  const {job,p}=stormDuel()
  job.update(p,true,120)
  assert.ok(job.timedOut&&job.failed&&!job.finished)
})

test('雷枭三形态的不同攻击均可主动避开，不闪避会吃到完整伤害',()=>{
  for(const form of [0,1,2])for(const evade of [true,false]){
    const {job,boss,p}=stormDuel()
    for(let i=0;i<[0,4,7][form];i++)job.hit(boss,'chest',1)
    const w=boss.storm!
    assert.equal(w.form,form)
    for(let i=0;i<300&&boss.stage!=='fixed';i++)job.update(p,true,.02)
    assert.equal(boss.stage,'fixed')
    assert.equal(w.attack,['lance','bolt','pulse'][form])
    if(evade){
      if(form===0)p.x+=15
      if(form===1)p.z-=14
      if(form===2)p.y+=5
    }
    for(let i=0;i<120&&!boss.vulnerable;i++)job.update(p,true,.02)
    assert.equal(boss.hull,evade?100:100-[36,44,56][form])
    assert.ok(boss.vulnerable)
  }
})

test('雷枭对蓄力做出侧闪反应，三形态加快并缩短散热，散热期同样会放诱饵',()=>{
  const {job,p,boss}=stormDuel()
  job.update(p,true,.05)
  job.update(p,true,.05,false,.66)
  assert.ok(boss.dodging)
  const w=boss.storm!
  const timing=[]
  for(const count of [0,4,3]){
    for(let i=0;i<count;i++)job.hit(boss,'chest',1)
    timing.push(w.dashSeconds+w.vent)
  }
  assert.ok(timing[0]>timing[1]&&timing[1]>timing[2])
  for(let i=0;i<300&&!boss.vulnerable;i++)job.update(p,true,.02)
  assert.ok(boss.vulnerable)
  assert.equal(Array.from({length:100},(_,n)=>job.evade(boss,()=>n/100)).filter(x=>!x).length,30)
})

test('玄隼只有进入交战距离才索敌，锁定后可以横移闪避，墙壁能阻挡光束',()=>{
  for(const avoid of ['move','wall','none']){
    const {job,boss,host,p}=duel()
    p.z+=300
    for(let i=0;i<330;i++)job.update(p,true,.05)
    assert.equal(boss.shots,0)
    p.z-=300
    for(let i=0;i<120&&boss.stage!=='fixed';i++)job.update(p,true,.05)
    assert.equal(boss.stage,'fixed')
    assert.equal(boss.hull,100)
    if(avoid==='move')p.x+=15
    if(avoid==='wall')host.world.hit=(_x,z)=>z>p.z-25&&z<p.z-24
    for(let i=0;i<21;i++)job.update(p,true,.05)
    assert.equal(boss.shots,1)
    assert.equal(boss.hull,avoid==='none'?80:100)
    assert.ok(boss.vulnerable)
    assert.equal(boss.evade(()=>0),false)
    assert.ok(job.hit(boss,'chest',1))
    assert.equal(boss.hp,405)
  }
})

test('指挥机侧闪比巡航快，触发后有冷却，半血后更容易摆脱导弹',()=>{
  const {boss,job,p}=duel()
  assert.ok(!boss.evade(()=>.5))
  job.hit(boss,'chest',1);job.hit(boss,'chest',1);job.hit(boss,'palm',1)
  assert.ok(boss.fierce)
  assert.ok(boss.evade(()=>.5))
  assert.ok(!boss.evade(()=>0))
  const {x,z}=boss
  for(let i=0;i<8;i++)job.update(p,true,.05)
  assert.ok(Math.hypot(boss.x-x,boss.z-z)>25)
  assert.ok(!boss.dodging)
  assert.ok(!boss.evade(()=>0))
})

test('击落指挥机才完成，过量伤害、延迟命中和结算后攻击无效',()=>{
  const {boss,job,p,suit}=duel()
  for(let i=0;i<4;i++)job.hit(boss,'chest',1)
  assert.equal(boss.hp,80)
  assert.ok(!job.finished)
  job.hit(boss,'missile',1,3)
  assert.equal(boss.hp,0)
  assert.ok(!job.hit(boss,'palm',1))
  assert.equal(job.done,13)
  assert.ok(job.finished&&!job.failed)
  p.grounded=true
  suit.afterDrive()
  assert.equal(suit.phase,'ready')
  job.update(p,false,6)
  assert.equal(job.settled,6)
  assert.equal(boss.hull,100)
  suit.control(control,1.1)
  assert.equal(suit.call,undefined)
})

test('被击毁后结算失败，禁用旧导弹，重新接单无残血和无效击杀',()=>{
  for(const hz of [15,60,144]){
    const {suit,boss,job}=duel()
    for(let i=0;i<hz*32&&!job.ended;i++)suit.control(control,1/hz)
    assert.equal(boss.shots,5)
    assert.equal(boss.hull,0)
    assert.ok(job.failed&&!job.finished)
    assert.equal(suit.targets.length,0)
    assert.ok(!job.hit(boss,'missile',1))
    assert.ok(suit.dispatch('intercept'))
    const next=suit.call!
    assert.equal(next.done,0)
    for(let i=0;i<12;i++)suit.strike(next.targets.find(t=>!t.cool)!)
    assert.equal(next.boss!.hull,100)
    assert.equal(next.boss!.hp,600)
  }
})
