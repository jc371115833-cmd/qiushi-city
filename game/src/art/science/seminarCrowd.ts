import * as T from 'three'
import {Geo,flatMat} from '../core/mesh'
import {createPerson,type Person} from '../people/people'
import {audience,recipients,type PaperDefense} from '../../activities/study/defense'
import {SX,SZ} from '../../world/buildings/scienceHall'
import {padY} from '../../world/grades'
import {PI,sin,cos} from '../../math'

function seatedStudent(i:number){
  const g=new Geo(),cloth=['#ebd4bf','#425973','#78a1a5','#f7efe5','#bb553d','#3e505a','#e5ba65','#c1c2bd'][i%8]
  const face=i%3?'#e1ac86':'#eac4a5',hair=i%2?'#33272a':'#241d24'
  g.ellipsoid(0,.755,-.043,.207,.336,.139,cloth,10,7)
  g.pole(0,.985,0,.068,.068,.131,face,8)
  g.ellipsoid(0,1.178,-.039,.112,.147,.129,face,10,7)
  g.ellipsoid(0,1.236,-.016,.12,.118,.128,hair,10,6)
  g.ellipsoid(0,1.176,.033,.116,.138,.081,hair,9,6)
  if(i%2)g.ellipsoid(0,1.017,.074,.117,.212,.075,hair,9,5)
  for(const k of [-1,1]){
    g.rod([k*.149,.921,-.067],[k*.215,.662,-.132],.071,.056,cloth,8)
    g.rod([k*.215,.662,-.132],[k*.089,.627,-.331],.048,.037,face,7)
    g.rod([k*.094,.508,-.059],[k*.121,.493,-.379],.086,.073,'#333544',7)
    g.rod([k*.121,.493,-.379],[k*.13,.092,-.418],.073,.046,'#313740',7)
    g.box(k*.13,.074,-.46,.122,.093,.177,'#e8e7e2')
    g.ellipsoid(k*.045,1.181,-.158,.014,.008,.009,'#3a2725',6,4)
  }
  return g.mesh(flatMat(),false)
}
export function seminarCrowd(){
  const root=new T.Group(),coarse:T.Mesh[]=[]
  root.position.set(SX,padY(SX,SZ),SZ)
  const crowd=audience.map((seat,i)=>({seat,i,actor:null as Person|null,standIn:null as T.Mesh|null,near:false}))
  let hand:T.Object3D|null=null
  function update(cam:T.Vector3,time:number,light:boolean,r:PaperDefense|null){
    const u=cam.x-SX,d=SZ-cam.z
    hand=null
    root.visible=Math.abs(u)<18.78&&d>-.9&&d<37.1&&cam.y<root.position.y+9.45
    if(!root.visible)return
    const asking=r&&!r.end&&(r.phase!=='land'||!!r.last?.hit&&r.elapsed<1.29)?r.seat:undefined
    for(const v of crowd){
      const {seat:a,i}=v
      const r2=(a.u-u)**2+(a.d-d)**2
      const asks=asking===a
      v.near=asks||recipients.includes(a)||r2<(light?25:v.near?110:85)
      if(v.near){
        if(!v.actor){
          const person=v.actor=createPerson(3+i*51%97)
          person.root.scale.setScalar(.961+.016*(i%3))
          person.root.position.set(a.u-.039*sin(a.angle),a.h-.334,-a.d-.039*cos(a.angle))
          person.root.rotation.y=PI+a.angle
          root.add(person.root)
        }
        if(asks)hand=v.actor.rightHand
        v.actor.root.visible=r2>.087
        v.actor.pose(asks?'ask':'listen',time+i*.403)
        if(v.standIn)v.standIn.visible=false
      }else{
        if(!v.standIn){
          const k=i%8,mesh=coarse[k]??=seatedStudent(k)
          v.standIn=mesh.clone()
          v.standIn.position.set(a.u,a.h,-a.d)
          v.standIn.rotation.y=a.angle
          root.add(v.standIn)
        }
        v.standIn.visible=true
        if(v.actor)v.actor.root.visible=false
      }
    }
  }
  return {root,update,get hand(){return hand}}
}
