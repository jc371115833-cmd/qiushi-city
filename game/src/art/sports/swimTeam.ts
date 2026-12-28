import * as T from 'three'
import type {SwimMeet} from '../../activities/sports/swim'
import {waterY} from '../../world/sports/swimming'
import {padY} from '../../world/grades'
import {swimmer,swimMaterial} from './swimmer'
import {poseSwimmer,racePose} from './swimPose'
import {SwimWake} from './swimWake'

export class SwimTeam {
  root=new T.Group()
  private level={value:0}
  private suit=swimMaterial(this.level)
  private team=[3,2,4].map((lane,id)=>{
    const actor=swimmer(id,this.suit),wake=new SwimWake()
    this.root.add(actor.mesh,wake.root)
    return {lane,actor,wake}
  })
  update(r:SwimMeet|null,time:number){
    this.root.visible=!!r
    if(!r)return
    const b=r.pool
    this.level.value=padY(b.x,b.z)+waterY
    const pos=r.free?.position
    this.root.position.set(pos?.x??b.b[0],this.level.value,pos?.z??b.b[1])
    this.root.rotation.y=-Math.PI/2-b.angle-(r.free?.angle??0)
    for(let i=0;i<this.team.length;i++){
      const {lane,actor,wake}=this.team[i]
      actor.mesh.visible=!r.free||i===0
      if(!actor.mesh.visible){wake.root.visible=false;continue}
      const p=racePose(r,i,time),x=r.free?0:b.lane(lane)
      actor.mesh.position.set(x,-p.dive,p.hipZ)
      poseSwimmer(actor,p)
      wake.root.position.x=x
      wake.update(actor,p,b.length)
    }
  }
}
