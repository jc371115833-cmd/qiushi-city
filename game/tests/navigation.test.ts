import {strict as assert} from 'node:assert'
import {test} from 'node:test'
import {Matrix4,Vector3} from 'three'
import {roadArrows} from '../engine/navigation/arrows'
import {directions} from '../engine/navigation/directions'
import {vehicleWaypoint} from '../ui/map/waypoint'
import {RouteNetwork} from '../engine/navigation/network'
import type {Terrain,Wall} from '../engine/navigation/terrain'
import {Guidance,lengthOf,type Journey} from '../gameplay/navigation/guidance'

const start={x:-70,z:0}
const target={x:70,z:0,label:'东门'}
const wall={x:0,z:0,w:2,d:25,rot:.32}
const car={x:-70,z:0,w:1.9,d:4.4,vehicle:true}
function ground(options:Partial<Terrain>={}):Terrain{
  return {
    bounds:{left:-95,right:95,back:-48,front:48},
    roads:[{name:'校园路',points:[[-90,-8],[90,-8]],width:7}],
    walls:[],height:()=>0,permitted:(x,z)=>Math.abs(x)<90&&Math.abs(z)<45,
    drivable:()=>true,...options
  }
}
function session(options:Partial<Terrain>={}){
  const network=new RouteNetwork({ground:ground(options)})
  const arrive:string[]=[]
  const guide=new Guidance(()=>network,label=>arrive.push(label))
  const actor:Journey={pos:{...start},yaw:Math.PI/2}
  return {network,actor,guide,arrive}
}

test('the common grid prefers the road and validates its final connectors against rotated walls',()=>{
  const {network}=session()
  const road=network.itinerary(start,target)
  assert.equal(road.complete,true)
  assert.ok(road.path.some(p=>p.z<-5))
  const {network:blocked}=session({walls:[wall]})
  assert.equal(blocked.clear(start,target),false)
  const detour=blocked.itinerary(start,target)
  assert.equal(detour.complete,true)
  assert.ok(lengthOf(detour.path)>140)
  assert.ok(detour.path.every((p,i)=>!i||blocked.clear(detour.path[i-1],p)))
  for(const obstacle of [wall,{x:0,z:48},{x:NaN,z:0}]){
    const result=blocked.itinerary(start,obstacle)
    assert.equal(result.complete,false)
    assert.deepEqual(result.path,[])
  }
})

test('a walker resting against a rotated door or corner can route away but cannot cut into it',()=>{
  const door={x:24,z:13,w:14.51,d:.34,rot:.32}
  const {network}=session({walls:[door]})
  const c=Math.cos(door.rot),s=Math.sin(door.rot)
  const at=(u:number,v:number)=>({x:door.x+u*c+v*s,z:door.z-u*s+v*c})
  const front=at(0,door.d/2+.38),outside=at(0,12)
  assert.ok(network.itinerary(front,outside).complete)
  assert.equal(network.clear(front,at(0,-2)),false)
  assert.equal(network.itinerary(at(0,door.d/2+.38-1e-8),outside).complete,false)
  const corner=(r:number)=>at(door.w/2+r*.6,door.d/2+r*.8)
  assert.ok(network.clear(corner(.38),corner(2)))
  assert.equal(network.clear(corner(.38-1e-8),corner(2)),false)
})

test('a missing bridge never produces a through-water line or repeated searches while stationary',()=>{
  const {network,actor,guide}=session({permitted:x=>Math.abs(x)>4})
  const plan=network.itinerary.bind(network)
  let count=0
  network.itinerary=(...args)=>{count++;return plan(...args)}
  guide.set(target)
  for(let t=0;t<30000;t+=50)guide.tick(actor,t)
  assert.equal(count,1)
  assert.equal(guide.info?.kind,'bearing')
  assert.deepEqual(guide.route?.path,[])
  actor.pos.x=12
  guide.tick(actor,30000)
  assert.equal(count,2)
  assert.equal(guide.route?.complete,true)
})

test('a mapped narrow walkway keeps its real rise and parked, flooded or stepped sections remain blocked',()=>{
  const road:Terrain['roads'][number]={name:'廊桥',role:'walk',width:3,points:[[-73,0],[73,0]]}
  const ground:Partial<Terrain>={
    roads:[road],height:x=>Math.max(0,1-Math.abs(x)/20),permitted:(_,z)=>Math.abs(z)<1.4,
    drivable:()=>false,
  }
  const parked={...car,x:0}
  const {network}=session({...ground,walls:[parked]})
  assert.equal(network.itinerary(start,target).complete,false)
  parked.z=12
  const trip=network.itinerary(start,target)
  assert.ok(trip.complete&&trip.path.some(p=>(p.y??0)>.95))
  assert.ok(trip.path.every((p,i)=>!i||network.clear(trip.path[i-1],p)))
  assert.equal(network.itinerary(start,target,car).ride.length,1)
  for(const obstacle of [
    {permitted:(x:number,z:number)=>Math.abs(x)>1&&Math.abs(z)<1.4},
    {height:(x:number)=>x<0?0:1.5},
    {walls:[wall]},
  ])assert.equal(session({...ground,...obstacle}).network.itinerary(start,target).complete,false)
})

test('a gap in a pedestrian strip does not enable a long shortcut across the lawn',()=>{
  const {network}=session({roads:[
    ...ground().roads,
    {role:'walk',width:3,points:[[-76,0],[-45,0]]},
    {role:'walk',width:3,points:[[45,0],[76,0]]},
  ]})
  const route=network.itinerary(start,target)
  assert.ok(route.complete&&route.path.some(p=>p.z<-5))
})

test('a parked vehicle blocks the trip until it moves, while the player vehicle is excluded',()=>{
  const parked:Wall={...car}
  const {network}=session({walls:[parked]})
  assert.equal(network.itinerary(start,target).complete,false)
  assert.equal(network.itinerary(start,target,parked).complete,true)
  parked.z=20
  assert.equal(network.itinerary(start,target).complete,true)
  parked.z=0
  parked.autonomous=true
  assert.equal(network.itinerary(start,target).complete,true)
})

test('aerial markers wait for the real traveller rather than drawing from the camera',()=>{
  const {actor,guide}=session()
  const aerial={...actor,mode:2}
  const preview=guide.preview(aerial,target)
  assert.equal(preview.complete,false)
  assert.match(preview.reason!,/地面视角/)
  guide.set(target)
  guide.tick(aerial,100)
  assert.equal(Boolean(guide.route),false)
  assert.deepEqual(guide.personal,target)
  guide.tick(actor,200)
  assert.ok(guide.route?.complete)
})

test('mission priority survives previews and a temporary absence of checkpoint data',()=>{
  const {guide,actor}=session()
  guide.set(target)
  guide.tick(actor,0)
  const personal=guide.route
  assert.equal(guide.preview(actor,{x:-50,z:21,label:'图书馆'}).complete,true)
  assert.equal(guide.route,personal)
  assert.equal(guide.mark({x:-60,z:20,label:'手记'}),true)
  assert.equal(guide.mark({x:-60,z:20,label:'手记'}),false)
  guide.tick(actor,100)
  assert.equal(guide.info?.mission,true)
  assert.equal(guide.info?.label,'手记')
  assert.equal(guide.personal?.label,'东门')
  guide.mark(null,true)
  guide.tick(actor,200)
  assert.equal(Boolean(guide.info),false)
  guide.mark(null,false)
  guide.tick(actor,300)
  assert.equal(guide.info?.label,'东门')
  guide.set(null)
  assert.equal(guide.route,null)
  assert.equal(guide.info,null)
})

test('rejoining after a deviation, changing vehicles and arriving on foot use live player coordinates',()=>{
  const {guide,actor,arrive}=session({drivable:x=>x<24})
  guide.set(target)
  guide.tick(actor,0)
  const first=guide.route
  actor.pos.z=12
  guide.tick(actor,600)
  assert.notEqual(guide.route,first)
  assert.equal(guide.route?.ride[0].z,12)
  assert.equal(first?.ride[0].z,0)
  actor.vehicle={body:car,yaw:Math.PI/2}
  guide.tick(actor,650)
  assert.equal(guide.info?.transfer,true)
  assert.ok(guide.route!.walk.length>1)
  assert.ok(guide.route!.ride.at(-1)!.x<24)
  actor.vehicle=null
  guide.tick(actor,700)
  assert.equal(guide.info?.transfer,false)
  actor.pos.x=target.x
  actor.pos.z=target.z
  for(const extra of [{airborne:true},{mode:2},{room:{}},{deck:true}]){
    guide.tick({...actor,...extra},900)
    assert.equal(guide.route,null)
    assert.equal(guide.info,null)
    assert.deepEqual(arrive,[])
  }
  guide.tick(actor,1000)
  guide.tick(actor,2000)
  assert.deepEqual(arrive,['东门'])
  assert.equal(guide.personal,null)
})

test('a waypoint across a short wall does not count as arrival',()=>{
  const {guide,actor,arrive}=session({walls:[{x:0,z:0,w:1,d:15}]})
  actor.pos.x=-1.5
  guide.set({x:1.5,z:0,label:'隔墙'})
  guide.tick(actor,0)
  assert.deepEqual(arrive,[])
  assert.equal(guide.route?.complete,true)
  assert.ok(guide.info!.remaining>14)
})

test('water waypoints suspend ground guidance and keep the original course bearing',()=>{
  const {guide,actor}=session()
  guide.mark({...target,kind:'water'})
  actor.vehicle={kayak:true}
  actor.yaw=0
  guide.tick(actor,0)
  assert.equal(guide.info?.kind,'bearing')
  assert.ok(Math.abs(guide.info!.angle-Math.PI/2)<.01)
  assert.deepEqual(guide.route?.ride,[])
  guide.mark(null)
  guide.set(target)
  guide.tick(actor,100)
  assert.equal(guide.info?.kind,'bearing')
  actor.vehicle=null
  guide.tick(actor,110)
  assert.equal(guide.route?.complete,true)
})

test('the shared arrows are bounded, point along the road and follow the active floor',()=>{
  const arrows=roadArrows((_x,_z,y)=>y??0)
  const {mesh}=arrows
  assert.equal(mesh.count,0)
  arrows.place([{x:0,z:0,y:-5.24},{x:180,z:0,y:-5.24}],true)
  assert.ok(mesh.count>10&&mesh.count<16)
  const matrix=new Matrix4()
  for(let i=0;i<mesh.count;i++){
    mesh.getMatrixAt(i,matrix)
    const p=new Vector3().setFromMatrixPosition(matrix)
    const facing=new Vector3(0,0,1).transformDirection(matrix)
    assert.ok(p.x>=3&&p.x<68)
    assert.ok(Math.abs(p.y+5.108)<.01)
    assert.ok(facing.x>.99)
  }
  arrows.place([],false)
  assert.equal(mesh.count,0)
})


test('a new gap in parked traffic restores a route even if the player stayed still',()=>{
  const blocker={...car,x:target.x}
  const {guide,actor}=session({walls:[blocker]})
  guide.set(target)
  guide.tick(actor,0)
  assert.equal(guide.info?.kind,'bearing')
  blocker.z=18
  guide.tick(actor,2300)
  assert.equal(guide.route?.complete,true)
  blocker.z=0
  guide.tick(actor,4600)
  assert.equal(guide.route?.complete,false)
  assert.equal(guide.info?.kind,'bearing')
})

test('previewing another trip cannot consume parking changes on the live route',()=>{
  const blocker={...car,x:target.x}
  const {guide,actor}=session({walls:[blocker]})
  const other={x:0,z:15,label:'教学楼'}
  guide.set(target)
  guide.tick(actor,0)
  assert.equal(guide.route?.complete,false)
  for(const [time,z] of [[100,18],[300,0]]){
    blocker.z=z
    assert.equal(guide.preview(actor,other).complete,true)
    guide.tick(actor,time)
    assert.equal(guide.route?.complete,z!==0)
    assert.equal(guide.info?.label,target.label)
    const route:Guidance['route']=guide.route
    guide.preview(actor,other)
    assert.equal(guide.tick(actor,time+100),false)
    assert.equal(guide.route,route)
  }
})

test('a B1 fleet preview invalidates guidance even if it refreshes only the lower grid',()=>{
  const blocker={...car,x:target.x,y:-5}
  const network=new RouteNetwork({
    ground:ground({walls:[blocker],solid:v=>(v.y??0)>=0}),
    ramp:{
      underground:ground({walls:[blocker],solid:v=>(v.y??0)<0,underground:true,height:()=>-5}),
      lower:start,upper:target,below:(_x,_z,y)=>(y??0)<0,contains:()=>false,height:()=>0,
    },
  })
  const guide=new Guidance(()=>network,()=>{})
  const actor:Journey={pos:{...start,y:-5},yaw:Math.PI/2}
  guide.mark({...target,y:-5})
  guide.tick(actor,0)
  assert.equal(guide.route?.complete,false)
  blocker.z=18
  vehicleWaypoint({name:'停放车辆',body:blocker,position:blocker},network.underground!)
  guide.tick(actor,2300)
  assert.equal(guide.route?.complete,true)
  assert.equal(guide.info?.mission,true)
  assert.ok(guide.route?.path.every(p=>p.y===-5))
})

test('motor routes respect vehicle width and the edge of drivable land',()=>{
  const {network}=session({drivable:(_x,z)=>Math.abs(z)<.84})
  const a={x:-12,z:0},b={x:12,z:0}
  const bus=network.itinerary(a,b,{...car,w:2.54})
  assert.equal(bus.complete,true)
  assert.ok(bus.walk.length>1)
  const bicycle=network.itinerary(a,b,{...car,w:.74,bike:true})
  assert.equal(bicycle.complete,true)
  assert.equal(bicycle.walk.length,0)
})

test('the tracker idles when stationary and never publishes invalid bearings',()=>{
  const {guide,actor}=session()
  guide.set(target)
  assert.equal(guide.tick(actor,0),true)
  assert.equal(guide.tick(actor,300),false)
  const route=guide.route
  actor.yaw=0
  assert.equal(guide.tick(actor,600),true)
  assert.equal(guide.route,route)
  guide.mark({...target,y:NaN})
  assert.equal(guide.target,null)
  assert.equal(guide.info,null)
  guide.mark(null)
  guide.set({...target,x:Infinity})
  assert.equal(guide.personal,null)
})

test('a moving vehicle leaves a labelled, fixed waypoint without stopping traffic',()=>{
  const body:Wall={...car,x:18,z:3,rot:Math.PI/2,autonomous:true}
  const position={x:18,z:3,y:0}
  const vehicle={body,position,name:'校园巴士'}
  const {network,guide,actor,arrive}=session({walls:[body]})
  const waypoint=vehicleWaypoint(vehicle,network.ground)
  assert.equal(waypoint.label,'标记时位置 · 校园巴士')
  assert.ok(Math.abs(waypoint.z-1.05)<1e-6)
  guide.set(waypoint)
  guide.tick(actor,0)
  assert.equal(guide.info?.label,waypoint.label)
  assert.equal(body.autonomous,true)
  body.x=position.x=71
  assert.equal(waypoint.x,18)
  actor.pos={x:18,z:1.05}
  guide.tick(actor,500)
  assert.deepEqual(arrive,[waypoint.label])
  body.autonomous=false
  const parked=vehicleWaypoint(vehicle,network.ground)
  assert.equal(parked.label,vehicle.name)
  assert.equal(parked.x,71)
})

test('short routes announce a turn before arrival, with a stable final dismount',()=>{
  const streets={strips:{at:()=>[]}}
  const p={x:0,z:0},end={x:0,z:-11}
  for(const transfer of [false,true]){
    const path=[p,p,end]
    assert.equal(directions(streets,p,Math.PI,path,transfer)?.kind,'uturn')
    assert.equal(directions(streets,p,Math.PI/2,path,transfer)?.kind,'left')
    assert.equal(directions(streets,p,-Math.PI/2,path,transfer)?.kind,'right')
    assert.equal(directions(streets,p,0,path,transfer)?.kind,transfer?'walk':'arrive')
    assert.equal(directions(streets,end,Math.PI,[p,end],transfer)?.kind,transfer?'walk':'arrive')
  }
  const corner={x:4,z:0}
  const detour=[p,corner,{x:4,z:-4},{x:0,z:-4}]
  assert.equal(directions(streets,p,0,detour)?.kind,'right')
  const turn=directions(streets,p,Math.PI/2,detour)!
  assert.equal(turn.kind,'left')
  assert.equal(turn.gap,4)
})
