import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Scene,TextureLoader,Texture} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {loadPortraits} from '../../../engine/avatar/faces.js'
import {SIM_STEP as dt} from '../../../engine/timing'
import {passable} from '../src/campus'
import {Game} from '../src/game'
import {restore} from '../src/journal'
import {mountainPatrol} from '../src/patrol'

test('之江巡逻只计实际命中和高速碰撞，隔墙可脱离，拦停后恢复控制且不写入手记',async t=>{
  // Exercise the real skinned guard and clips. Only canvas painting and
  // image decoding are unavailable to the Node runner.
  const brush=new Proxy({},{get:()=>()=>{}})
  const globals={self:globalThis,createImageBitmap:async()=>({}),Path2D:class{},
    document:{createElement:()=>({getContext:()=>brush})}}
  for(const [name,value] of Object.entries(globals)){
    const previous=Object.getOwnPropertyDescriptor(globalThis,name)
    Object.defineProperty(globalThis,name,{value,configurable:true})
    t.after(()=>{
      if(previous)Object.defineProperty(globalThis,name,previous)
      else Reflect.deleteProperty(globalThis,name)
    })
  }
  t.mock.method(TextureLoader.prototype,'loadAsync',async()=>new Texture())
  t.mock.method(GLTFLoader.prototype,'loadAsync',function(this:GLTFLoader,path:string){
    const bytes=readFileSync(new URL('../../../assets/'+path,import.meta.url))
    return this.parseAsync(Uint8Array.from(bytes).buffer,'')
  })
  await loadPortraits()
  const g=new Game(restore(null)),scene=new Scene()
  let visible=false
  const patrol=g.patrol=await mountainPatrol(g,scene,()=>{},()=>{},s=>{visible=s?.bearing!==undefined})
  function tick(seconds:number,forward=0){
    for(let t=0;t<seconds;t+=dt)g.step(dt,{forward,right:0,run:false})
  }
  tick(dt)
  assert.ok(g.mark())
  const student=g.classmates.visible.find(p=>p.position.x===52)!
  for(const kind of ['wave','punch','kick'] as const){
    g.x=52-(kind==='kick'?1.9:.85);g.z=student.position.z;g.yaw=Math.PI/2
    assert.ok(g.perform(kind))
    tick(.55)
    assert.equal(patrol.active,kind==='kick')
    if(kind==='wave')tick(1.7)
    if(kind==='punch'){
      // Follow the walker after their short sprint, still inside the six-second window.
      tick(4.25)
      assert.ok(student.panic>0)
      tick(.7)
      assert.equal(student.panic,0)
    }
  }
  assert.ok(visible&&patrol.blocked()&&!g.travel('gate')&&!g.recall()&&!g.borrow(0))
  assert.equal(restore(JSON.stringify(g.journal)).bookmark?.x,g.journal.bookmark?.x)
  assert.ok(!JSON.stringify(g.journal).includes('patrol'))
  const guard=scene.getObjectByName('校园巡逻员')!
  for(let i=0;i<6/dt&&!patrol.stopped;i++){
    tick(dt)
    assert.ok(passable(guard.position.x,guard.position.z))
  }
  const {x,z}=g
  assert.ok(patrol.stopped&&!g.perform('punch')&&!g.jump())
  tick(1,1)
  assert.deepEqual([g.x,g.z],[x,z])
  tick(1.1)
  assert.ok(!patrol.active&&!guard.visible&&g.recall())

  function benchImpact(speed:number){
    Object.assign(g,{x:59,z:73.02,yaw:0,facing:0})
    Object.assign(g.cycle,{speed,vx:0,vz:-speed,yaw:0})
    tick(.1)
    assert.equal(g.speed,0)
    tick(.5)
  }
  g.startRace()
  benchImpact(12);benchImpact(12)
  assert.ok(!patrol.active)
  assert.ok(g.borrow(0))
  benchImpact(5);benchImpact(12)
  assert.ok(!patrol.active)
  benchImpact(12)
  assert.ok(patrol.active&&visible)
  // Put the player on the opposite side of the solid bench.
  g.z=70.9
  tick(.1)
  assert.ok(!visible)
  tick(8.1)
  assert.ok(!patrol.active&&!guard.visible)
  assert.ok(g.travel('gate'))
})
