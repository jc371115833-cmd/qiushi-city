import {Euler,Vector3,type Object3D,type PerspectiveCamera} from 'three'
import {undergroundStop} from '../scene/stopLevel.js'
import {changeLens,lensAngle,photoTurnRate} from './lens'

// A stop is a viewing position with a heading, not the centre of a building.
export type PhotoStop=readonly [name:string,x:number,z:number,yaw:number,...rest:unknown[]]

/** Freeze the native camera in place. Panning never moves a driver through a wall,
 * and closing restores the precise cockpit, portrait, tower or aerial view. */
export function frameCamera(camera:PerspectiveCamera,actor:Object3D,telephoto=false){
  const rotation=camera.quaternion.clone()
  const angles=new Euler().setFromQuaternion(rotation,'YXZ')
  const initial=camera.fov
  const visible=actor.visible
  const direction=new Vector3()
  let trimX=0,trimY=0
  return {
    canHide:visible,
    get hidden(){return !actor.visible},
    toggle(){if(visible)actor.visible=!actor.visible},
    turn(dx:number,dy:number,sensitivity:number){
      const rate=photoTurnRate(camera.fov,sensitivity)
      if(telephoto){
        trimX+=dx*rate
        trimY+=dy*rate
        return
      }
      angles.y-=dx*rate
      angles.x=Math.max(-1.56,Math.min(1.56,angles.x-dy*rate))
      camera.quaternion.setFromEuler(angles)
    },
    zoom(dir:number){
      const previous=camera.fov
      const next=changeLens(previous,camera.aspect,dir,telephoto)
      // Some first-person views are wider or tighter than the standard lens.
      if(dir<0?next>=previous:next<=previous)return
      camera.fov=next
      camera.updateProjectionMatrix()
    },
    // Retain the photographer's framing offset as a moving subject turns.
    // Does not dolly the camera or change the walker's heading.
    follow(target:Vector3,mm?:number){
      if(mm){
        trimX=trimY=0
        camera.fov=lensAngle(mm,camera.aspect)
        camera.updateProjectionMatrix()
      }
      camera.lookAt(target)
      angles.setFromQuaternion(camera.quaternion,'YXZ')
      angles.y-=trimX
      angles.x=Math.max(-1.56,Math.min(1.56,angles.x-trimY))
      camera.quaternion.setFromEuler(angles)
    },
    landmark(stops:readonly PhotoStop[],aerial:boolean){
      camera.getWorldDirection(direction)
      // A low field on a single-level campus is still normal terrain.
      const under=undergroundStop(actor.position.y)&&stops.some(stop=>undergroundStop(stop[4]))
      let {x,z}=actor.position
      if(aerial){
        if(direction.y>=-.05)return
        // Aim at the campus plane under the crosshair, not the player left behind.
        const plane=under?0:actor.position.y
        const reach=(plane-camera.position.y)/direction.y
        if(reach<=0)return
        x=camera.position.x+reach*direction.x
        z=camera.position.z+reach*direction.z
      }else if(Math.abs(direction.y)>.6)return
      const field=Math.atan(Math.tan(camera.fov*Math.PI/360)*camera.aspect)
      const limit=Math.cos(Math.min(.68,field*.67))*Math.hypot(direction.x,direction.z)
      let nearest=12**2,label:string|undefined
      for(const [name,u,v,yaw,height] of stops){
        if((aerial||!under)&&undergroundStop(height))continue
        const d=(u-x)**2+(v-z)**2
        if(d>nearest)continue
        if(!aerial&&direction.x*Math.sin(yaw)-direction.z*Math.cos(yaw)<limit)continue
        label=name
        nearest=d
      }
      return label
    },
    restore(){
      camera.quaternion.copy(rotation)
      camera.fov=initial
      camera.updateProjectionMatrix()
      actor.visible=visible
    },
  }
}
