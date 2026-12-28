import {Group} from 'three'
import type {ShopKit} from '../retail/shopfront'
import type {Visitor} from '../core/doorStrips'
import {medical,inpatient,entryU,wardEntry,wardLobby,lobby} from '../../world/buildings/clinic'
import {abovePad} from '../../world/grades'
import {Front} from '../core/front'
import {Geo} from '../core/mesh'
import {clamp,ease} from '../../math'

function slider(shops:ShopKit,ward:boolean){
  const f=ward?inpatient:medical,m=ward?wardEntry:entryU
  const {level,half:w}=ward?wardLobby:lobby
  const h=(ward?2.51:2.50)-level,d=ward?.389:.431
  const root=new Group(),stripe=ward?'#387870':'#345c94'
  root.name=ward?'住院部感应门':'门诊感应门'
  const face=new Front(f.a,f.b)
  root.position.set(...face.at(m,level,d))
  root.rotation.y=face.yaw
  const leaves=[-1,1].map(sign=>{
    const leaf=new Group(),glass=new Geo(),trim=new Geo()
    glass.box(0,h/2,0,w-.042,h-.076,.015,'#a6bdbd')
    for(const x of [-1,1])trim.box(x*(w/2-.019),h/2,0,.046,h,.071,'#a3b1b2')
    for(const y of [.056,h-.04])trim.box(0,y,0,w,.089,.079,'#afbabd')
    trim.box(0,1.189-level,0,w,.108,.047,stripe)
    for(let j=-2;j<=2;j++)trim.box(j*.179,1.189-level,0,.088,.027,.051,'#f3f4e7')
    for(const z of [-.036,.036]){
      trim.box(-sign*(w*.5-.174),1.533,z,.032,.184,.023,'#c6cbbe')
      for(const a of [-1,1])trim.box(-sign*(w*.5-.174)-a*.039,1.533,z,.023,.088,.021,'#c6cbbe')
    }
    leaf.add(glass.mesh(shops.pane,false,false),trim.mesh(shops.s.metal))
    root.add(leaf)
    return {leaf,sign}
  })
  shops.root.add(root)
  let slide=0
  const sense=(x:number,z:number,range:number)=>{
    const at=f.toLocal(x,z)
    return clamp((range-Math.abs(at.d-d))*.781)*clamp((3.413-Math.abs(at.u-m))*.88)
  }
  return (x:number,z:number,dt:number,p?:Visitor)=>{
    root.visible=Math.hypot(root.position.x-x,root.position.z-z)<65
    if(!root.visible){slide=0;return}
    const person=p&&abovePad(p)<3.03?sense(p.x,p.z,4.43):0
    const target=Math.max(person,sense(x,z,2.61))
    slide=ease(slide,target,target>slide?13.83:3.959,dt)
    for(const {leaf,sign} of leaves)leaf.position.x=sign*w*(.5+slide)
  }
}

export function clinicDoors(shops:ShopKit){
  const clinic=slider(shops,false),ward=slider(shops,true)
  return (x:number,z:number,dt:number,p?:Visitor)=>{
    clinic(x,z,dt,p)
    ward(x,z,dt,p)
  }
}
