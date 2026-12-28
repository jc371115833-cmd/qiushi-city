import test from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera,Vector3} from 'three'
import {airspace} from '../src/activities/flight/airspace'
import {Flight,maxPitch,minPitch} from '../src/activities/flight/flight'
import {atLaunch,frames,launch,labStop,exposures} from '../src/activities/flight/shots'
import {flightCamera} from '../src/client/flightCamera'
import {Game} from '../src/game'
import {dist,heading} from '../src/math'
import {searchPlaces} from '../src/navigation/directory'
import {neutral} from '../src/state'
import {Campus} from '../src/world/campus'
import {groundY} from '../src/world/relief'
import {PLACES,LIMIT} from '../src/world/places'

const world=new Campus(),field=airspace(world)
const idle={forward:0,x:0,fast:false,lift:0}
function launchFlight(){
  const f=new Flight(world)
  for(let i=0;i<23;i++)f.step(.1,idle)
  assert.equal(f.framed(),0)
  return f
}
function flyTo(f:Flight,index:number,hz:number){
  f.guide(index)
  assert.ok(f.guided)
  const duration=hz*45
  for(let i=0;i<duration&&f.guided;i++){
    assert.equal(f.framed(),-1)
    f.step(1/hz,idle)
    const {x,y,z}=f
    assert.ok(y+1e-5>=field.floor(x,z))
    assert.ok(y>=world.roof(x,z,900)+1.15)
    assert.ok(y>=groundY(x,z)+12)
  }
  assert.equal(f.guided,false)
  assert.ok(f.distance<.001)
  assert.equal(f.framed(),index)
  assert.equal(f.exposure,frames[index].exposure)
}

test('教十八 is a walk-up drone stop and takeoff never advances the campus simulation',()=>{
  const g=new Game(world),site=PLACES[labStop]
  assert.equal(site.name,'第十八教学楼')
  for(const q of ['航拍','无人机','drone'])assert.equal(searchPlaces(q,'全部',[],PLACES[0])[0].i,labStop)
  assert.ok(atLaunch(site)&&atLaunch(launch)&&!atLaunch(PLACES[0]))
  assert.equal(world.hit(launch.x,launch.z,.283)?.tag,'航拍起降垫')
  assert.equal(world.hit(launch.x,launch.z,.283,launch.y+.6),null)
  g.travel(site,site.yaw)
  assert.equal(g.action()?.kind,'aerial')
  g.p.grounded=false
  assert.equal(g.action(),null)
  g.p.grounded=true
  const hour=g.hour,weather=g.options.weather,{x,y,z}=g.p
  g.interact()
  const f=g.aerial!
  assert.ok(g.lockedIn&&f.rising)
  assert.equal(g.action(),null)
  assert.equal(g.shootAerial(),false)
  assert.equal(g.travel(PLACES[0]),false)
  f.guide(2);f.home();f.zoom(10);f.turn(1,1);f.relight()
  assert.ok(!f.guided&&!f.homebound)
  for(let i=0;i<91;i++){
    g.tick(1/30,{...neutral(1),forward:1})
    f.step(1/30,idle)
  }
  assert.equal(f.framed(),0)
  f.relight()
  assert.equal(f.weather,exposures[1].weather)
  assert.equal(g.options.weather,weather)
  assert.equal(g.hour,hour)
  assert.deepEqual([g.p.x,g.p.y,g.p.z],[x,y,z])
  g.rescue()
  assert.equal(g.aerial,null)
  assert.ok(!g.lockedIn)
  g.interact()
  assert.ok(g.aerial)
  assert.ok(g.travel(PLACES[0],0,true))
  assert.equal(g.aerial,null)
})

test('each pair of aerial waypoints clears hills, rooftops and all six aim points at 15/30/60 Hz',()=>{
  assert.equal(airspace(world),field)
  const cam=new PerspectiveCamera(60,1,.22,2470)
  for(const hz of [15,30,60])for(let i=0;i<frames.length;i++)for(let j=0;j<frames.length;j++){
    const f=launchFlight()
    if(i)flyTo(f,i,hz)
    flyTo(f,j,hz)
    for(const aspect of [844/390,390/844,16/9]){
      cam.aspect=aspect
      flightCamera(cam,f)
      const {x,y,z}=frames[j].aim
      const v=new Vector3(x,y,z).project(cam)
      assert.ok(Math.hypot(v.x,v.y)<1e-6&&v.z>0&&v.z<1)
      f.chase=true
      flightCamera(cam,f)
      const body=new Vector3(f.x,f.y,f.z).project(cam)
      assert.ok(Math.hypot(body.x,body.y)<.51)
      f.chase=false
    }
  }
})

test('manual control interrupts guidance, brakes and respects floors, ceilings and the map edge',()=>{
  const f=launchFlight()
  f.guide(4)
  for(let i=0;i<7;i++)f.step(.1,idle)
  assert.ok(f.guided&&f.progress>0)
  f.step(.1,{...idle,forward:1})
  assert.ok(!f.guided&&f.speed>0&&f.speed<13.6)
  f.guide(3)
  f.turn(.5,2)
  assert.ok(!f.guided&&f.pitch===maxPitch)
  f.turn(-.5,-3)
  assert.equal(f.pitch,minPitch)
  f.zoom(-200)
  assert.equal(f.fov,22)
  f.zoom(200)
  assert.equal(f.fov,81)
  f.guide(-1)
  assert.ok(!f.guided)
  f.yaw=heading(f,{x:LIMIT.right,z:f.z})
  for(let i=0;i<600;i++){
    f.step(.1,{...idle,fast:true,forward:1,lift:-1})
    assert.ok(f.speed<=32.4001&&f.y>=field.floor(f.x,f.z))
    assert.equal(world.hit(f.x,f.z,.64,f.y-.74,1.48),null)
  }
  assert.ok(f.x===LIMIT.right-5&&f.edge&&f.obstacle)
  for(let i=0;i<170;i++)f.step(.1,{...idle,lift:1,fast:true})
  assert.ok(f.edge&&f.y>=151)
  for(let i=0;i<15;i++)f.step(.1,{...idle,fast:true,x:1,forward:-1})
  assert.ok(f.speed>31&&f.speed<=32.4)
  for(let i=0;i<16;i++)f.step(.1,idle)
  assert.ok(f.speed<.001)
  f.home()
  assert.ok(f.homebound)
  f.step(.1,{...idle,lift:-1})
  assert.ok(!f.homebound&&!f.guided)
  f.home()
  for(let i=0;i<700&&!f.landed;i++)f.step(1/15,idle)
  assert.ok(f.landed)
  assert.ok(dist(f,launch)<.001&&Math.abs(f.y-launch.y-.111)<.001)
  assert.equal(f.framed(),-1)
})

test('aerial stamps pay once, including the collection bonus, separately from ground photos',()=>{
  const g=new Game(world)
  g.travel(PLACES[labStop])
  g.interact()
  const f=g.aerial!
  for(let i=0;i<25;i++)f.step(.1,idle)
  f.turn(Math.PI,0)
  assert.equal(f.framed(),-1)
  assert.ok(!g.shootAerial())
  for(const i of [2,4,0,3,5,1]){
    flyTo(f,i,24)
    assert.ok(g.shootAerial())
    assert.ok(!g.shootAerial())
  }
  assert.deepEqual(g.journal.aerial,[2,4,0,3,5,1])
  assert.equal(g.journal.score,frames.length*60+80)
  assert.equal(g.journal.photos.length,0)
  assert.ok(g.journal.achievements.includes('云上摄影师'))
  g.leaveFlight()
  assert.equal(g.shootAerial(),false)
  g.interact()
  for(let i=0;i<48;i++)g.aerial!.step(.05,idle)
  assert.equal(g.aerial!.framed(),0)
  assert.ok(!g.shootAerial())
  assert.equal(g.journal.score,frames.length*60+80)
  g.returnToTitle()
  assert.equal(g.aerial,null)
})
