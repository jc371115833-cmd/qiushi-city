import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,PerspectiveCamera,Vector3} from 'three'
import {FlightSuit,type FlightHost} from '../engine/flight/flightSuit'
import {reloadSeconds} from '../engine/flight/microMissiles'

function range(hit:FlightHost['world']['hit']=()=>false){
  const p={x:0,y:3,z:0,vx:0,vy:0,vz:0,yaw:0,speed:0,steer:0,lean:0,tilt:0,
    grounded:false,gliding:true,boosting:false}
  const suit=new FlightSuit({p,world:{hit,ceiling:()=>Infinity},available:()=>true,blocked:()=>false,
    groundY:()=>0,sfx(){},toast(){},send(){}})
  suit.phase='fly'
  suit.targets=[{x:0,y:4.6,z:-26,radius:.9,cool:0}]
  const rack=suit.missiles
  const camera=new PerspectiveCamera(60,16/9,.1,200),dir=new Vector3()
  camera.position.set(0,4.6,0)
  const ports=[new Group(),new Group()]
  ports.forEach((t,i)=>t.position.set(i?-.32:.32,4.65,-.2))
  const bursts:string[]=[]
  function step(dt:number){
    rack.tick(dt)
    rack.update(suit,camera,camera.getWorldDirection(dir),ports,dt,(_,__,kind)=>bursts.push(kind))
  }
  function run(t:number,hz=60){for(let i=0;i<Math.ceil(t*hz);i++)step(1/hz)}
  suit.toggleMissileAim()
  return {suit,rack,step,run,bursts,camera}
}

test('开舱后左右肩先后离架，转头不丢失已发射的锁定，一轮只计一分',()=>{
  for(const fps of [15,30,60,144]){
    const {suit,rack,run,camera,bursts}=range()
    run(.42,fps)
    assert.equal(rack.lock,1)
    suit.salvo()
    camera.rotation.y=.88
    run(.16,fps)
    assert.deepEqual(rack.rounds.map(r=>r.active),[true,false])
    assert.equal(rack.index,-1)
    run(.12,fps)
    assert.deepEqual(rack.rounds.map(r=>r.active),[true,true])
    assert.ok(rack.rounds[0].point.x>0&&rack.rounds[1].point.x<0)
    run(1,fps)
    assert.deepEqual(bursts,['beacon','beacon'])
    assert.equal(suit.hits,1)
    assert.equal(suit.shotId,0)
    assert.equal(suit.chestCooldown,0)
    suit.salvo()
    assert.equal(rack.volley,1)
    run(reloadSeconds,fps)
    suit.toggleMissileAim()
    suit.salvo()
    assert.equal(rack.volley,2)
  }
})

test('已发射的导弹随移动目标修正落点，途中有墙仍会被截停',()=>{
  for(const wall of [false,true]){
    const {suit,rack,run,step,bursts}=range((x,z)=>wall&&x>1.5&&z< -21&&z> -21.4)
    run(.45)
    assert.equal(rack.lock,1)
    suit.salvo()
    const drone=suit.targets[0]
    for(let frame=0;frame<12;frame++){
      drone.x+=1.5
      step(.1)
    }
    assert.equal(suit.hits,wall?0:1)
    if(wall)assert.deepEqual(bursts,['wall','wall'])
    else assert.ok(rack.rounds[0].point.x>=8)
  }
})

test('炮口上方有障碍时导弹被拦截，墙后靶标不会锁定，低帧率不穿墙',()=>{
  const front=range((_x,z)=>z<=-5&&z>=-5.21)
  front.run(.5,10)
  assert.equal(front.rack.index,-1)
  front.suit.salvo()
  front.run(.9,10)
  assert.deepEqual(front.bursts,['wall','wall'])
  const arch=range((_x,z,_r,y)=>y>5&&z< -4)
  arch.run(.5)
  assert.equal(arch.rack.lock,1)
  arch.suit.salvo()
  arch.run(1)
  assert.equal(arch.suit.hits,0)
  assert.deepEqual(arch.bursts,['wall','wall'])
})

test('未锁定可自由瞄准地面，卸甲清空在途弹体和排队发射，回穿不重置冷却',()=>{
  const {suit,rack,run,camera,bursts}=range()
  camera.rotation.x=-.65
  run(.5)
  assert.equal(rack.index,-1)
  suit.salvo()
  run(1)
  assert.deepEqual(bursts,['ground','ground'])
  run(2);suit.toggleMissileAim();suit.salvo();run(.16)
  assert.ok(rack.rounds[0].active)
  suit.toggle()
  assert.ok(rack.rounds.every(r=>!r.active))
  suit.salvo();suit.rearm()
  assert.equal(rack.volley,2)
  assert.ok(rack.cooldown>0)
  suit.reset()
  assert.equal(rack.cooldown,0)
  assert.equal(rack.index,-1)
})

test('展开肩舱后持续瞄准不会发射，再按 5、失焦清除和卸甲都不消耗装填',()=>{
  const {suit,rack,run}=range()
  run(4)
  assert.equal(rack.aiming,true)
  assert.equal(rack.open,1)
  assert.equal(rack.lock,1)
  assert.equal(rack.volley,0)
  assert.equal(rack.cooldown,0)
  suit.toggleMissileAim()
  run(.4)
  assert.equal(rack.open,0)
  assert.equal(rack.index,-1)
  suit.salvo()
  assert.equal(rack.volley,0)
  suit.toggleMissileAim()
  suit.cancelInput()
  assert.equal(rack.aiming,false)
  suit.toggleMissileAim()
  suit.toggle()
  assert.equal(rack.aiming,false)
  assert.equal(rack.volley,0)
  assert.equal(rack.cooldown,0)
})

test('转动镜头移开中心准星会脱锁，对准侧上方靶后重新锁定',()=>{
  const {suit,rack,run,camera}=range()
  const side={x:14,y:11,z:-19,radius:1,cool:0}
  suit.targets.push(side)
  run(.4)
  assert.equal(rack.index,0)
  assert.equal(rack.lock,1)
  camera.rotation.y=-.3
  run(.1)
  assert.equal(rack.index,-1)
  assert.equal(rack.lock,0)
  assert.equal(rack.aiming,true)
  camera.lookAt(side.x,side.y,side.z)
  run(.4)
  assert.equal(rack.index,1)
  assert.equal(rack.lock,1)
  assert.ok(Math.hypot(rack.screen.x,rack.screen.y)<1e-6)
  assert.equal(rack.volley,0)
})

test('同帧转向后按新视角中心选靶，发射后立即恢复掌心炮',()=>{
  const {suit,rack,run,camera}=range()
  const side={x:10,y:7,z:-17,radius:1,cool:0}
  suit.targets.push(side)
  run(.4)
  assert.equal(rack.index,0)
  camera.lookAt(side.x,side.y,side.z)
  suit.salvo()
  assert.equal(rack.aiming,false)
  assert.equal(rack.index,-1)
  suit.toggleMissileAim()
  assert.equal(rack.aiming,false)
  suit.mouse.press(0,50)
  assert.equal(suit.mouse.palm,true)
  assert.equal(suit.mouse.update(0,160,0,0),'palm')
  camera.rotation.y=-.4
  run(1)
  assert.equal(suit.targets[0].cool,0)
  assert.ok(side.cool>0)
  assert.equal(rack.volley,1)
  assert.equal(suit.hits,1)
})

test('自由瞄准按点击时的射线落点发射，转动镜头不会让第二枚弹改向',()=>{
  const {suit,rack,run,camera}=range()
  run(.4)
  camera.lookAt(12,10,-16)
  suit.salvo()
  camera.rotation.y=1
  run(.3)
  assert.ok(rack.rounds[0].end.x>50)
  assert.ok(rack.rounds[0].end.y>10)
  assert.ok(rack.rounds[0].end.equals(rack.rounds[1].end))
  assert.equal(suit.hits,0)
})

test('雷枭被锁定时，双弹共享一次 30% 判定，散热也能放出诱饵',()=>{
  for(const roll of [.2999,.3]){
    const {suit,rack,run,bursts}=range()
    assert.ok(suit.dispatch('storm'))
    suit.power=1
    for(let i=0;i<7;i++)suit.strike(suit.targets.find(t=>!t.cool)!,'palm')
    const b=suit.call!.boss!
    Object.assign(b,{x:0,y:4.6,z:-62,stage:'vent'})
    let rolls=0
    const evade=b.evade.bind(b)
    b.evade=()=>evade(()=>{rolls++;return roll})
    suit.toggleMissileAim()
    run(.5)
    assert.equal(rack.lock,1)
    suit.salvo()
    run(1.9)
    assert.equal(rolls,1)
    assert.equal(b.hp,roll<.3?1327:1500)
    assert.equal(bursts.length,roll<.3?2:0)
  }
})

test('玄隼被完全锁定后按整轮判定一次，甩脱时两枚都落空，追踪命中也只扣一次',()=>{
  for(const evades of [false,true]){
    const {suit,rack,run,camera,bursts}=range()
    assert.ok(suit.dispatch('intercept'))
    for(let i=0;i<12;i++)suit.strike(suit.targets.find(t=>!t.cool)!)
    const b=suit.call!.boss!
    Object.assign(b,{x:0,y:4.6,z:-62})
    let rolls=0
    const evade=b.evade.bind(b)
    b.evade=()=>{rolls++;return evade(()=>evades?.1:.9)}
    suit.toggleMissileAim()
    run(.5)
    assert.equal(rack.lock,1)
    suit.salvo()
    camera.rotation.y=-.9
    b.x=22
    run(1.9)
    assert.equal(rolls,1)
    assert.equal(b.hp,evades?600:500)
    assert.equal(bursts.length,evades?0:2)
    assert.equal(suit.hits,evades?12:13)
    for(const r of rack.rounds)assert.equal(r.end.x,evades?0:22)
  }
})
