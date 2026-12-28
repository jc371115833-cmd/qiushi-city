import {trailAxis} from '../world/scenery/cherryBank'
import {heading,type V2} from '../math'

const lights=[
  {label:'晴日',hour:9.42},
  {label:'落日',hour:17.67},
  {label:'夜樱',hour:18.98}
] as const

const poses=[
  {label:'挥手',mode:'wave'},
  {label:'接花',mode:'petal'},
  {label:'欢呼',mode:'cheer'},
  {label:'跳舞',mode:'dance'},
  {label:'站姿',mode:'idle'}
] as const

// A temporary photo session. No writes to weather, simulation time or the player's heading.
export class SpringPortrait{
  private poseIndex=0
  private lightIndex=0
  get pose(){return poses[this.poseIndex]}
  get light(){return lights[this.lightIndex]}
  turn(){this.poseIndex=(this.poseIndex+1)%poses.length}
  relight(){this.lightIndex=(this.lightIndex+1)%lights.length}

  angle(p:V2,aspect:number){
    const {u,d}=trailAxis.toLocal(p.x,p.z)
    const nearBank=Math.abs(d)>4.2
    const side=d>0?1:-1
    return heading(p,trailAxis.spot(u+(u>25?-1:1)*(nearBank?7:16),nearBank?side*16.5:d-side*(aspect<.9?3.47:1.73)))
  }
}
