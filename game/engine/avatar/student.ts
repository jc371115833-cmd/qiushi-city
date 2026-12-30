import { AnimationMixer, Group, MathUtils, SkinnedMesh, type Color } from 'three'
import { loadStudentModel } from './studentModel'
import { dress } from './appearance.js'
import { removeHazumi, syncHazumi } from './hazumi'
import { equipGuest, removeGuest, syncGuest } from './guests'
import { fitSpine, walkingBuild } from './physique'
import { guestIndex, type Profile } from '../../platform/identity'
import { loadPortraits, updatePortrait, releaseFace } from './faces.js'
import { bindStudentPose, type PoseControls } from './pose'
import { createGait, footPlant, MODEL_SCALE } from './walker.js'
import { createGesture } from './gestures.js'

/** Load the shared art once. The live player and a photo cast need independent skeletons. */
export async function loadStudent(illustrated = true, family = 'library') {
  const [{ create, animations }] = await Promise.all([loadStudentModel(), loadPortraits(illustrated,family)])
  return (controls: PoseControls, look: number, face: number, portrait: Profile | null = null,
    visitor?: {shirt:Color,gear:string}) => {
    const model = create()
    const body = model.getObjectByName('casual-walker')
    if (!(body instanceof SkinnedMesh)) throw new Error('角色模型缺少蒙皮')
    dress(model, look, { face, portrait, npc:!!visitor, ...visitor })
    // A vehicle or handheld pose changes joint positions as well as rotations.
    // Restore the bind transforms before the GLB clips regain control.
    const rest = body.skeleton.bones.map(bone => {
      const position = bone.position.clone(), quaternion = bone.quaternion.clone()
      return () => { bone.position.copy(position); bone.quaternion.copy(quaternion) }
    })
    // Procedural poses use a fitted spine. Walk clips animate the unmodified
    // rig and apply the same measurements after each sample.
    fitSpine(model, portrait)
    const driver = bindStudentPose(model, controls)
    const host = guestIndex(portrait) !== undefined ? new Group().add(model) : model
    if (host !== model) equipGuest(host, model, portrait)
    const rig = host !== model ? {
      ...driver,
      sync() { driver.sync(); syncGuest(host, 1 - controls.eyes.scale.y) },
    } : portrait?.hazumi ? {
      ...driver,
      sync() { driver.sync(); syncHazumi(model) },
    } : driver
    function createStride() {
      const build = walkingBuild(model)
      const mixer = new AnimationMixer(model)
      const clip = (name:string) => mixer.clipAction(animations.find(c => c.name === name)!)
      const idle=clip('idle'), walk=clip('walk'), run=clip('run'), look=clip('look_around')
      const left=footPlant(model,'_L'), right=footPlant(model,'_R'), gesture=createGesture(model)
      const gait=createGait()
      let active=false, glance=0
      function reset() {
        gesture.reset()
        left.restore()
        right.restore()
        build.restore()
      }
      return {
        step(speed:number, dt:number, action?:{kind:'wave'|'punch'|'kick'|'hit',time:number}){
          if(!active){
            rest.forEach(restore=>restore())
            for(const clip of [idle,walk,run,look])clip.play().paused=true
            model.scale.setScalar(MODEL_SCALE)
            active=true
          }
          reset()
          const {motion,running,phase,still}=gait.step(speed,dt)
          const {damp,smoothstep}=MathUtils
          glance=damp(glance,action?0:smoothstep(still,4,5.5)*(1-smoothstep(still,11,13)),6,dt)
          look.time=idle.time=(idle.time+dt)%idle.getClip().duration
          walk.time=phase*walk.getClip().duration
          run.time=phase*run.getClip().duration
          idle.setEffectiveWeight((1-motion)*(1-glance))
          look.setEffectiveWeight((1-motion)*glance)
          walk.setEffectiveWeight(motion*(1-running))
          run.setEffectiveWeight(motion*running)
          mixer.update(dt)
          build.apply(motion,running,phase,!action)
          if((motion>.005&&motion<.995)||(running>.005&&running<.995)){
            model.parent?.updateWorldMatrix(true,false)
            model.updateMatrixWorld(true)
            left.solve()
            right.solve()
          }
          updatePortrait(model,dt,action?.kind==='wave')
          if(action)gesture.apply(action.kind,action.time)
          if(portrait?.hazumi)syncHazumi(model)
          if(host!==model)syncGuest(host)
        },
        stop(){
          if(!active)return
          reset()
          mixer.stopAllAction()
          rest.forEach(restore=>restore())
          fitSpine(model, portrait)
          model.scale.setScalar(1)
          active=false
        }
      }
    }
    if(!visitor)rig.sync()
    // Poses range from tucked jumps to outstretched gliding. Avoid computing
    // a bound from just the first rendered pose (or all vertices every frame).
    body.frustumCulled = false
    let last = 0
    return {
      model: host,
      rig,
      createStride,
      animate(time: number, greeting: boolean) {
        rig.sync()
        if (!portrait?.hazumi) updatePortrait(model, Math.max(0, Math.min(.1, time - last)), greeting)
        last = time
      },
      dispose() {
        host.removeFromParent()
        removeGuest(host)
        removeHazumi(model)
        releaseFace(model)
        body.skeleton.dispose()
        // dress() allocates the colour attribute per body. The decal, base head,
        // hair, backpack, materials and textures stay in the shared caches.
        body.geometry.dispose()
      },
    }
  }
}

export type StudentFactory = Awaited<ReturnType<typeof loadStudent>>
export type Stride = ReturnType<ReturnType<StudentFactory>['createStride']>['step']
