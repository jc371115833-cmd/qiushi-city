import * as T from 'three'
import {makePersonal} from '../../../engine/vehicles/personal'
import {wheelRadius} from '../../../engine/vehicles/cycleFit'
import {rider} from './cycling.js'
import {loadStudentModel} from '../../../engine/avatar/studentModel'
import {createJumpPose} from '../../../engine/physics/jump.js'
import {walkingBuild} from '../../../engine/avatar/physique'
import {syncHazumi} from '../../../engine/avatar/hazumi'
import {syncGuest} from '../../../engine/avatar/guests'
import {visiblePortrait} from '../../../engine/avatar/selection'
import {dress,prepareCampusPortraits} from '../../../engine/avatar/appearance.js'
import {createGesture} from '../../../engine/avatar/gestures.js'
import {createGait,firstPersonLimbs,footPlant,MODEL_SCALE,strideLength} from '../../../engine/avatar/walker.js'
import {updatePortrait} from '../../../engine/avatar/faces.js'
import type {Profile} from '../../../gameplay/profile'
import {ground,dist,type Point} from './campus'
import {crowdSize} from './classmates'
import {reactionFrame,type Response} from '../../../gameplay/reaction'
import {bankRunner} from './river-route'
import type {Game} from './game'
import {staff,reporter,type Desk} from './gazette'

export async function actors(scene:T.Scene,g:Game,profile:Profile){
  const [{create,animations}]=await Promise.all([loadStudentModel(),prepareCampusPortraits(profile.portrait)])
  function student(proportion=1){
    const root=create()
    root.scale.setScalar(MODEL_SCALE*proportion)
    root.traverse(o=>{if(o instanceof T.SkinnedMesh)o.frustumCulled=false})
    return root
  }
  const body=student(),model=new T.Group()
  model.add(body)
  const cycles=g.bikes.map(b=>makePersonal(b.kind))
  scene.add(...cycles.map(c=>c.root))
  const crowd=Array.from({length:crowdSize},(_,i)=>{
    const proportion=.92+i*.035,root=student(proportion)
    dress(root,[1,6,3,2][i],{npc:true,face:i,gear:i===1?'cap':'bag'})
    const bag=root.getObjectByName('Daypack')!
    const hat=root.getObjectByName('Baseball_cap')!
    scene.add(root)
    const mixer=new T.AnimationMixer(root)
    const walk=mixer.clipAction(T.AnimationClip.findByName(animations,'walk')!).play()
    const run=mixer.clipAction(T.AnimationClip.findByName(animations,'run')!).play()
    const idle=mixer.clipAction(T.AnimationClip.findByName(animations,'idle')!).play()
    walk.paused=run.paused=true
    return {root,mixer,walk,run,idle,hat,bag,proportion,gesture:createGesture(root)}
  })
  // Use a stationary character for each local desk, independent of the
  // moving crowd. Only people within earshot need to turn toward the reader.
  const editors=staff.map((desk,i)=>{
    const root=student([1,.98,1.02][i]),at=reporter(desk)
    dress(root,[5,6,7][i],{npc:true,face:[3,2,0][i],gear:i===1?'cap':i===2?'bag':''})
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
  const mixer=new T.AnimationMixer(body),build=walkingBuild(body)
  const motion=(name:string)=>mixer.clipAction(T.AnimationClip.findByName(animations,name)!).play()
  const walk=motion('walk'),idle=motion('idle'),run=motion('run')
  const rig=rider(model),leap=createJumpPose(body),gesture=createGesture(model)
  const gait=createGait(),left=footPlant(body,'_L'),right=footPlant(body,'_R')
  function resetPose(){
    rig.reset();gesture.reset();left.restore();right.restore();leap.reset();build.restore()
  }
  let sleeves:ReturnType<typeof firstPersonLimbs>|undefined,legs:typeof sleeves
  scene.add(model)
  let signature=''
  // A sculpt may change without changing the outfit or base face. Resolve
  // the whole appearance on profile refresh, never in the animation loop.
  function applyPortrait(){
    const {look,face}=profile
    const portrait=visiblePortrait(profile.portrait)
    const next=JSON.stringify([look,face,portrait])
    if(signature===next)return
    resetPose()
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
  function animateCampus(dt:number){
    const crank=g.rolled*1.28
    cycles.forEach(({root,update},i)=>{
      const bike=g.bikes[i]
      if(g.riding!==i){orient(root,bike,bike.yaw);return}
      orient(root,g,g.facing)
      root.position.y+=g.lift
      root.rotation.z=g.cycle.lean
      update(g.rolled/wheelRadius[bike.kind],g.steer,crank)
    })
    let n=0
    const pedestrian=(x:number,y:number,z:number,yaw:number,distance:number,phase?:number,
      action?:Response,fleeing=false)=>{
      const {root,mixer,walk,run,idle,bag,hat,gesture,proportion}=crowd[n++]
      const athlete=phase!==undefined,running=athlete||fleeing
      root.visible=true;bag.visible=!athlete&&n%2===1;hat.visible=athlete?n===2:n!==2
      root.position.set(x,y+(running?.035:0),z);root.rotation.set(0,yaw,0,'YXZ')
      gesture.reset()
      walk.setEffectiveWeight(!action&&!running?1:0)
      run.setEffectiveWeight(!action&&running?1:0)
      idle.setEffectiveWeight(action?1:0)
      const clip=running?run:walk
      const stride=strideLength(running?1:0)*proportion
      clip.time=clip.getClip().duration*((distance/stride+(phase??n*.27))%1)
      mixer.update(dt)
      if(action?.kind==='fall'){
        const {down,lift}=reactionFrame(action)
        root.rotation.x=-1.46*down
        root.position.y+=.158*down+lift
        gesture.apply('hit',Math.min(.27,action.time),false)
      }else if(action)gesture.apply(action.kind,action.time,false)
    }
    if(g.voyage){
      for(let i=0;i<8&&n<crowd.length;i++){
        const p=bankRunner(i,g.voyage.elapsed)
        if(dist(p,g.voyage)<96)pedestrian(p.x,p.y,p.z,p.yaw,p.distance,i*.27)
      }
    }else if(!g.room)for(const {position:p,yaw,distance,runner,action,panic} of g.classmates.visible){
      pedestrian(p.x,p.y,p.z,yaw,distance,runner?.phase,action,panic>0)
    }
    for(;n<crowd.length;n++)crowd[n].root.visible=false
  }
  function animate(dt:number,hide:boolean,firstPerson:boolean,cart?:T.Group,pilotYaw?:number){
    const {motion,running,phase}=gait.step(g.inVehicle||pilotYaw!==undefined?0:Math.abs(g.speed),dt)
    const crank=g.rolled*1.28
    model.visible=!hide
    const action=g.interaction.action
    const riding=g.onBike&&Math.cos(g.facing-g.yaw)>.78
    const hands=firstPerson&&(!!action||riding),feet=hands&&(action?.kind==='kick'||g.rideKind==='board')
    if(hands)sleeves??=firstPersonLimbs(model,scene,/^(upperarm|forearm|hand|thumb|index|middle|ring|pinky)/)
    if(feet)legs??=firstPersonLimbs(model,scene,/^(thigh|calf|foot|toe)/)
    if(!hands)sleeves?.(false)
    if(!feet)legs?.(false)
    if(hide&&!hands)return
    resetPose()
    const compression=action||g.inVehicle?0:g.leap.compression
    const moving=g.inVehicle?0:motion*(1-Math.max(T.MathUtils.smoothstep(g.leap.tuck,0,.68),compression))
    idle.setEffectiveWeight(1-moving)
    walk.setEffectiveWeight(moving*(1-running))
    run.setEffectiveWeight(moving*running)
    for(const clip of [walk,run]){
      clip.paused=true
      clip.time=phase*clip.getClip().duration
    }
    mixer.update(dt)
    build.apply(motion,running,phase,!action&&!g.inVehicle)
    updatePortrait(model,dt,action?.kind==='wave')
    if(pilotYaw!==undefined){
      // Flight has already positioned the pilot in world space. Only supply
      // a neutral animated skeleton for the suit's chest and landing poses.
      model.rotation.set(0,Math.PI-pilotYaw,0,'YXZ')
    }else if(cart&&g.tour){
      rig.drive(g.tour.steering)
      model.position.copy(cart.position);model.quaternion.copy(cart.quaternion)
    }else if(g.onBike){
      const vehicle=cycles[g.riding].root
      rig.apply(crank,g.steer,g.rideKind)
      model.position.copy(vehicle.position);model.quaternion.copy(vehicle.quaternion)
    }else{
      leap.apply(g.lift,g.leap.tuck,compression)
      model.position.set(g.x,g.height+.02,g.z)
      model.rotation.set(0,Math.PI-g.facing,0,'YXZ')
      if(!firstPerson&&(compression||motion>.005&&motion<.995||running>.005&&running<.995)){
        model.updateMatrixWorld(true)
        left.solve();right.solve()
      }
      if(action)gesture.apply(action.kind,action.time,firstPerson)
    }
    syncHazumi(body)
    syncGuest(model)
    if(hands)sleeves?.(true)
    if(feet)legs?.(true)
  }
  return {animate,animateCampus,applyPortrait,model,staffAt}
}
