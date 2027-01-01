import {FlightSuit} from '../../../engine/flight/flightSuit'
import {flightHost} from '../src/simulation/flightSuit'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Game} from '../src/game'
import {neutral,type Controls} from '../src/state'
import {Campus} from '../src/world/campus'
import {medical,entryU} from '../src/world/buildings/clinic'
import {groundY} from '../src/world/relief'

const world=new Campus()
test('玉泉巡检区跨格探到图书馆顶层，越过楼顶或退远后恢复净空',()=>{
  assert.equal(world.hit(13,-545,9,43.095,18)?.tag,'图书馆顶层')
  assert.equal(world.hit(13,-547,9,43.095,18),null)
  assert.equal(world.hit(13,-545,9,100,18),null)
})

function advance(g:Game,seconds:number,keys:Partial<Controls>={},hz=60){
  for(let i=0;i<Math.round(seconds*hz);i++)g.tick(1/hz,{...neutral(),...keys})
}
function equippedGame(){
  const g=new Game(world)
  return Object.assign(g,{suit:new FlightSuit(flightHost(g))})
}
function equip(g:ReturnType<typeof equippedGame>){
  g.suit.toggle()
  assert.equal(g.suit.phase,'equip')
  advance(g,1.55)
  assert.equal(g.suit.phase,'ready')
  assert.equal(g.suit.fit,1)
}

test('8 assembles on foot, queues launch, then sheds the suit and lands on foot without G',()=>{
  const g=equippedGame(),{p,suit}=g
  const {x,z,y}=p
  g.suit.toggle()
  advance(g,.55,{forward:1})
  assert.equal(suit.phase,'equip')
  assert.ok(suit.fit>0&&suit.fit<1&&p.grounded)
  assert.deepEqual([p.x,p.z],[x,z])
  assert.equal(g.action(),null)
  g.toggleRide()
  assert.equal(p.ride,null)
  suit.toggle()
  advance(g,1.1)
  assert.equal(suit.phase,'takeoff')
  assert.ok(suit.airborne&&p.gliding&&!p.grounded&&p.y>y)
  advance(g,1.8)
  assert.equal(suit.phase,'fly')
  assert.ok(p.y>y+8)
  suit.toggle()
  assert.equal(suit.phase,'shed')
  advance(g,.24)
  assert.ok(suit.airborne&&suit.fit>0&&suit.fit<1)
  advance(g,.35)
  assert.equal(suit.phase,'fall')
  assert.ok(!p.grounded&&p.vy<0&&suit.airborne)
  assert.equal(suit.fit,0)
  for(let i=0;i<180&&!p.grounded;i++)g.tick(1/60,neutral())
  assert.ok(p.grounded&&!p.gliding&&!p.boosting)
  assert.equal(suit.phase,'off')
  assert.equal(g.journal.jumps,0)
  assert.equal(suit.targets.length,0)
  assert.equal(suit.fit,0)
  assert.ok(Math.abs(p.y-y)<.02)
  assert.equal(g.action()?.kind,'car')
  advance(g,.4,{forward:1})
  assert.ok(p.z<z-.5)
  g.tick(1/60,{...neutral(),jump:true})
  assert.ok(!p.grounded&&p.vy>0&&!p.gliding)
})

test('G reverses an incomplete removal at its current coverage even during takeoff',()=>{
  const g=equippedGame(),{p,suit}=g
  equip(g)
  suit.toggle()
  advance(g,.48)
  assert.equal(suit.phase,'takeoff')
  suit.toggle()
  advance(g,.2)
  const fit=suit.fit
  assert.ok(fit>0&&fit<1)
  g.toggleWings()
  assert.equal(suit.phase,'refit')
  assert.equal(suit.fit,fit)
  advance(g,.1)
  assert.ok(suit.fit>fit&&suit.fit<1)
  const progress=suit.fit
  g.toggleWings()
  assert.equal(suit.fit,progress)
  advance(g,1.7)
  assert.equal(suit.phase,'fly')
  assert.ok(!p.grounded&&suit.airborne&&suit.fit===1)
})

test('G catches a free fall, holds the recall position and relaunches once at multiple frame rates',()=>{
  for(const hz of [24,60,120]){
    const g=equippedGame(),{p,suit}=g
    equip(g)
    suit.white=true
    const targets=suit.targets
    suit.toggle()
    advance(g,1.4,{},hz)
    advance(g,.35,{forward:1,fast:true},hz)
    assert.ok(p.speed>15)
    const z0=p.z
    suit.toggle()
    advance(g,.65,{aim:true,chest:true},hz)
    assert.equal(suit.phase,'fall')
    assert.ok(p.z<z0&&p.vy< -5&&!p.boosting)
    assert.equal(suit.charge,0)
    suit.toggle()
    assert.equal(suit.phase,'fall')
    const {x,y,z}=p
    g.toggleWings()
    assert.equal(suit.phase,'refit')
    assert.equal(suit.fit,0)
    let previous=0,ignitions=0
    for(let i=0;i<2*hz;i++){
      const wasRefitting=suit.recovering
      g.tick(1/hz,neutral())
      assert.ok(suit.airborne&&!p.grounded&&suit.fit>=previous)
      previous=suit.fit
      if(wasRefitting&&!suit.recovering){
        assert.equal(suit.phase,'takeoff')
        assert.ok(p.vy>0)
        ignitions++
      }
    }
    assert.equal(ignitions,1)
    assert.equal(suit.phase,'fly')
    assert.deepEqual([p.x,p.z],[x,z])
    assert.ok(p.y>y+6&&suit.white)
    assert.equal(suit.fit,1)
    assert.equal(suit.targets,targets)
    assert.equal(suit.shotId,0)
    g.toggleWings()
    assert.equal(suit.phase,'fly')
  }
})

test('a late G above the ground arrests terminal velocity even on a long frame',()=>{
  for(const hz of [10,30,60,120]){
    const g=equippedGame(),{p,suit}=g
    equip(g)
    suit.toggle()
    advance(g,1.4)
    suit.toggle()
    advance(g,.7)
    const floor=p.y-suit.height
    // The next unbraked tick would cross the surface even at 120 Hz.
    suit.height=.15
    p.y=floor+suit.height
    p.vy=-24
    g.toggleWings()
    for(let i=0;i<hz;i++){
      g.tick(1/hz,neutral())
      assert.ok(!p.grounded&&p.y>floor&&suit.airborne)
    }
    assert.equal(suit.phase,'takeoff')
    assert.ok(p.y>floor+4&&p.vy>0)
    advance(g,.6,{},hz)
    assert.equal(suit.phase,'fly')
  }
})

test('holding X keeps armour on during the descent and preserves the landing pose and ground release',()=>{
  const g=equippedGame(),{p,suit}=g
  equip(g)
  suit.toggle()
  advance(g,1.6)
  let bend=0
  for(let i=0;i<240&&suit.phase!=='release';i++){
    g.tick(1/60,{...neutral(),look:true})
    assert.equal(suit.fit,1)
    if(p.grounded)bend=Math.max(bend,suit.landing)
  }
  assert.ok(bend>.94&&p.grounded&&!p.gliding&&!p.boosting)
  assert.equal(suit.phase,'release')
  advance(g,1.1)
  assert.equal(suit.phase,'off')
})

test('cinematic suit closes over 4.8s, skip launches only once, and the chosen finish survives release',()=>{
  const g=equippedGame(),{suit}=g
  suit.cinematic=true
  assert.equal(suit.white,false)
  suit.toggle()
  advance(g,2.4)
  assert.equal(suit.phase,'equip')
  assert.ok(Math.abs(suit.fit-.5)<.01)
  advance(g,2.45)
  assert.equal(suit.phase,'ready')
  assert.equal(suit.targets.length,4)
  suit.white=true
  suit.unequip()
  advance(g,1)
  assert.equal(suit.phase,'off')
  assert.equal(suit.white,true)
  suit.toggle()
  advance(g,.3)
  suit.toggle()
  advance(g,.1)
  assert.equal(suit.phase,'takeoff')
  assert.equal(suit.targets.length,4)
  assert.ok(suit.airborne)
})

test('Space launches, WASD follows the camera, Shift accelerates, Space/X change altitude and idle hovers',()=>{
  for(const hz of [30,60]){
    const g=equippedGame(),{p,suit}=g
    equip(g)
    g.tick(1/hz,{...neutral(),jump:true,brake:true})
    advance(g,2,{},hz)
    assert.equal(suit.phase,'fly')
    const {x,y,z}=p
    advance(g,.6,{},hz)
    assert.ok(Math.hypot(p.x-x,p.y-y,p.z-z)<.01)
    advance(g,.8,{brake:true},hz)
    assert.ok(p.y>y+5)
    advance(g,.8,{look:true},hz)
    assert.ok(p.y<y+2&&p.vy< -6)
    advance(g,.5,{forward:1,x:1},hz)
    assert.ok(p.x>x+2&&p.z<z-2&&p.speed>23&&p.speed<=25)
    advance(g,.7,{forward:-1,x:-1,fast:true},hz)
    assert.ok(p.vx<0&&p.vz>0&&p.boosting&&p.speed>80&&p.speed<=300/3.6)
    advance(g,.7,{yaw:Math.PI/2,forward:1},hz)
    assert.ok(p.vx>12&&Math.abs(p.vz)<1.5&&!p.boosting)
    advance(g,1.2,{},hz)
    assert.ok(p.speed<.01&&Math.abs(p.vy)<.01&&suit.airborne)
  }
})

test('W cruises at 90 km/h, Shift reaches 300 km/h by measured displacement and eases back to cruise',()=>{
  for(const hz of [24,60,120]){
    const g=equippedGame(),{suit,p}=g
    equip(g)
    suit.toggle()
    advance(g,4,{brake:true,fast:true},hz)
    assert.ok(p.y>50&&suit.airborne)
    advance(g,1.5,{forward:1},hz)
    assert.equal(Math.round(p.speed*3.6),90)
    advance(g,1.5,{forward:1,fast:true},hz)
    const {z}=p
    advance(g,1,{forward:1,fast:true},hz)
    assert.ok(Math.abs((z-p.z)*3.6-300)<.01)
    assert.equal(Math.round(p.speed*3.6),300)
    g.tick(1/hz,{...neutral(),forward:1})
    assert.ok(!p.boosting&&p.speed>25&&p.speed<300/3.6)
    advance(g,1.5,{forward:1},hz)
    assert.equal(Math.round(p.speed*3.6),90)
  }
})

test('the clinic porch blocks takeoff, the wall stops boosted flight, and the canopy supports landing',()=>{
  const g=equippedGame(),{p,suit}=g
  g.travel(medical.spot(entryU,1.41))
  equip(g)
  suit.toggle()
  assert.equal(suit.phase,'ready')
  assert.ok(p.grounded&&!p.gliding)
  g.toggleWings()
  advance(g,1)
  assert.ok(!suit.active&&!p.gliding)
  g.travel(medical.spot(entryU,9))
  equip(g)
  suit.toggle()
  advance(g,2)
  // Enter the last approach at full speed, enough to cross the wall in two long frames.
  p.vz=-300/3.6
  advance(g,.2,{forward:1,fast:true},10)
  const distance=medical.toLocal(p.x,p.z).d
  assert.ok(distance>=.32&&distance<.4)
  assert.equal(world.hit(p.x,p.z,.32,p.y,1.77),null)
  const deck=world.roof(p.x,p.z,p.y)
  assert.ok(deck>groundY(p.x,p.z)+3)
  suit.toggle()
  advance(g,3.2)
  assert.ok(!suit.active&&p.grounded&&!p.gliding)
  assert.ok(Math.abs(p.y-deck)<.02)
  assert.equal(g.journal.jumps,0)
})

test('Q charges and fires once on release, respects cooldown, and does not charge a football kick',()=>{
  const g=equippedGame(),s=g.suit
  equip(g)
  advance(g,.93,{aim:true})
  assert.equal(s.charge,1)
  assert.equal(s.shotId,0)
  assert.equal(g.park.charge,0)
  const release={...neutral(),release:true}
  g.tick(1/60,release)
  assert.equal(s.shotId,1)
  assert.equal(s.power,1)
  assert.equal(s.charge,0)
  g.tick(1/60,release)
  assert.equal(s.shotId,1)
  const target=s.targets[0]
  s.strike(target)
  s.strike(target)
  assert.equal(s.hits,1)
  assert.ok(target.cool>0&&s.hit>0)
  s.toggle()
  advance(g,2.6)
  assert.equal(target.cool,0)
  advance(g,.25,{aim:true})
  g.tick(1/60,release)
  assert.equal(s.shotId,2)
  assert.ok(s.power>0&&s.power<.5)
  advance(g,.3,{aim:true})
  s.cancelInput()
  advance(g,.3)
  assert.equal(s.shotId,2)
  assert.equal(s.charge,0)
  g.rescue()
  assert.ok(!s.active&&!g.p.gliding&&g.p.grounded)
})

test('右键短点保持胸炮蓄能，空手移动瞄准，再点只发射一次',()=>{
  const g=equippedGame(),s=g.suit,m=s.mouse
  equip(g)
  m.press(2,10)
  assert.equal(m.update(0,85,0,0),undefined)
  assert.equal(m.latched,true)
  assert.equal(m.update(0,110,390,-70),undefined)
  advance(g,1.4,{yaw:.6})
  assert.equal(s.charge,1)
  assert.equal(s.shotId,0)
  m.press(2,1510)
  assert.equal(m.update(0,1560,0,0),'chest')
  advance(g,.2,{chestRelease:true})
  assert.equal(s.shotWeapon,'chest')
  assert.equal(s.shotId,1)
  assert.equal(s.power,1)
  assert.equal(m.chest,false)
})

test('中键、右键长按和右键拖动松开即开炮，左键仍发射掌心炮',()=>{
  for(const [button,ms,travel] of [[1,90,0],[2,610,0],[2,140,80],[0,100,0]]){
    const g=equippedGame(),s=g.suit,m=s.mouse
    equip(g)
    m.press(button,0)
    const mask=button===0?1:button===1?4:2
    assert.equal(m.update(mask,40,travel,0),undefined)
    advance(g,ms/1000)
    const trigger=button===0?'palm':'chest'
    assert.equal(m.update(0,ms,0,0),trigger)
    advance(g,.1)
    assert.equal(s.shotWeapon,trigger)
    assert.equal(s.shotId,1)
    assert.equal(m.latched,false)
  }
})

test('胸炮点按后切换到数字键可以松开发射，暂停或卸甲会清空蓄能',()=>{
  for(const action of ['cancel','unequip','key']){
    const g=equippedGame(),s=g.suit,m=s.mouse
    equip(g)
    m.press(2,0)
    m.update(0,80,0,0)
    advance(g,.4)
    assert.ok(s.charge>0)
    if(action==='cancel')s.cancelInput()
    else if(action==='unequip')s.unequip()
    else advance(g,.2,{chest:true})
    advance(g,.1)
    assert.equal(s.shotId,action==='key'?1:0)
    assert.equal(m.chest,false)
    assert.equal(s.charge,0)
  }
})

test('the chest pulse owns its charge, fires on release and cools down independently of the palm',()=>{
  const g=equippedGame(),s=g.suit
  equip(g)
  advance(g,.6,{chest:true})
  assert.ok(s.charge>.45&&s.charge<.5)
  advance(g,.7,{chest:true,aim:true})
  assert.equal(s.weapon,'chest')
  assert.equal(s.charge,1)
  assert.equal(s.shotId,0)
  g.tick(1/60,{...neutral(),chestRelease:true,release:true})
  assert.equal(s.shotWeapon,'chest')
  assert.equal(s.power,1)
  assert.equal(s.shotId,1)
  assert.equal(s.chestCooldown,2.4)
  assert.equal(g.park.charge,0)
  advance(g,.4,{chest:true})
  assert.ok(s.shot>0)
  assert.equal(s.charge,0)
  advance(g,.3,{chest:true})
  g.tick(1/60,{...neutral(),chestRelease:true})
  assert.equal(s.shotId,1)
  advance(g,.3,{aim:true})
  g.tick(1/60,{...neutral(),release:true})
  assert.equal(s.shotId,2)
  assert.equal(s.shotWeapon,'palm')
  assert.ok(s.power>.3&&s.power<.4&&s.chestCooldown>0)
  advance(g,1.6)
  assert.equal(s.chestCooldown,0)
  advance(g,.4,{aim:true})
  advance(g,.1,{aim:true,chest:true})
  g.tick(1/60,{...neutral(),release:true,chestRelease:true})
  assert.equal(s.shotWeapon,'palm')
  assert.equal(s.shotId,3)
  assert.equal(s.chestCooldown,0)
})

test('airborne touch charging can be cancelled, fired once, and cleared by landing',()=>{
  const g=equippedGame(),s=g.suit
  equip(g)
  s.toggle()
  advance(g,1.6)
  assert.equal(s.phase,'fly')
  s.chestFire=true
  advance(g,.5)
  assert.ok(s.charge>0)
  s.cancelInput()
  advance(g,.3)
  assert.equal(s.shotId,0)
  assert.equal(s.charge,0)
  assert.equal(s.chestFire,false)
  s.chestFire=true
  advance(g,.5)
  s.chestFire=false
  advance(g,.3)
  assert.equal(s.shotId,1)
  assert.equal(s.shotWeapon,'chest')
  assert.ok(s.power>.39&&s.power<.41)
  advance(g,2.3)
  advance(g,.4,{chest:true})
  s.toggle()
  g.tick(1/60,{...neutral(),chestRelease:true})
  assert.equal(s.shotId,1)
  advance(g,4)
  assert.equal(s.phase,'off')
  assert.equal(s.charge,0)
  assert.equal(s.chestCooldown,0)
})

test('aim uses the nearest available crosshair beacon, resolves once per shot and gives the chest longer reach',()=>{
  const g=equippedGame(),s=g.suit
  equip(g)
  const camera={x:g.p.x,y:g.p.y+3,z:g.p.z},dir={x:0,y:1,z:0}
  const muzzle={...camera,x:camera.x+.45}
  const beacon=(d:number)=>({...camera,y:camera.y+d,radius:1,cool:0})
  const near=beacon(10),far=beacon(150)
  near.x+=.4
  s.targets=[far,beacon(23),near]
  g.tick(1/60,{...neutral(),release:true})
  const impacts=()=>g.events.filter(e=>e.type==='sfx'&&e.name==='impact').length
  const hit=s.resolveShot(muzzle,camera,dir)
  assert.equal(hit.kind,'beacon')
  assert.equal(hit.x,near.x)
  assert.equal(hit.y,near.y)
  assert.ok(Math.abs(hit.travel-Math.hypot(10,.05))<1e-6)
  assert.equal(s.resolveShot(muzzle,camera,dir),hit)
  assert.equal(impacts(),1)
  assert.equal(s.hits,1)
  assert.ok(near.cool>0)
  s.targets=[far,near]
  advance(g,.25)
  g.tick(1/60,{...neutral(),release:true})
  const before=impacts()
  const miss=s.resolveShot(camera,camera,dir)
  assert.equal(impacts(),before)
  assert.equal(miss.kind,'miss')
  assert.equal(miss.travel,130)
  assert.equal(s.hits,1)
  advance(g,.4,{chest:true})
  g.tick(1/60,{...neutral(),chestRelease:true})
  const distant=s.resolveShot(camera,camera,dir)
  assert.equal(distant.kind,'beacon')
  assert.equal(distant.travel,150)
  assert.equal(s.hits,2)
})

test('palm impacts stop at ground level and the clinic wall occludes a chest shot without awarding a hit',()=>{
  const g=equippedGame(),s=g.suit
  equip(g)
  const start={x:g.p.x,y:g.p.y+1.4,z:g.p.z}
  g.tick(1/60,{...neutral(),release:true})
  const ground=s.resolveShot(start,start,{x:0,y:-1,z:0})
  assert.equal(ground.kind,'ground')
  assert.ok(Math.abs(ground.y-groundY(start.x,start.z))<.04)
  const front=medical.spot(entryU,9),behind=medical.spot(entryU,-10)
  const y=groundY(front.x,front.z)+9
  const origin={x:front.x,y,z:front.z}
  const b={x:behind.x,y,z:behind.z,radius:1,cool:0}
  s.targets=[b]
  advance(g,.5,{chest:true})
  g.tick(1/60,{...neutral(),chestRelease:true})
  const wall=s.resolveShot(origin,origin,{x:(b.x-origin.x)/19,y:0,z:(b.z-origin.z)/19})
  assert.equal(wall.kind,'wall')
  assert.ok(wall.travel>8.8&&wall.travel<9.1)
  assert.ok(Math.abs(medical.toLocal(wall.x,wall.z).d)<.1)
  assert.equal(s.hits,0)
  assert.equal(b.cool,0)
})

test('8 stays disabled while riding, jumping, wanted, on a mission or in a locked activity',()=>{
  const g=equippedGame()
  function blocked(){
    assert.equal(g.suit.available,false)
    g.suit.toggle()
    assert.equal(g.suit.phase,'off')
  }
  g.toggleRide()
  assert.ok(g.p.ride)
  blocked()
  g.toggleRide()
  g.tick(1/60,{...neutral(),jump:true})
  assert.ok(!g.p.grounded)
  blocked()
  advance(g,1.5)
  g.heat=100
  assert.ok(g.heatLevel>0)
  blocked()
  for(const id of ['cats','football'] as const){
    assert.ok(g.start(id))
    assert.ok(g.active&&g.p.grounded&&!g.p.ride)
    assert.equal(g.lockedIn,id==='football')
    blocked()
    assert.equal(g.active.job.id,id)
  }
})
