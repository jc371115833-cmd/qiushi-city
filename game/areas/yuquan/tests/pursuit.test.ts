import {test} from 'node:test'
import {strict as assert} from 'node:assert'
import {Campus} from '../src/world/campus'
import {Game,ESCAPE_TIME} from '../src/game'
import {STOP_SECONDS} from '../../../gameplay/pursuit'
import {driverEye,spotted,traceSight,visionFan} from '../src/simulation/sight'
import {groundY} from '../src/world/relief'
import {alertLevel,visibility} from '../src/simulation/pursuit'
import {cleanPass,playerContact,solidBody} from '../src/simulation/patrolMotion'
import {vehicleSpecs} from '../src/simulation/vehicleSpecs'
import {neutral} from '../src/state'
import {blocksLine} from '../src/world/streets/perimeter'
import {PLACES} from '../src/world/places'
import {abs,dist,Grid,move,PI,rect,xy} from '../src/math'

const world=new Campus()
const base=xy(169,-161)
const guard={...base,yaw:0,range:32}
const at=(x:number,z:number)=>({x,z,y:groundY(x,z)})
function waiting(w=world){
  const g=new Game(w)
  g.summon('coupe',true,base,0)
  g.horn();g.horn();g.tick(1/60,neutral())
  return g
}

test('玉泉巡逻车与步巡同样原地拦停两秒，不传送、不丢车，暂停不扣时',()=>{
  const g=waiting(),dt=1/60
  const ride=g.p.ride
  for(let i=0;i<720&&!g.stopRemaining;i++)g.tick(dt,neutral())
  assert.equal(g.stopRemaining,STOP_SECONDS)
  assert.ok(g.heatLevel&&ride)
  const {x,y,z}=g.p
  g.tick(0,neutral())
  g.toggleRide()
  g.rescue()
  assert.ok(!g.start('race')&&!g.summon('board')&&!g.travel(PLACES[1]))
  const held={...neutral(),forward:1,jump:true}
  for(let i=1;i<120;i++)g.tick(dt,held)
  assert.ok(g.stopRemaining>0)
  assert.equal(g.currentSpeed,0)
  g.tick(dt,held)
  assert.equal(g.stopRemaining,0)
  assert.equal(g.heatLevel,0)
  assert.equal(g.crowd.police.length,0)
  assert.deepEqual([g.p.x,g.p.y,g.p.z],[x,y,z])
  assert.equal(g.p.ride,ride)
  g.tick(dt,{...neutral(),forward:1})
  assert.ok(g.currentSpeed>0)
})

test('四种载具低速碰撞与首次高速碰撞不报警，连续高速碰撞启动巡逻车',()=>{
  for(const kind of ['bike','scooter','board','coupe'] as const){
    const w=new Campus(false),g=new Game(w)
    assert.ok(g.summon(kind,true,base,0))
    const {x,z}=g.p
    w.solid(rect(x,z-vehicleSpecs[kind].length*.486-.1,5,.08),5,'测试围挡')
    for(const [speed,level] of [[6,0],[10,0],[10,1]]){
      Object.assign(g.p,{x,z,yaw:0,vx:0,vz:-speed,speed})
      g.events.length=0
      for(let i=0;i<38;i++)g.tick(1/60,neutral())
      assert.equal(g.events.filter(e=>e.type==='sfx'&&e.name==='crash').length,1,kind)
      assert.equal(g.heatLevel,level,kind)
    }
    assert.equal(g.crowd.police.length,1,kind)
  }
})

test('路锥按车速计入追逐，同帧撞倒一排只算一次',()=>{
  const g=new Game(new Campus(false)),dt=1/60
  assert.ok(g.summon('coupe',true,base,0))
  const cones=g.park.things.filter(t=>t.kind==='cone'&&!t.course).slice(0,6)
  assert.equal(cones.length,6)
  for(const [i,speed] of [7.5,10,10].entries()){
    const pair=cones.slice(i*2,i*2+2)
    for(const t of pair)g.park.reset(t,g.p.x,g.p.z-.5)
    Object.assign(g.p,{vx:0,vz:-speed,speed})
    g.tick(dt,neutral())
    assert.ok(pair.every(t=>t.knocked))
    assert.equal(g.heatLevel,i===2?1:0)
    for(let j=0;j<35;j++)g.tick(dt,neutral())
  }
})

test('patrol vision has a front sector, close rear awareness and weather-dependent range',()=>{
  assert.deepEqual([0,1,34,34.1,68,68.1,100].map(alertLevel),[0,1,1,2,2,3,3])
  const range=visibility(66,13,'sun')
  assert.ok(visibility(66,21,'mist')<visibility(66,13,'mist'))
  assert.ok(visibility(66,13,'mist')<visibility(66,13,'rain'))
  assert.ok(visibility(66,13,'rain')<range)
  assert.ok(spotted(world,guard,at(169,-190)))
  assert.ok(!spotted(world,guard,at(169,-194)))
  assert.ok(!spotted(world,guard,at(169,-153)))
  assert.ok(spotted(world,guard,at(169,-155)))
  assert.ok(!spotted(world,guard,at(191,-161)))
  const high=at(169,-171);high.y+=6.6
  assert.ok(!spotted(world,guard,high))
  const fan=visionFan(world,guard)
  assert.equal(fan.length,31)
  assert.ok(abs(dist(guard,fan[9])-32)<.01)
  assert.ok(dist(guard,fan[24])<7)
})

test('a thin wall cuts the HUD fan and observation equally, an arcade can be seen through',()=>{
  const w=new Campus(false),q=at(169,-181)
  w.solid(rect(169,-171,9.31,.06),5.4,'门廊',3.9)
  w.solid(rect(169,-166,9.31,.054),.728,'矮挡')
  assert.equal(spotted(w,guard,q),true)
  const eye=driverEye(base)
  assert.ok(traceSight(w,eye,{...q,y:q.y+6.3})<19.8)
  w.solid(rect(169,-173,9.31,.04),3.6,'院墙')
  assert.equal(spotted(w,guard,q),false)
  assert.ok(abs(dist(guard,visionFan(w,guard)[9])-11.98)<.001)
  w.post(169,-164,.263,2.9,'树干')
  assert.ok(abs(dist(guard,visionFan(w,guard)[9])-2.737)<.001)
  assert.ok(spotted(w,guard,at(174,-168)))
})

test('an intervening ridge blocks a straight sightline without walls',()=>{
  const terrain={walls:new Grid(16),circles:new Grid(13)} as Campus
  const car={x:325,z:-628,yaw:PI*.75,range:38},p=move(car,car.yaw,37.4)
  assert.equal(spotted(terrain,car,at(p.x,p.z)),false)
})

test('a hidden player can change direction without changing a shared report or a search route',()=>{
  const w=new Campus(false),g=waiting(w),team=g.crowd.patrol,t=team.cars[0]
  Object.assign(t,{x:169,z:-168,yaw:PI,v:0})
  w.solid(rect(169,-164,37,.21),6.1,'实墙')
  const step=()=>g.crowd.pursuit(g.p,16,1/60,13,'sun')
  const original={...team.last!}
  Object.assign(g.p,at(174,-159))
  for(let i=0;i<56;i++)assert.equal(step().seen,false)
  assert.equal(t.mode,'search')
  assert.deepEqual(team.last,original)
  assert.deepEqual(t.destination,base)
  assert.equal(team.ring(g.p),0)
  assert.equal(t.brakeTime,0)
  Object.assign(g.p,at(160,-149))
  assert.equal(step().seen,false)
  assert.deepEqual(team.last,original)
  Object.assign(g.p,at(169,-183))
  Object.assign(t,{x:169,z:-168,yaw:0})
  assert.ok(step().seen)
  assert.equal(team.unseen,0)
  assert.equal(team.last!.z,g.p.z)
  assert.equal(t.mode,'follow')
})

test('backup cuts ahead from a moving report and a stationary cart cannot count as a clean pass',()=>{
  const g=waiting(),team=g.crowd.patrol,p=g.p
  p.vz=-13;p.speed=13
  for(let i=0;i<99;i++)g.crowd.pursuit(p,99,1/60,12,'sun')
  assert.deepEqual(team.cars.map(t=>t.role),['tail','cut','ahead'])
  assert.equal(team.cars[2].mode,'intercept')
  assert.ok(team.cars[2].destination!.z<p.z-12)
  p.vz=0;p.speed=0
  assert.ok(!cleanPass(team.cars[2],p,world))
  g.clearHeat()
  assert.equal(team.cars.length,0)
  assert.equal(team.last,undefined)
  assert.equal(team.unseen,0)
})

test('high speed centre hits recoil and separate, clean close passes refill boost once',()=>{
  // The cart steers toward the player during the approach. Check the actual
  // passing gap as well as the initial offset on the shared coupe chassis.
  for(const offset of [0,.5,2.4,4]){
    const g=waiting(),p=g.p,t=g.crowd.police[0]
    Object.assign(t,{x:p.x+offset,z:p.z-17,v:10,yaw:PI})
    p.speed=30;p.vz=-30;p.boost=1
    let low=Infinity,gap=Infinity
    for(let j=0;j<93;j++){
      g.tick(1/60,{...neutral(),forward:1})
      low=Math.min(low,p.speed)
      gap=Math.min(gap,dist(p,t))
      assert.ok(!playerContact(t,p))
      assert.ok(!solidBody(world,t))
    }
    assert.ok(t.z>p.z+5,'a cart must not get carried on the bumper')
    if(offset<1){
      assert.equal(t.passing,'hit')
      assert.ok(low<21)
      assert.ok(g.events.some(e=>e.type==='shake'))
    }else if(offset<3){
      assert.ok(gap<2.5)
      assert.equal(t.passing,'bonus')
      assert.ok(g.trick.includes('极限错车'))
      assert.ok(p.boost>22)
      assert.equal(cleanPass(t,p,world),false)
    }else assert.equal(t.passing,'clear')
  }
})

test('the unlocked bell brakes a nearby cart without cancelling a chase or resetting its cooldown',()=>{
  const g=waiting(),t=g.crowd.police[0]
  Object.assign(t,{x:g.p.x+.32,z:g.p.z-3.92,yaw:PI,v:1.1})
  g.soundwave=true;g.journal.lunchBest=5;g.capture=.5
  g.horn()
  assert.equal(t.brakeTime,1.28)
  assert.equal(g.echo,3.5)
  for(let j=0;j<20;j++)g.tick(1/60,neutral())
  assert.ok(t.braking)
  assert.equal(t.v,0)
  assert.ok(g.capture<.35)
  g.horn()
  assert.ok(t.brakeTime<1&&g.heatLevel>0)
})

test('a chaser in clear view cannot be escaped on distance progress alone',()=>{
  const g=waiting(),t=g.crowd.police[0]
  Object.assign(t,{x:g.p.x,z:g.p.z-30,yaw:PI,v:0})
  g.hour=12;g.cooling=ESCAPE_TIME-.001
  g.tick(1/60,neutral())
  assert.ok(g.seen&&g.heatLevel>0&&g.cooling<ESCAPE_TIME)
  assert.equal(g.journal.escaped,0)
  assert.equal(g.travel(PLACES[2]),false)
})

test('stationary reports across the campus do not drive through buildings or a perimeter',()=>{
  const g=new Game(world),c=g.crowd,failures:string[]=[]
  for(const place of PLACES){
    g.travel(place);c.patrol.reset()
    let count=0
    for(let j=0;j<240&&count<64;j++){
      const before=c.police.length?xy(c.police[0].x,c.police[0].z):null
      const result=c.pursuit(g.p,30,1/30,12,'sun')
      const t=c.police[0]
      assert.ok(t,place.name)
      assert.ok(!solidBody(world,t),place.name)
      if(before)assert.equal(blocksLine(before,t),false,place.name)
      if(result.near)count++
    }
    if(count<64)failures.push(place.name)
  }
  // Fenced courts and protected entrances are legitimate cover.
  assert.ok(failures.length<PLACES.length*.054,failures.join('、'))
})
