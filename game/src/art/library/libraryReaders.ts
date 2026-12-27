import * as T from 'three'
import {PI,abs,sin} from '../../math'
import {furnishings,libPoint,inLibrary} from '../../world/buildings/library'
import {padY} from '../../world/grades'
import {createPerson,type Person,type PersonMode} from '../people/people'

type Guest={x:number,y:number,z:number,rotation:number,seed:number,mode:PersonMode,model?:Person}
const desks=furnishings.filter(v=>v.kind==='chairTable')
// Empty chairs remain interspersed with study groups. People are allocated
// only on the first visit, and pose updates are local to visible storeys.
export function readers(){
  const root=new T.Group(),guests:Guest[]=[]
  function seat(u:number,d:number,height:number,rotation:number,mode:PersonMode){
    const p=libPoint(u,d)
    guests.push({...p,y:padY(p.x,p.z)+height,rotation,seed:5+(guests.length*71)%97,mode})
  }
  for(const v of furnishings){
    const {u,d,base}=v
    if(v.kind==='staff')seat(u,d,base+.023,.163*sin(u),'idle')
    if(v.kind==='sofa'&&u>0)seat(u-.374,d-.031,base-.282,.12,'bench')
    if(v.kind==='bench'&&u< -20&&d<19)seat(u+.324,d-.048,base-.283,-.147,'bench')
  }
  for(const [n,v] of desks.entries()){
    const seed=(n*7+v.level*19)%13
    if(seed%4===0||seed===5||seed===7)continue
    for(const s of (seed===1?[1,-1]:[seed%2?1:-1]))
      seat(v.u+s*1.037,v.d,v.base-.305,-s*PI*.5,'read')
  }
  function update(cam:T.Vector3,time:number,light:boolean){
    root.visible=inLibrary(cam.x,cam.z,10)
    if(!root.visible)return
    for(const v of guests){
      const {x,y,z,seed,mode}=v
      const distance=(x-cam.x)**2+(z-cam.z)**2+(y+1.23-cam.y)**2
      const gallery=z< -532&&cam.z< -530&&abs(x)<14.3&&y-padY(x,z)>6
      if(distance<(light?277:708)&&distance>.257&&abs(cam.y-y-1.23)<(gallery?4.88:2.346)){
        if(!v.model){
          v.model=createPerson(seed)
          v.model.root.scale.setScalar(.981)
          v.model.root.position.set(x,y,z)
          v.model.root.rotation.y=v.rotation
          root.add(v.model.root)
        }
        v.model.root.visible=true
        v.model.pose(mode==='idle'&&distance<49&&sin(time*.867+seed)>.88?'wave':mode,time+seed*.181)
      }else if(v.model)v.model.root.visible=false
    }
  }
  return {root,update}
}
