import test from 'node:test'
import assert from 'node:assert/strict'
import {Group} from 'three'
import {createFlightSpace} from '../../../engine/flight/roamingSpace'
import {FlightSuit} from '../../../engine/flight/flightSuit'
import {FlightView} from '../../../engine/flight/flightView'
import {bindPlayKeys,setWorkshopKey} from '../../../platform/gameKeys'
import {publishModules,type Options} from '../../../platform/workshop/access'
import {watchFlight} from '../../../ui/workshop/flight'

test('未安装只提示工坊，热键和设置实时生效，禁用后迟到的导入不会复活机甲',async t=>{
  const target=new EventTarget()
  class NodeStub{}
  const globals={window:target,document:{querySelector:()=>null},HTMLElement:NodeStub,Element:NodeStub}
  for(const [key,value] of Object.entries(globals)){
    const descriptor=Object.getOwnPropertyDescriptor(globalThis,key)
    Object.defineProperty(globalThis,key,{value,configurable:true})
    t.after(()=>{
      if(descriptor)Object.defineProperty(globalThis,key,descriptor)
      else Reflect.deleteProperty(globalThis,key)
    })
  }
  let prompts=0,loads=0,installs=0,toggles=0,disposals=0
  target.addEventListener('qiushi-workshop',()=>prompts++)
  bindPlayKeys(()=>true,()=>{})
  const press=(code:string,repeat=false)=>target.dispatchEvent(
    Object.assign(new Event('keydown',{cancelable:true}),{code,repeat}))
  const enable=(settings:Options)=>publishModules(new Map([['lingxiao',{settings,assets:{}}]]))
  const disable=()=>publishModules(new Map())
  const slot=watchFlight((_module,settings,signal)=>{
    installs++
    return {settings,signal,toggle(){toggles++},dispose(){disposals++}}
  },async()=>{loads++;return {} as typeof import('../index')})
  t.after(()=>{disable();setWorkshopKey(undefined)})
  press('Digit8')
  press('Numpad8',true)
  assert.deepEqual([prompts,loads],[1,0])
  enable({})
  disable()
  await Promise.resolve()
  assert.equal(installs,0)
  enable({animation:false,volume:16,effects:false,hotkey:'F7'})
  await Promise.resolve()
  const first=slot.current!
  assert.deepEqual(first.settings,{animation:false,volume:16,effects:false,hotkey:'F7'})
  assert.equal(press('Digit8'),true)
  assert.equal(press('F7'),false)
  press('F7',true)
  enable({hotkey:'F9',volume:32})
  assert.equal(slot.current,first)
  assert.equal(first.settings.volume,32)
  assert.equal(press('F7'),true)
  assert.equal(press('F9'),false)
  disable()
  assert.ok(first.signal.aborted)
  assert.equal(slot.current,undefined)
  press('Digit8')
  assert.deepEqual([loads,installs,toggles,disposals,prompts],[2,1,2,1,2])
})

test('飞越湖面或建筑时禁用会落到步行区，归零速度并解除自动引导',()=>{
  const permitted=(x:number,z:number)=>Math.hypot(x,z)<30&&x>=0
  const space=createFlightSpace({colliders:[{x:1,z:0,w:5,d:5,h:8}],
    surfaceHeight:()=>2,permitted,airspace:()=>true})
  for(const x of [-7,1,12]){
    const p={x,y:20,z:0,vx:12,vy:-15,vz:2,speed:20,yaw:1,steer:1,lean:1,tilt:1,
      gliding:true,grounded:false,boosting:true}
    assert.ok(space.disarm(p))
    assert.ok(permitted(p.x,p.z)&&!space.hit(p.x,p.z,.38,p.y))
    assert.ok(p.grounded&&!p.boosting&&!p.gliding&&!space.guiding)
    assert.deepEqual([p.y,p.vx,p.vy,p.vz,p.speed,p.steer,p.lean,p.tilt],[2.005,0,0,0,0,0,0,0])
    if(x===12)assert.deepEqual([p.x,p.z],[12,0])
  }
})

test('卸载移除机甲场景和特效，不触碰其他角色',()=>{
  const scene=new Group(),walker=new Group()
  const view=new FlightView()
  scene.add(walker,view.root)
  view.dispose()
  assert.deepEqual(scene.children,[walker])
  assert.equal(view.root.children.length,0)
})

test('关闭动画和特效会立即完成穿甲且起飞不震屏，保留驾驶和活动限制',()=>{
  let onFoot=false,shakes=0
  const p={x:0,y:0,z:0,vx:0,vy:0,vz:0,speed:0,yaw:1,steer:0,lean:0,tilt:0,
    gliding:false,grounded:true,boosting:false}
  const world=createFlightSpace({colliders:[],surfaceHeight:()=>0,permitted:()=>true})
  const suit=new FlightSuit({p,world,groundY:world.groundY,available:()=>onFoot,blocked:()=>!onFoot,
    sfx(){},toast(){},send(){shakes++}},{hotkey:'8',effects:false,animation:false,volume:0})
  suit.toggle()
  assert.equal(suit.active,false)
  onFoot=true
  suit.toggle()
  suit.control({x:0,forward:0,yaw:1,pitch:0,fast:false,jump:false,brake:false,look:false,
    aim:false,release:false,chest:false,chestRelease:false},1/60)
  assert.equal(suit.phase,'ready')
  assert.equal(suit.targets.length,4)
  suit.toggle()
  assert.ok(suit.airborne)
  assert.equal(shakes,0)
})
