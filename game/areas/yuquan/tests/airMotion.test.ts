import {strict as assert} from 'node:assert'
import {test} from 'node:test'
import * as T from 'three'
import {AirMotion} from '../../../engine/physics/airMotion'
import {FixedClock} from '../../../engine/timing'
import type {City} from '../src/art/city'
import {CameraRig} from '../src/client/camera'
import {FlightSuit} from '../../../engine/flight/flightSuit'
import {flightHost} from '../src/simulation/flightSuit'
import {Game} from '../src/game'
import {neutral} from '../src/state'
import {Campus} from '../src/world/campus'

const world=new Campus()

test('air frames take the short turn, preserve physics and discard stale poses',()=>{
  const motion=new AirMotion(),{p}=new Game(world)
  Object.assign(p,{grounded:false,x:0,yaw:Math.PI-.1,vy:4,air:.05})
  motion.capture(p)
  Object.assign(p,{x:1,yaw:-Math.PI+.1,vy:2,air:.07})
  const before={...p},render=motion.sample(p,.5)
  assert.equal(render.x,.5)
  assert.ok(Math.abs(Math.abs(render.yaw)-Math.PI)<1e-6)
  assert.equal(render.vy,3)
  assert.ok(Math.abs(render.air-.06)<1e-6)
  assert.deepEqual(p,before)
  p.x=50
  assert.equal(motion.sample(p,.5),p)
  p.x=1
  motion.reset()
  assert.equal(motion.sample(p,.5),p)
})

test('a fixed flight or fall stays in frame between ticks and during uneven refresh',()=>{
  for(const cadence of [[1/144],[1/30],[.013,.019,.024,.017,.011,.022,.015]]){
    for(const fall of [false,true]){
      const g=new Game(world),camera=new T.PerspectiveCamera(65,16/9,.22,2470)
      const rig=new CameraRig({camera,world} as City,g)
      g.cameraMode=0
      rig.snap(0,fall?.235:.341)
      const clock=new FixedClock(),motion=new AirMotion()
      const speed=fall?0:300/3.6,p=g.p
      Object.assign(g.suit=new FlightSuit(flightHost(g)),{phase:fall?'fall':'fly',boost:fall?0:1,height:80,progress:1})
      Object.assign(p,{y:80,grounded:false,gliding:true,vz:0,vx:speed,vy:fall?-24:0,yaw:0,boosting:!fall,speed})
      const keys={...neutral(),x:fall?0:1,fast:!fall}
      let last:number|undefined,screen:number|undefined,elapsed=0
      for(let i=0;elapsed<1.85;i++){
        const dt=cadence[i%cadence.length]
        elapsed+=dt
        clock.advance(dt,step=>{motion.capture(p);g.tick(step,keys)})
        const pilot=motion.sample(p,clock.alpha)
        rig.update(dt,false,undefined,pilot)
        if(elapsed<1)continue
        const marker=new T.Vector3(pilot.x,pilot.y+1,pilot.z).project(camera)
        const pixel=fall?marker.y*540:marker.x*960
        const coord=fall?pilot.y:pilot.x
        if(screen!==undefined)assert.ok(Math.abs(pixel-screen)<.01,'camera lag')
        if(last!==undefined)assert.ok(Math.abs((coord-last)/dt-(fall?-24:speed))<.001,'duplicated/skipped pose')
        screen=pixel
        last=coord
      }
    }
  }
})
