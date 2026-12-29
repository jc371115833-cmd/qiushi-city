import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {clone} from 'three/addons/utils/SkeletonUtils.js'
import {makeBicycle} from './bicycle'
import {rider} from './cycling.js'
import {asset} from '../../../assets/catalog.js'
import {WALK} from '../../../engine/physics/walking'
import {createJumpPose} from '../../../engine/physics/jump.js'
import {dress} from '../../../engine/avatar/appearance.js'
import {loadPortraits,updatePortrait} from '../../../engine/avatar/faces.js'
import type {Profile} from '../../../gameplay/profile'
import {ground,dist,track,walkers,type Point} from './campus'
import {runnerAt,runners} from './track'
import {bankRunner} from './river-route'
import type {Game} from './game'
import {staff,reporter,type Desk} from './gazette'

export async function actors(scene:T.Scene,g:Game,profile:Profile){
  const [{scene:model,animations}]=await Promise.all([
    new GLTFLoader().loadAsync(asset('character/student.glb')),loadPortraits()
  ])
  const bicycle=makeBicycle()
  const cycles=g.bikes.map(()=>bicycle.parked.clone())
  scene.add(...cycles,bicycle.root)
  // Animations and contiguous clothing pieces are from the bundled Casual Walker rig.
  model.scale.setScalar(.98)
  model.traverse(o=>{
    if(o instanceof T.Mesh)o.castShadow=o.receiveShadow=true
    if(o instanceof T.SkinnedMesh)o.frustumCulled=false
  })
  const crowd=Array.from({length:4},(_,i)=>{
    const root=clone(model)
    dress(root,[1,6,3,2][i],{npc:true,face:i,gear:i===1?'cap':'bag'})
    const bag=root.getObjectByName('Daypack')!
    const hat=root.getObjectByName('Baseball_cap')!
    root.scale.setScalar(.9+i*.035)
    scene.add(root)
    const mixer=new T.AnimationMixer(root)
    const walk=mixer.clipAction(T.AnimationClip.findByName(animations,'walk')!).play()
    const run=mixer.clipAction(T.AnimationClip.findByName(animations,'run')!).play()
    run.paused=true
    return {root,mixer,walk,run,hat,bag}
  })
  // Use a stationary character for each local desk, independent of the
  // moving crowd. Only people within earshot need to turn toward the reader.
  const editors=staff.map((desk,i)=>{
    const root=clone(model),at=reporter(desk)
    dress(root,[5,6,7][i],{npc:true,face:[3,2,0][i],gear:i===1?'cap':i===2?'bag':''})
    root.scale.setScalar([.978,.961,1][i])
    root.position.set(at.x,ground(desk.x,desk.z)+.041,at.z)
    const forward=desk.face===1?0:Math.PI
    root.rotation.y=forward
    root.visible=false;scene.add(root)
    const rig=new T.AnimationMixer(root)
    rig.clipAction(T.AnimationClip.findByName(animations,'idle')!).play()
    rig.update(1.91*i)
    return {desk,at,root,rig,forward}
  })
  function staffAt(dt:number,interview?:Desk,quiet=false){
    for(const {root,desk,at,forward,rig} of editors){
      const here=desk===interview
      root.visible=here||!quiet&&!g.room&&!g.voyage&&dist(g,at)<55
      if(!root.visible)continue
      const meet=dist(g,at)<5&&(g.z-desk.z)*desk.face>.24
      const facing=here?forward-.17:meet?Math.atan2(g.x-at.x,g.z-at.z):forward
      const turn=facing-root.rotation.y
      root.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*(here?1:1-Math.exp(-6*dt))
      rig.update(dt)
      updatePortrait(root,dt,here||meet)
    }
  }
  const mixer=new T.AnimationMixer(model)
  const motion=(name:string)=>mixer.clipAction(T.AnimationClip.findByName(animations,name)!).play()
  const walk=motion('walk'),idle=motion('idle'),run=motion('run')
  const rig=rider(model),leap=createJumpPose(model)
  scene.add(model)
  let phase=0,signature=''
  // A sculpt may change without changing the outfit or base face. Resolve
  // the whole appearance on profile refresh, never in the animation loop.
  function applyPortrait(){
    const {look,face,portrait}=profile
    const next=JSON.stringify([look,face,portrait])
    if(signature===next)return
    leap.reset();rig.reset()
    dress(model,look,{face,portrait})
    signature=next
  }
  applyPortrait()
  const orient=(o:T.Object3D,p:Point,yaw:number)=>{
    const {x,z}=p
    const dy=ground(x+Math.sin(yaw)*.55,z-Math.cos(yaw)*.55)-ground(x-Math.sin(yaw)*.55,z+Math.cos(yaw)*.55)
    o.position.set(x,ground(x,z)+.01,z)
    o.rotation.set(-Math.atan2(dy,1.1),Math.PI-yaw,0,'YXZ')
  }
  function animate(dt:number,time:number,hide:boolean,cart?:T.Group){
    const running=g.speed>WALK.speed*1.12
    if(!g.inVehicle)phase+=dt*Math.abs(g.speed)*(running?1.83:3.64)
    cycles.forEach((cycle,i)=>{
      cycle.visible=g.riding!==i
      if(cycle.visible)orient(cycle,g.bikes[i],g.bikes[i].yaw)
    })
    let crank=0
    bicycle.root.visible=g.onBike
    if(g.onBike){
      orient(bicycle.root,g,g.facing)
      bicycle.root.rotation.z=g.cycle.lean
      crank=bicycle.pose(g.rolled,g.steer)
    }
    let n=0
    // Reuse the walking rig pool. The western sports field and the busy
    // paths around the clock tower are never simultaneously in view.
    const runner=(x:number,y:number,z:number,yaw:number,distance:number,phase:number)=>{
      const {root,mixer,walk,run,bag,hat}=crowd[n++]
      root.visible=true;bag.visible=false;hat.visible=n===2
      root.position.set(x,y+.035,z);root.rotation.y=yaw
      walk.setEffectiveWeight(0);run.setEffectiveWeight(1)
      run.time=run.getClip().duration*((distance/3.12+phase)%1)
      mixer.update(dt)
    }
    if(g.voyage){
      for(let i=0;i<8&&n<crowd.length;i++){
        const p=bankRunner(i,g.voyage.elapsed)
        if(dist(p,g.voyage)<96)runner(p.x,p.y,p.z,p.yaw,p.distance,i*.27)
      }
    }else if(!g.room&&dist(g,track)<116)for(const r of runners){
      const {x,z,yaw,distance}=runnerAt(r,time)
      runner(x,ground(x,z),z,yaw,distance,r.phase)
    }
    if(!g.voyage)for(const {a,b} of walkers){
      const t=(time*1.32/dist(a,b)+Math.abs(a.x)*.214)%2
      const x=a.x+(b.x-a.x)*(1-Math.abs(t-1)),z=a.z+(b.z-a.z)*(1-Math.abs(t-1))
      if(Math.hypot(x-g.x,z-g.z)>60||g.room)continue
      const {root,mixer,walk,run,bag,hat}=crowd[n++]
      walk.setEffectiveWeight(1);run.setEffectiveWeight(0)
      bag.visible=n%2===1;hat.visible=n!==2
      root.visible=true;root.position.set(x,ground(x,z),z)
      root.rotation.y=Math.atan2(b.x-a.x,b.z-a.z)+(t>=1?Math.PI:0)
      mixer.update(dt)
      if(n===crowd.length)break
    }
    for(;n<crowd.length;n++)crowd[n].root.visible=false
    model.visible=!hide
    if(hide)return
    leap.reset();rig.reset()
    const moving=!g.inVehicle&&Math.abs(g.speed)>.12
    idle.setEffectiveWeight(moving?0:1)
    walk.setEffectiveWeight(moving&&!running?1:0)
    run.setEffectiveWeight(moving&&running?1:0)
    for(const clip of [walk,run]){
      clip.paused=true
      clip.time=(phase/(Math.PI*2)%1)*clip.getClip().duration
    }
    mixer.update(dt)
    updatePortrait(model,dt)
    if(cart&&g.tour){
      rig.drive(g.tour.steering)
      model.position.copy(cart.position);model.quaternion.copy(cart.quaternion)
    }else if(g.onBike){
      rig.apply(crank,g.steer)
      model.position.copy(bicycle.root.position);model.quaternion.copy(bicycle.root.quaternion)
    }else{
      leap.apply(g.lift,g.leap.tuck,g.leap.compression)
      model.position.set(g.x,g.height+.02,g.z)
      model.rotation.set(0,Math.PI-g.facing,0,'YXZ')
    }
  }
  return {animate,applyPortrait,model,staffAt}
}
