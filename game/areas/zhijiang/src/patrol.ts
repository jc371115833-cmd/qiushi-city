import {AnimationClip,Vector3,type Object3D} from 'three'
import {loadStudentModel} from '../../../engine/avatar/studentModel'
import {MODEL_SCALE} from '../../../engine/avatar/walker.js'
import {createPatrol} from '../../../gameplay/roaming/patrol.js'
import type {PatrolReading} from '../../../ui/hud/pursuit'
import {ground,passable} from './campus'
import {clear} from './route'
import type {Game} from './game'

// Patrol reports use the player's physical position, even with the drone up.
// Clone a neutral model rather than the rider's current pose and equipment.
export async function mountainPatrol(game:Game,scene:Object3D,notify:(s:string)=>void,
  resetInput:()=>void,alert:(reading?:PatrolReading)=>void){
  const {create,animations}=await loadStudentModel()
  const walker={
    get root(){
      const root=create()
      root.scale.setScalar(MODEL_SCALE)
      return root
    },
    clips:{run:AnimationClip.findByName(animations,'run'),idle:AnimationClip.findByName(animations,'idle')},
  }
  const pos=new Vector3()
  const patrol=createPatrol({
    scene,walker,alert,pos,people:game.classmates.visible,notify,
    colliders:[],permitted:passable,surfaceHeight:ground,sightClear:clear,
    clear(){resetInput();game.resetMotion()},
  })
  const eligible=()=>game.checkpoint<0&&!game.station&&!game.room&&!game.tour&&!game.voyage&&!game.film&&!game.lens
  const sync=()=>pos.set(game.x,game.height,game.z)
  return {
    get active(){return patrol.active},
    get stopped(){return patrol.stopped},
    reset:patrol.reset,blocked:patrol.blocked,
    restrict(){
      const reason=patrol.blocked()
      if(reason)notify(reason)
      return !!reason
    },
    report(speed:number){if(eligible()){sync();patrol.report(speed)}},
    strike(){if(eligible()){sync();patrol.strike()}},
    tick(dt:number){
      sync()
      patrol.tick(dt,null,game.speed,eligible())
    },
  }
}
