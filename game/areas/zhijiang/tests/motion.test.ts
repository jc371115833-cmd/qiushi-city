import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {FixedClock,SIM_STEP as dt} from '../../../engine/timing'
import {WALK,walkStep} from '../../../engine/physics/walking'
import {driveWheels,personalSpec} from '../../../engine/physics/wheels'
import {createFlightSpace} from '../../../engine/flight/roamingSpace'
import {FlightCall} from '../../../engine/flight/flightCall'
import {sitesFor} from '../../../engine/flight/flightRoute'
import {mountainAirspace} from '../src/flight'
import {bounds,consoleDesk,dist,galleryRails,passable,track,places,clock,gallery} from '../src/campus'
import {Game} from '../src/game'
import {restore} from '../src/journal'
import {mountainLight} from '../src/lighting'
import {staff} from '../src/gazette'
import {grove} from '../src/grove'

const play=()=>new Game(restore(null))
const walk={forward:1,right:0,run:false}
const dash={...walk,run:true}
const idle={...walk,forward:0}
const close=(value:number,target:number)=>assert.ok(Math.abs(value-target)<1e-7,value+' ≠ '+target)

test('之江就地取板复用现有车辆，附近多辆时骑最近的可达车辆',()=>{
  const g=play()
  g.travel('gate')
  const count=g.bikes.length,{x,z}=g
  assert.equal(g.nearBike,-1)
  assert.equal(g.ride(),'bike')
  assert.equal(g.rideKind,'board')
  assert.deepEqual([g.x,g.z,g.bikes.length],[x,z,count])
  assert.equal(g.ride(),'foot')
  Object.assign(g.bikes[0],{x:g.x+2,z:g.z})
  Object.assign(g.bikes[1],{x:g.x+.4,z:g.z})
  assert.equal(g.ride(),'bike')
  assert.equal(g.riding,1)
  assert.equal(g.ride('board'),false)
  assert.equal(g.ride(),'foot')
  assert.equal(g.ride('bike'),'bike')
  assert.equal(g.rideKind,'bike')
})

test('凌霄机甲在山地按实际地面高度起飞，保护钟楼和桥廊的通道与顶盖',()=>{
  const terrain=mountainAirspace(),sky=createFlightSpace(terrain)
  for(const {x,z,name} of places){
    const floor=sky.groundY(x,z)
    assert.ok(terrain.permitted(x,z)&&terrain.airspace(x,z),name)
    assert.equal(sky.ceiling(x,z,floor+1.6,floor+5),Infinity,name)
  }
  for(const {x,z} of [clock,gallery]){
    const y=sky.groundY(x,z)
    assert.ok(!sky.hit(x,z,.2,y))
    assert.ok(sky.ceiling(x,z,y+1.6,y+5)<y+5)
  }
  assert.ok(!terrain.airspace(82,450))
})

test('下红房原地转身仍可接净空行动，优先保留当前朝向的可用路线',()=>{
  const world=createFlightSpace(mountainAirspace())
  const {x,z}=places.find(p=>p.id==='lower')!
  const host={
    p:{x,z,y:world.groundY(x,z),yaw:0,vx:0,vy:0,vz:0,speed:0,steer:0,lean:0,tilt:0,
      grounded:true,gliding:false,boosting:false},
    world,landmarks:places,groundY:world.groundY,supportsSite:world.supportsSite,
    available:()=>true,blocked:()=>false,sfx(){},send(){},toast(){},
  }
  // At 75° the preferred path runs out of sites. At 64° a quarter turn
  // alone also runs out. The original 25° travel view already works.
  for(const degrees of [25,75,64]){
    const yaw=degrees*Math.PI/180
    const call=FlightCall.plan(host,'intercept',yaw)
    assert.ok(call, String(degrees))
    assert.equal(call.sites.length,4)
    const preferred=sitesFor(host,'intercept',yaw)
    if(preferred)assert.deepEqual(call.sites,preferred)
    for(const [i,site] of call.sites.entries()){
      assert.ok(world.supportsSite(site.x,site.z))
      assert.ok(call.legs[i]>=225&&call.legs[i]<=900)
      assert.ok(call.sites.slice(0,i).every(other=>dist(site,other)>=220))
    }
  }
})

test('草坪行人应答、受击后回到原路，飞踢沿地面前进',()=>{
  for(const kind of ['wave','punch','kick'] as const){
    const g=play()
    g.step(dt,idle)
    const student=g.classmates.visible.find(p=>p.position.x===52)!
    const start=g.x=student.position.x-(kind==='kick'?1.9:.85)
    g.z=student.position.z;g.yaw=Math.PI/2
    assert.ok(g.perform(kind))
    assert.equal(g.interaction.action?.target,student)
    if(kind!=='wave')assert.ok(!g.jump())
    for(let t=0;t<.55;t+=dt)g.step(dt,idle)
    assert.equal(student.action?.kind,kind==='wave'?'wave':'fall')
    const distance=student.distance
    assert.ok(distance>0)
    g.step(dt,idle)
    close(student.distance,distance)
    if(kind!=='wave')assert.ok(student.position.x>52)
    if(kind==='kick')assert.ok(g.x>start&&passable(g.x,g.z))
    else close(g.x,start)
    for(let t=0;t<4.5;t+=dt)g.step(dt,idle)
    assert.equal(g.interaction.action,null)
    assert.equal(student.action,undefined)
    assert.ok(student.distance>distance)
    close(student.position.x,52)
    assert.ok(student.position.z<g.z)
  }
})

test('跑者应答后继续沿跑道前进，换景、上下车与航拍不遗留攻击动作',()=>{
  const g=play()
  g.x=track.x;g.z=track.z;g.yaw=0
  g.step(dt,idle)
  const person=g.classmates.visible.find(p=>p.runner)!
  g.x=person.position.x;g.z=person.position.z+2
  assert.ok(g.perform('wave'))
  for(let t=0;t<.4;t+=dt)g.step(dt,idle)
  assert.equal(person.action?.kind,'wave')
  const at=person.distance
  for(let t=0;t<2;t+=dt)g.step(dt,idle)
  assert.ok(person.distance>at)
  assert.ok(g.perform('kick'))
  g.travel('market',true)
  assert.equal(g.interaction.action,null)
  assert.ok(g.enter()&&!g.perform('kick')&&g.changeFloor()&&!g.perform('wave')&&g.approach())
  assert.ok(g.enter()&&g.perform('punch'))
  g.view=3
  assert.equal(g.interaction.action,null)
  assert.ok(!g.perform('wave'))
  g.startRace()
  assert.ok(g.onBike&&!g.perform('punch'))
  g.startTour()
  assert.ok(!g.perform('kick'))
})

test('钟楼平台斜向步行、起跑与松手使用统一加速曲线，转屏清空残余速度',()=>{
  const g=play()
  let {x,z}=g,vx=0,vz=0
  for(const input of [walk,{...walk,right:.7},dash,idle]){
    for(let i=0;i<12;i++){
      const next=walkStep(vx,vz,input.right,input.forward,g.yaw,input.run,false,dt)
      vx=next.vx;vz=next.vz
      x+=vx*dt;z+=vz*dt
      g.step(dt,input)
      close(g.speed,next.speed);close(g.x,x);close(g.z,z)
    }
  }
  g.clearStride()
  g.step(dt,idle)
  close(g.x,x);close(g.z,z)
  assert.equal(g.speed,0)
})

test('月轮山阶梯上坡减速、下坡提速，室内仍限速且负一层不采到山坡',()=>{
  const g=play()
  for(const yaw of [0,Math.PI]){
    g.travel('clock')
    Object.assign(g,{x:82,z:162,yaw})
    for(let i=0;i<72;i++)g.step(dt,walk)
    assert.ok(yaw?g.speed>WALK.speed:g.speed<WALK.speed)
  }
  g.travel('market',true)
  assert.ok(g.enter()&&g.changeFloor())
  const floor=g.height
  assert.equal(g.jump(),false)
  for(let i=0;i<23;i++){
    g.step(dt,dash)
    assert.ok(g.speed<=3)
    assert.equal(g.height,floor)
  }
  assert.ok(g.speed>2.5)
})

test('共享起跳、落地恢复、进门与上车互斥，切换场景不残留腾空高度',()=>{
  const g=play()
  assert.ok(g.jump())
  assert.ok(g.leap.airborne)
  assert.equal(g.ride(),false)
  assert.equal(g.mark(),false)
  let peak=0
  for(let i=0;i<60&&g.leap.airborne;i++){
    g.step(dt,idle)
    peak=Math.max(peak,g.lift)
  }
  assert.ok(peak>1.1&&peak<1.13)
  assert.equal(g.jump(),false)
  for(let i=0;i<WALK.settle/dt;i++)g.step(dt,idle)
  assert.ok(g.jump())
  g.step(dt,dash)
  g.travel('library',true)
  assert.ok(g.enter()&&g.leap.ready)
  assert.equal(g.lift,0)
  assert.equal(g.speed,0)
})

test('单车和小电驴跟随统一转向与雨天抓地，按住刹车优先于冲刺，帧率不影响轨迹',()=>{
  for(const index of [0,1])for(const wet of [false,true]){
    for(const fps of [10,30,60,144]){
      const g=play(),clock=new FixedClock()
      // Compare both vehicles on the same flat ground at the bell tower.
      Object.assign(g.bikes[index],{x:g.x,z:g.z})
      assert.equal(g.ride(),'bike')
      assert.equal(g.rideKind,index===0?'bike':'scooter')
      const state={...g.cycle,yaw:g.yaw}
      let {x,z}=g
      let count=0
      for(let i=0;i<fps;i++)clock.advance(1/fps,step=>{
        const brake=count++>=36
        driveWheels(state,{x:.22,forward:1,fast:true,brake},dt,personalSpec(g.rideKind),g.rideKind,true,()=>0,1,wet)
        x+=state.vx*step;z+=state.vz*step
        g.step(step,{...dash,brake,right:.22},wet)
        close(g.x,x);close(g.z,z);close(g.yaw,state.yaw);close(g.speed,state.speed)
        assert.equal(g.cycle.boosting,!brake)
        assert.equal(g.cycle.braking,brake)
      })
      assert.equal(count,60)
      assert.ok(g.cycle.boost<100&&g.steer<0)
      assert.equal(g.ride(),'foot')
      assert.equal(g.speed,0)
      assert.ok(!g.cycle.braking&&!g.cycle.sliding&&!g.cycle.vx&&!g.cycle.vz&&!g.steer)
    }
  }
})

test('之江长板按住空格只跳一次，落地才可下板，开赛切回零号单车',()=>{
  const g=play()
  assert.ok(g.borrow(2))
  assert.equal(g.rideKind,'board')
  for(let i=0;i<10;i++)g.step(dt,{...idle,brake:true})
  assert.ok(g.lift>0&&!g.cycle.grounded)
  assert.equal(g.ride(),false)
  for(let i=0;i<50;i++)g.step(dt,{...idle,brake:true})
  assert.equal(g.lift,0)
  assert.equal(g.ride(),'foot')
  assert.ok(g.borrow(2))
  g.step(dt,{...idle,brake:true})
  assert.ok(g.lift>0)
  g.view=3
  assert.equal(g.lift,0)
  g.startRace()
  assert.equal(g.rideKind,'bike')
  assert.equal(g.riding,0)
  assert.ok(g.cycle.grounded)
})

test('碰撞不穿过山路边界，重新开赛复位冲刺与车速，观光车接管后可以按住刹车',()=>{
  const g=play()
  g.startRace()
  for(let i=0;i<180;i++)g.step(dt,dash)
  assert.equal(g.speed,0)
  assert.ok(g.z>191&&g.z<193&&g.cycle.boost<100)
  g.startRace()
  assert.equal(g.cycle.boost,100)
  assert.equal(g.elapsed,0)
  g.startTour()
  for(let i=0;i<30;i++)g.step(dt,idle)
  assert.ok(g.tour?.automatic&&g.speed>0)
  for(let i=0;i<45;i++)g.step(dt,{...dash,brake:true})
  assert.equal(g.tour?.automatic,false)
  assert.equal(g.speed,0)
})

test('钟楼沿同一太阳轨迹逐渐入夜，写生和室内光照结束后还原之江星空',()=>{
  const scene=new T.Scene()
  const maps={skies:[new T.Texture(),new T.Texture(),new T.Texture()]}
  const art={maps,glass:new T.MeshLambertMaterial(),lit:new T.MeshLambertMaterial(),lantern:new T.MeshLambertMaterial()}
  const lighting=mountainLight(scene,art,true,true,1536)
  assert.equal(scene.fog,lighting.fog)
  const sun=scene.getObjectByProperty('type','DirectionalLight') as T.DirectionalLight
  assert.equal(sun.shadow.mapSize.x,1536)
  const focus={x:82,z:93}
  const hour=(h:number,inside=false)=>lighting.update(h,inside,'sun',focus)
  hour(10)
  assert.equal(scene.background,maps.skies[0])
  const morning=sun.position.clone()
  hour(15)
  assert.ok(sun.position.x<morning.x)
  const daylight=sun.intensity
  lighting.update(15,false,'rain',focus)
  assert.ok(sun.intensity<daylight)
  const dusk=hour(18)
  assert.ok(dusk.night>0&&dusk.dusk>0)
  const lantern=art.lantern.emissive.clone()
  hour(21)
  assert.equal(scene.background,maps.skies[2])
  assert.ok(art.lantern.emissive.g>lantern.g)
  const evening=sun.position.clone()
  hour(21,true)
  assert.equal(sun.intensity,0)
  hour(10)
  assert.equal(scene.background,maps.skies[0])
  hour(21)
  assert.equal(scene.background,maps.skies[2])
  assert.ok(sun.position.equals(evening))
  close(sun.position.distanceTo(sun.target.position),104)
  const density=lighting.fog.density
  lighting.update(21,false,'sun',focus,330)
  close(lighting.fog.density,density/2)
  lighting.update(21,false,'sun',focus,0,0)
  // placeSun snaps the focus to the light's shadow texel grid.
  const texel=(sun.shadow.camera.right-sun.shadow.camera.left)/sun.shadow.mapSize.x
  assert.ok(Math.abs(sun.target.position.y)<=texel/2)
  close(lighting.fog.density,density)
})

test('就近复位只回到同层已走过的路，个人存点、骑行计时与站点互不影响',()=>{
  const g=play()
  assert.ok(g.mark())
  const saved=g.journal.bookmark!
  g.travel('market',true)
  assert.ok(g.enter()&&g.changeFloor())
  for(let i=0;i<28;i++)g.step(dt,walk)
  const start={x:g.x,z:g.z}
  const floor=g.height
  g.recover()
  assert.ok(dist(start,g)>0&&dist(start,g)<=1)
  assert.equal(g.height,floor)
  assert.ok(g.lower&&g.firstPerson)
  assert.equal(g.speed,0)
  assert.equal(g.journal.bookmark,saved)
  g.startRace()
  for(let i=0;i<33;i++)g.step(dt,dash)
  const timing=[g.x,g.z,g.riding,g.elapsed,g.checkpoint]
  g.recover()
  assert.deepEqual([g.x,g.z,g.riding,g.elapsed,g.checkpoint],timing)
  assert.equal(g.speed,0)
  assert.equal(g.recall(),false)
})

test('航拍独立移动，镜头被约束在底图范围，退出后人物与载具无漂移',()=>{
  const g=play()
  g.startRace()
  const start=[g.x,g.z,g.yaw,g.pitch,g.facing,g.riding,g.checkpoint]
  g.view=3
  const flight=g.flight!
  assert.equal(dist(flight,g),0)
  flight.turn(.5,3)
  assert.equal(flight.pitch,-1.54)
  flight.zoom(.0001)
  assert.equal(flight.distance,86)
  for(let i=0;i<420;i++)g.step(dt,dash)
  assert.equal(flight.x,bounds.right)
  assert.equal(flight.z,bounds.top)
  close(g.elapsed,7)
  assert.deepEqual([g.x,g.z,g.yaw,g.pitch,g.facing,g.riding,g.checkpoint],start)
  g.view=1
  g.step(dt,idle)
  assert.equal(g.flight,undefined)
  assert.deepEqual([g.x,g.z,g.yaw,g.pitch,g.facing,g.riding,g.checkpoint],start)
  g.view=3
  g.travel('library')
  assert.equal(g.flight,undefined)
})

test('骑行中切入航拍停稳单车，计时和路标继续保留，返回时不会冲出去',()=>{
  const g=play()
  g.startRace()
  for(let i=0;i<65;i++)g.step(dt,dash)
  assert.ok(g.speed>8&&g.cycle.boost<100)
  const {x,z,riding,elapsed,checkpoint}=g,boost=g.cycle.boost
  g.view=3
  for(let i=0;i<420;i++)g.step(dt,idle)
  close(g.elapsed,elapsed+7)
  assert.equal(g.cycle.boost,boost)
  g.view=1
  for(let i=0;i<60;i++)g.step(dt,idle)
  assert.deepEqual([g.x,g.z,g.riding,g.checkpoint],[x,z,riding,checkpoint])
  assert.equal(g.speed,0)
  g.step(dt,walk)
  assert.ok(g.speed>0)
})

test('航拍只停下手动接管的观光车，自动游览从原位置继续',()=>{
  const g=play()
  g.startTour()
  const tour=g.tour!
  for(let i=0;i<30;i++)g.step(dt,idle)
  const {metres,speed}=tour
  assert.ok(speed>0)
  g.view=3
  g.step(dt,dash)
  assert.ok(tour.automatic&&!tour.stopped)
  assert.equal(tour.metres,metres)
  assert.equal(tour.speed,speed)
  g.view=1
  g.step(dt,idle)
  assert.ok(tour.metres>metres)
  g.step(dt,{...walk,right:.3})
  assert.ok(!tour.automatic&&tour.speed>0)
  const {x,z}=g
  g.view=3
  g.step(dt,dash)
  g.view=2
  g.step(dt,idle)
  assert.equal(g.tour,tour)
  assert.deepEqual([g.x,g.z,tour.speed,tour.steering],[x,z,0,0])
})

test('旧存点迁出桥廊、操控桌、报摊与树干时独立保留有效航拍，坏镜头不影响返回',()=>{
  const camera={x:-83,z:66,yaw:.65,pitch:-.83,distance:150}
  const pins=[consoleDesk,...galleryRails,...staff,...grove.map(t=>({x:t.x+.7,z:t.z}))]
  for(const {x,z} of pins){
    assert.ok(!passable(x,z))
    const pin={x,z,yaw:.4,pitch:.11,view:3}
    for(const valid of [true,false]){
      const flight=valid?{...camera,vx:17}:{...camera,distance:-1}
      const journal=restore(JSON.stringify({anchor:'bookcart',bookmark:{...pin,flight}}))
      const game=new Game(journal)
      assert.ok(game.recall())
      assert.equal(journal.anchor,'bookcart')
      assert.ok(passable(game.x,game.z))
      assert.equal(game.view,3)
      assert.deepEqual(journal.bookmark?.flight,valid?camera:undefined)
      assert.equal(game.flight?.x,valid?camera.x:game.x)
      assert.equal(game.flight?.z,valid?camera.z:game.z)
      game.step(dt,idle)
      assert.equal(game.flight?.x,valid?camera.x:game.x)
    }
  }
})
