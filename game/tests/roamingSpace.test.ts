import assert from 'node:assert/strict'
import test from 'node:test'
import {FlightSuit,type FlightPlayer} from '../engine/flight/flightSuit'
import {createFlightSpace} from '../engine/flight/roamingSpace'
import {registerLevels} from '../engine/physics/levels.js'
import {SpatialGrid} from '../engine/physics/spatialGrid'

const flat={surfaceHeight:()=>0,permitted:()=>true}
const player=(x:number,y:number,z:number):FlightPlayer=>({
  x,y,z,vx:0,vy:0,vz:0,yaw:0,lean:0,steer:0,tilt:0,speed:0,
  grounded:false,boosting:false,gliding:true
})
const rect=(x:number,z:number,w:number,d:number,h:number,rot=0)=>({x,z,w,d,h,rot})
type Space=ReturnType<typeof createFlightSpace>

test('跨格查询返回单份候选，常规半径仍复用原网格',()=>{
  const grid=new SpatialGrid<string>(16,1)
  grid.put(-2,-2,2,2,'gate')
  grid.put(3,3,5,5,'east')
  assert.strictEqual(grid.at(-1,-1,.5),grid.at(-1,-1))
  assert.deepEqual(grid.at(-1,-1),['gate'])
  assert.deepEqual(grid.at(-1,-1,9),['gate','east'])
})

test('救援站和巡检区检查相邻格的墙面，保留高度和实际半径限制',()=>{
  const wall=rect(18,8,1,1,80)
  const world=createFlightSpace({...flat,colliders:[wall,rect(-20,-20,.5,.5,6)]})
  assert.equal(world.hit(15.75,8,2,0,23),true)
  assert.equal(world.hit(15.75,8,1.7,0,23),false)
  assert.equal(world.hit(10,8,9,20,18),true)
  assert.equal(world.hit(10,8,9,81,18),false)
  // The corner lies across both axes, including a negative grid boundary.
  assert.equal(world.hit(-15,-15,9,0,18),true)
  assert.equal(world.hit(-15,-15,6,0,18),false)
})

function land(world:Space,p:FlightPlayer){
  const suit=new FlightSuit({world,p,groundY:world.groundY,available:()=>true,blocked:()=>false,
    sfx(){},send(){},toast(){}})
  const input={yaw:0,pitch:0,forward:0,x:0,fast:false,jump:false,brake:false,look:false,
    aim:false,release:false,chest:false,chestRelease:false}
  suit.phase='fly'
  suit.toggle()
  let guided=false
  for(let frame=0;frame<1000&&!p.grounded;frame++){
    const {x,y,z}=p
    suit.height=p.y-world.groundY(p.x,p.z)
    suit.steer(p,input,1/60)
    world.move(p,1/60)
    suit.afterDrive()
    guided ||= world.guiding
    assert.ok(Math.hypot(p.x-x,p.y-y,p.z-z)<.51,'must not teleport')
    assert.ok(!world.hit(p.x,p.z,.38,p.y),'must stay outside solid volumes')
  }
  assert.ok(p.grounded&&!p.gliding&&!p.boosting&&!suit.airborne&&!world.guiding)
  assert.deepEqual([p.vx,p.vy,p.vz,p.speed],[0,0,0,0])
  assert.ok(Math.abs(p.y-world.groundY(p.x,p.z))<.01)
  return guided
}

test('touch boost keeps diagonal climbs and dives inside the 300 km/h envelope',()=>{
  const world=createFlightSpace({...flat,colliders:[]})
  const p=player(0,20,0)
  const suit=new FlightSuit({world,p,groundY:world.groundY,available:()=>true,blocked:()=>false,
    sfx(){},send(){},toast(){}})
  const input={yaw:0,pitch:0,forward:1,x:1,fast:false,jump:false,brake:false,look:false,
    aim:false,release:false,chest:false,chestRelease:false}
  suit.phase='fly'
  suit.turbo=true
  for(const lift of [0,1,-1]){
    suit.lift=lift
    for(let i=0;i<60;i++){
      suit.steer(p,suit.control(input,1/30),1/30)
      world.move(p,1/30)
      assert.ok(Math.hypot(p.vx,p.vy,p.vz)*3.6<=300+1e-8)
    }
    assert.ok(p.boosting&&p.vx>0&&Math.abs(p.vx+p.vz)<1e-8)
    assert.ok(Math.abs(p.vy-lift*18)<.01)
    assert.equal(Math.round(Math.hypot(p.vx,p.vy,p.vz)*3.6),300)
  }
})

test('boost cannot tunnel through a rotated fence, and flight can clear its top',()=>{
  const tree={...rect(5,0,.35,.35,9),roadside:{kind:'tree',height:9,base:0},toppled:false}
  const world=createFlightSpace({...flat,colliders:[rect(0,0,15,.07,2,Math.PI/4),tree]})
  const p=player(0,1,3)
  p.vz=-300/3.6
  world.move(p,.2)
  assert.ok(p.z>.5&&p.z<.8)
  assert.equal(p.vz,0)
  p.y=3;p.vz=-300/3.6
  world.move(p,.2)
  assert.ok(p.z< -15)
  assert.ok(world.hit(6,0,.09,6))
  assert.ok(!world.hit(6,0,.09,1))
  tree.toppled=true
  assert.ok(!world.hit(5,0,.09,6))
})

test('hollow foyer blocks launch but preserves the doorway and redirects descent above the roof',()=>{
  const world=createFlightSpace({...flat,colliders:[rect(6,0,2,10,17),rect(-6,0,2,10,17)],
    entries:[{x:0,z:5,rot:0,half:5,d:10,base:0}]})
  assert.ok(world.ceiling(0,0,1.6,5)<5)
  assert.ok(!world.hit(0,4,.1,1.2,.12))
  assert.ok(world.hit(0,0,.1,16,.12))
  const p=player(0,24,0)
  assert.ok(land(world,p))
  assert.ok(Math.abs(p.z)>5.38&&Math.hypot(p.x,p.z)<8)
})

test('a concave surveyed roof has a landable courtyard and a protected closed wing',()=>{
  const points=[[-8,-8],[8,-8],[8,8],[2,8],[2,-2],[-2,-2],[-2,8],[-8,8]]
  const world=createFlightSpace({...flat,colliders:[],data:{buildings:[{points,floors:4}]}})
  const court=player(0,24,2),roof=player(5,24,2)
  assert.equal(land(world,court),false)
  assert.equal(land(world,roof),true)
  assert.ok(Math.abs(roof.x)<2||Math.abs(roof.x)>8||Math.abs(roof.z)>8)
})

test('an inland lake can be crossed but landing finds a dry bank for both water permission policies',()=>{
  const water=[{points:[[-7,-7],[7,-7],[7,7],[-7,7]]}]
  for(const wetAllowed of [false,true]){
    const permitted=(x:number,z:number)=>Math.abs(x)<20&&(wetAllowed||Math.max(Math.abs(x),Math.abs(z))>=7)
    const world=createFlightSpace({...flat,permitted,colliders:[],data:{water}})
    const p=player(-9,5,0)
    p.vx=30
    world.move(p,.3)
    assert.ok(Math.abs(p.x)<.01)
    p.vx=0
    assert.ok(land(world,p))
    assert.ok(Math.max(Math.abs(p.x),Math.abs(p.z))>7.38)
    p.y=4;p.vx=300/3.6
    world.move(p,1)
    assert.ok(p.x<20&&p.x>19.7&&p.vx===0)
  }
})

test('a solid excluded from walking can be overflown, but never used for landing',()=>{
  const world=createFlightSpace({...flat,colliders:[rect(0,0,6,6,9)],
    permitted:(x,z)=>Math.max(Math.abs(x),Math.abs(z))>3,
    airspace:x=>x<6})
  const p=player(-5,12,0)
  p.vx=20
  world.move(p,.25)
  assert.ok(Math.abs(p.x)<.01)
  // Hover above the roof before ejecting. A moving pilot now carries enough
  // momentum to clear this roof without the obstruction guide.
  const moving={...p}
  p.vx=0
  assert.ok(land(world,p))
  assert.ok(Math.max(Math.abs(p.x),Math.abs(p.z))>3)
  assert.equal(land(world,moving),false)
  assert.ok(moving.x>3.38&&moving.x<6)
  p.x=5;p.y=10;p.vx=20
  world.move(p,.25)
  assert.ok(p.x<6)
})

test('a registered underground garage blocks launch without obstructing the street or sunken stadium',()=>{
  const box={...rect(0,0,2,2,4.8),b1:true},colliders=[box]
  const below=(x:number,_z:number,y:number)=>Math.abs(x)<10&&y< -2
  registerLevels(colliders,below,(b:typeof box,lower:boolean)=>b.b1===lower)
  const surfaceHeight=(x:number,z:number,y=0)=>x>20?-3:below(x,z,y)?-5.24:0
  const world=createFlightSpace({...flat,colliders,surfaceHeight})
  assert.ok(world.ceiling(4,0,-3.64,-.24)<Infinity)
  assert.equal(world.ceiling(0,0,1.6,5),Infinity)
  assert.equal(world.ceiling(24,0,-1.4,2),Infinity)
  assert.ok(world.hit(0,0,.1,-4))
  assert.ok(!world.hit(0,0,.1,1))
  assert.equal(land(world,player(0,5,0)),false)
  assert.equal(land(world,player(24,5,0)),false)
})

test('a moving car can occupy a previously clear approach without trapping the pilot',()=>{
  const car={...rect(40,40,1.8,4.5,1.65),vehicle:true,y:0}
  const world=createFlightSpace({...flat,colliders:[rect(0,0,6,6,6),car]})
  const p=player(0,6.2,0)
  p.vy=-6
  world.move(p,.05)
  assert.ok(world.guiding)
  car.x=0;car.z=4
  assert.ok(world.hit(0,4,.09,.8))
  assert.ok(!world.hit(40,40,.09,.8))
  assert.ok(land(world,p))
  assert.ok(!world.hit(p.x,p.z,.38,p.y))
})

test('a position restored beyond the boundary returns locally without teleporting to the launch site',()=>{
  const world=createFlightSpace({...flat,colliders:[],permitted:x=>x<=0})
  world.remember({x:-63,y:0,z:0})
  const p=player(3,6,0)
  assert.ok(land(world,p))
  assert.ok(p.x<=0&&p.x> -1)
})

test('the standing camera has an unobstructed eight-metre aim point at each gate',()=>{
  const south=.059,west=-1.457
  const cases=[
    {x:47.4,z:380.5,yaw:.144,pitch:-.055,boxes:[rect(45+.74*Math.sin(south),369+.74*Math.cos(south),12.45,2.35,3.26,south)]},
    {x:-427,z:-165,yaw:1.396,pitch:.048,boxes:[-6.75,6.75].map(u=>rect(-410.7+u*Math.cos(west),-168.1-u*Math.sin(west),2.5,4.5,10.8,west))},
    {x:-3,z:319,yaw:0,pitch:-.064,boxes:[rect(-3,289.78,26.6,4.94,2.45)]}
  ]
  for(const {x,z,yaw,pitch,boxes} of cases){
    const world=createFlightSpace({...flat,colliders:boxes})
    const p=player(x,0,z)
    const suit=new FlightSuit({world,p,groundY:world.groundY,available:()=>true,blocked:()=>false,
      sfx(){},send(){},toast(){}})
    const s=Math.sin(yaw),c=Math.cos(yaw)
    const dir={x:s*Math.cos(pitch),y:Math.sin(pitch),z:-c*Math.cos(pitch)}
    const camera={x:x-6.55*dir.x,y:2.12-6.55*dir.y,z:z-6.55*dir.z}
    const target={x:x+s*8,y:2.12+8*Math.tan(pitch),z:z-c*8,radius:.9,cool:0}
    suit.phase='ready';suit.targets=[target];suit.shot=1
    const impact=suit.resolveShot({x,y:1.25,z},camera,dir)
    assert.equal(impact.kind,'beacon')
    assert.equal(suit.hits,1)
    assert.equal(world.ceiling(x,z,1.6,5),Infinity)
    p.y=20
    assert.equal(land(world,p),false)
  }
})

test('G cancels an obstructed landing and holds the same position above the rooftop',()=>{
  const world=createFlightSpace({...flat,colliders:[rect(0,0,10,10,8)]})
  const p=player(0,8.1,0)
  p.vy=-12
  world.move(p,1/30)
  assert.ok(world.guiding)
  const start={x:p.x,z:p.z}
  for(let i=0;i<25;i++){
    p.vy=-8
    world.move(p,1/30,true)
    assert.ok(!world.guiding&&!p.grounded&&p.gliding)
    assert.ok(p.y>=8&&p.y<=8.1)
    assert.deepEqual({x:p.x,z:p.z},start)
  }
  p.vy=5
  world.move(p,1/30)
  assert.ok(!world.guiding&&p.y>8.1)
})

test('空中卸甲后能在半途或完全脱离时回穿，恢复飞行后仍可再次落地',()=>{
  for(const hz of [20,60,120])for(const delay of [.18,.67]){
    const world=createFlightSpace({...flat,colliders:[]})
    const p=player(0,20,0)
    const suit=new FlightSuit({world,p,groundY:world.groundY,available:()=>true,blocked:()=>false,
      sfx(){},send(){},toast(){}})
    const input={yaw:0,pitch:0,forward:0,x:0,fast:false,jump:false,brake:false,look:false,
      aim:false,release:false,chest:false,chestRelease:false}
    function tick(){
      const dt=1/hz
      const c=suit.control(input,dt)
      if(!suit.airborne)return
      suit.steer(p,c,dt)
      world.move(p,dt,suit.recovering)
      suit.height=p.y-world.groundY(p.x,p.z)
      suit.afterDrive()
    }
    suit.phase='fly';p.vx=10
    suit.toggle()
    for(let i=0;i<hz*delay;i++)tick()
    assert.equal(suit.phase,delay<.48?'shed':'fall')
    const {x,z}=p,coverage=suit.fit
    suit.rearm()
    assert.ok(suit.recovering&&!p.grounded)
    assert.equal(suit.fit,coverage)
    for(let i=0;i<2*hz;i++)tick()
    assert.equal(suit.phase,'fly')
    assert.ok(p.y>20&&!p.grounded)
    assert.deepEqual([p.x,p.z],[x,z])
    suit.toggle()
    for(let i=0;i<5*hz;i++)tick()
    assert.ok(!suit.active&&p.grounded&&!p.gliding)
  }
})
