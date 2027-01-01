import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {getControlScheme,setControlScheme} from '../../../engine/controls'
import {boardHint} from '../src/content'
import {spawnPlayer,neutral} from '../src/state'
import {drive} from '../src/simulation/motion'
import {walkingSurface} from '../src/simulation/gestures'
import {Campus} from '../src/world/campus'
import {createPerson} from '../src/art/people/people'
import {BoardRide} from '../src/art/vehicles/boardRide'
import {Downhill,courseLength,coursePoint} from '../src/activities/sports/downhill'

test('the mount hint teaches the carve jump without losing legacy or touch controls',()=>{
  const previous=getControlScheme()
  try{
    for(const scheme of ['legacy','unified'] as const){
      setControlScheme(scheme)
      const key=scheme==='legacy'?'E':'F'
      assert.ok(boardHint(false,false)[1].includes('A/D + 空格转板'))
      assert.ok(boardHint(false,false)[1].endsWith(key+' 收板'))
      assert.ok(boardHint(false,true)[1].endsWith(key+' off'))
      assert.match(boardHint(false,true)[1],/A\/D \+ Space spin/)
      assert.match(boardHint(true,false)[1],/横推摇杆 \+ 跳跃转板/)
      assert.match(boardHint(true,true)[1],/Side \+ Jump/)
    }
  }finally{setControlScheme(previous)}
})

test('a committed left or right jump clears the shoes, catches once and settles at low and high frame rates',()=>{
  const world=new Campus(),hero=createPerson(0,true),point=new Vector3()
  for(const hz of [15,30,60,120])for(const side of [-1,1]){
    const p=spawnPlayer(),c=neutral(),pose=new BoardRide()
    p.ride={kind:'board',x:p.x,z:p.z,yaw:p.yaw}
    c.forward=1
    let turn=0,dip=0,caught=0,landed=0,crossed=false
    for(let n=0;n<284;n++){
      c.jump=n===120
      c.x=n>=120&&n<145?side:0
      drive(p,c,1/120,world,()=>{},false,false)
      if((n+1)%(120/hz))continue
      pose.update(p,p.y-walkingSurface(p.x,p.z))
      hero.pose('board',p.clock,.76,pose)
      hero.root.updateMatrixWorld(true)
      const {left,right}=hero.controls
      const front=left.ankle.getWorldPosition(point).y,rear=right.ankle.getWorldPosition(point).y
      if(!p.grounded){
        const angle=-side*pose.spin
        assert.ok(angle>=turn&&angle<=2*Math.PI+.001)
        turn=angle
        if(angle>1&&angle<2.15){
          assert.ok(front>.16&&rear>.19&&pose.drop>0)
          crossed=true
        }
        if(angle>6.28&&!caught)caught=p.clock
      }else{
        if(n>120&&!landed)landed=p.clock
        assert.ok(Math.abs(front-.087)<.01&&Math.abs(rear-.087)<.01)
        assert.equal(pose.spin,0)
        dip=Math.max(dip,pose.compression)
      }
    }
    assert.ok(crossed&&caught>0&&landed-caught>.055)
    assert.ok(dip>.56&&dip<=1)
    assert.equal(pose.compression,0)
  }
  hero.dispose()
})

test('drift, automatic ramps, low speed, limited headroom and a released turn stay straight',()=>{
  for(const seed of [{steer:.46},{jumpLock:0},{speed:1.1},{vy:1.9},{steer:0}]){
    const p=spawnPlayer(),pose=new BoardRide()
    Object.assign(p,{speed:6,steer:1,jumpLock:.24,vy:4,grounded:false},seed)
    for(let i=0;i<8;i++){
      p.clock=p.air=.08+i/30
      pose.update(p,.44)
      assert.equal(pose.spin,0)
    }
  }
  const p=spawnPlayer(),pose=new BoardRide()
  Object.assign(p,{speed:6,steer:1,jumpLock:.24,vy:4,grounded:false})
  for(let i=1;i<14;i++){
    p.clock=p.air=i/60
    p.steer-=.041
    pose.update(p,p.air*5)
    pose.update(p,p.air*5)
    assert.equal(pose.spin,0)
  }
})

test('descent keeps the same 17 catches, time and ghost while lane jumps turn the deck',()=>{
  function run(render:boolean){
    const p=spawnPlayer(),c=neutral(),b=new Downhill(),pose=new BoardRide(),spins:number[]=[]
    Object.assign(p,coursePoint(0))
    let frame=0,previous=0
    while(b.d<courseLength&&frame<4100){
      c.x=b.next?.side??0;c.jump=b.cue&&b.eta<.49
      b.step(p,c,1/60,++frame/60,()=>{})
      if(!render)continue
      pose.update(p,b.rise,b.side)
      if(p.grounded&&previous)spins.push(Math.sign(previous))
      previous=pose.spin
    }
    return {count:b.count,frame,trail:b.trail,spins}
  }
  const plain=run(false),shown=run(true)
  assert.equal(shown.count,17)
  assert.equal(shown.frame,plain.frame)
  assert.deepEqual(shown.trail,plain.trail)
  assert.deepEqual(shown.spins,[1,-1,1])
})

test('rising ground shortens the turn window and a reset clears the old board pose',()=>{
  function turn(climb:number){
    const pose=new BoardRide(),p=spawnPlayer()
    Object.assign(p,{grounded:false,jumpLock:.38,speed:10,steer:1})
    let caught=0
    for(let i=1;i<=41;i++){
      p.clock=p.air=i/60
      p.vy=5.65-15.8*p.air
      const gap=p.air*(5.65-7.9*p.air-climb)
      if(gap<=0)break
      pose.update(p,gap)
      if(Math.abs(pose.spin)>6.28&&!caught)caught=p.air
    }
    pose.reset()
    assert.equal(pose.spin,0)
    assert.equal(pose.front+pose.rear+pose.compression,0)
    return caught
  }
  const uphill=turn(.94)
  assert.ok(uphill>0&&uphill<turn(0)-.054)
  assert.equal(turn(2.1),0)
})
