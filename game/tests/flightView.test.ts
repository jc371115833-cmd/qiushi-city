import assert from 'node:assert/strict'
import test from 'node:test'
import {Group,PerspectiveCamera,Vector3} from 'three'
import {FlightSuit,flightBoostSpeed,type FlightPlayer} from '../engine/flight/flightSuit'
import {FlightView} from '../engine/flight/flightView'
import {JetEffects} from '../engine/flight/jetEffects'
import {pilotHiddenAt} from '../engine/flight/nanoFit'

test('极速卸甲时喷口跟随腿部连续回正，立即按 G 也不会把机甲弹回飞行姿态',t=>{
  for(const recall of [false,true]){
    const p:FlightPlayer={
      x:0,y:30,z:0,yaw:0,vx:0,vy:0,vz:-flightBoostSpeed,speed:flightBoostSpeed,
      tilt:0,steer:0,lean:0,grounded:false,gliding:true,boosting:true
    }
    const suit=new FlightSuit({
      p,available:()=>true,blocked:()=>false,groundY:()=>0,
      world:{hit:()=>false,ceiling:()=>Infinity},toast(){},send(){},sfx(){}
    })
    suit.phase='fly'
    suit.boost=1
    suit.height=p.y
    const view=new FlightView(),camera=new PerspectiveCamera()
    t.after(()=>view.armor.dispose())
    const frame={p,suit,clock:0},dt=1/60
    const step=()=>{
      const input=suit.control({
        x:0,forward:1,yaw:0,pitch:0,fast:true,brake:false,jump:false,aim:false,
        release:false,look:false,chest:false,chestRelease:false
      },dt)
      suit.steer(p,input,dt)
      p.y+=p.vy*dt
      p.z+=p.vz*dt
      frame.clock+=dt
      view.update(frame,camera,false)
      return view.armor.jets[0].getWorldPosition(new Vector3()).sub(view.armor.root.position)
    }
    for(let i=0;i<90;i++)step()
    let last=step()
    assert.ok(last.y>.9)
    suit.toggle()
    for(let i=0;i<12;i++){
      if(i===1&&recall)suit.rearm()
      const boot=step()
      assert.ok(boot.distanceTo(last)<.36)
      assert.ok(boot.y<=last.y+.001)
      if(suit.fit<pilotHiddenAt)assert.ok(boot.y<.03)
      last=boot
    }
    assert.ok(last.y<.03)
    assert.equal(suit.phase,recall?'takeoff':'shed')
  }
})

test('300 km/h 的四道喷流在长短帧交替时连续，瞬移后清除旧轨迹',t=>{
  const jets=new JetEffects()
  t.after(()=>jets.dispose())
  const ports=Array.from({length:4},()=>new Group())
  const wakes=jets.root.getObjectsByProperty('name','Jet wake')
  assert.equal(wakes.length,4)
  let time=0
  const step=(dt:number,distance=dt*flightBoostSpeed)=>{
    for(const port of ports)port.position.z-=distance
    jets.update(time+=dt,dt,ports,1,1,1,0,0)
    return wakes.filter(w=>w.visible).length
  }
  assert.equal(step(0),0)
  for(const hz of [60,20,15,10,60,144,120,30])assert.equal(step(1/hz),4)
  assert.equal(step(1/60,50),0)
  assert.equal(step(1/60),4)
  assert.equal(step(.3),0)
})
