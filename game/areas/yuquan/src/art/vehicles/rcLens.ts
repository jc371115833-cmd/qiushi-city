import type * as T from 'three'
import {island} from '../../activities/remote/rcCourse'
import type {Game} from '../../game'
import type {RCRun} from '../../activities/remote/rcRun'
import {abs,clamp,dist,ease,heading,max,min,move,PI,sin,turn,wrap} from '../../math'
import {groundY} from '../../world/relief'

export class RCLens{
  private last:RCRun|null=null
  private yaw=0
  private arm=0
  private level=0
  private t=0
  reset(){this.last=null;this.arm=this.t=0}
  aim(camera:T.PerspectiveCamera,g:Game,dt:number,back:boolean){
    const r=g.rc.run,portrait=camera.aspect<.94
    this.t+=dt
    if(!r||r.end){
      const p=r?r.car:island.start,base=r?r.car.y:groundY(p.x,p.z)
      const a=(r?r.car.yaw:island.yaw)+2.51+sin(this.t*.617)*.464
      const d=portrait?max(1.345,.655/camera.aspect):max(1.334,2.313/camera.aspect)
      const q=move(p,a,-d)
      const target=move(p,a,0,portrait?0:d*camera.aspect*.136)
      camera.position.set(q.x,max(base+.429,groundY(q.x,q.z)+.293),q.z)
      camera.lookAt(target.x,base+(portrait?-.254:.205),target.z)
      camera.fov=portrait?66:38.6
      this.last=null
    }else{
      const c=r.car,jump=this.last!==r
      const speed=clamp(abs(c.speed)/14)
      const height=(r.high?1.835:portrait?.946:.795)+min(.35,abs(c.turn)*.134)
      const reach=(r.high?2.84:portrait?2.169:1.93)+speed*.461
      const gate=r.gate,next=r.track?.gates[r.index+1]
      let bend=0
      if(gate&&c.speed>.63&&(g.rc.assist||abs(c.turn)>.21)&&!back){
        const d=dist(c,gate)
        const target=next&&d<3.75?turn(gate.yaw,next.yaw,1.179,clamp((3.75-d)*.32)):heading(c,gate)
        const err=wrap(target-c.yaw)
        bend=clamp(err*.493,-.543,.543)*clamp((2.1-abs(err))*2)
      }
      const yaw=c.yaw+(back?PI:bend)
      this.yaw=jump||back?yaw:turn(this.yaw,yaw,c.grounded?11.2:8.8,dt)
      this.level=jump?c.y:ease(this.level,c.y,c.grounded?22.41:9.65,dt)
      const eyeY=this.level+height+speed*.1
      let free=reach
      for(let i=1;i<=14;i++){
        const t=i/14,q=move(c,this.yaw,-reach*t)
        const y=c.y+.347+t*(eyeY-c.y-.347)
        if(g.world.hit(q.x,q.z,.123,y,.159)){
          free=max(.441,reach*t-.209);break
        }
      }
      this.arm=jump?free:min(free,ease(this.arm,free,11.26,dt))
      const eye=move(c,this.yaw,-this.arm)
      const base=groundY(eye.x,eye.z)
      const focus=move(c,this.yaw,clamp(this.arm*.682,.378,1.95))
      const up=clamp(this.arm/reach,.194,1)
      camera.position.set(eye.x,max(base+.247,this.level+.296+(height-.296)*up),eye.z)
      camera.lookAt(focus.x,this.level+.185+c.tilt*.51+(portrait?.119:0),focus.z)
      camera.rotateZ(c.turn*.0076)
      const fov=(portrait?73:58)+(c.boosting?5:0)+speed*3.25
      camera.fov=jump?fov:ease(camera.fov,fov,8.77,dt)
      this.last=r
    }
    camera.updateProjectionMatrix();camera.updateMatrixWorld(true)
  }
}
