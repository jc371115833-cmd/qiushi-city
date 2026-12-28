import * as T from 'three'
import {PI,sin,cos,lerp,rng,TAU} from '../../math'
import {CherryWind} from './cherryWind'
import type {Visitor} from '../core/doorStrips'
import {cherryGrove} from './cherryGrove'
import type {Quality,Weather} from '../../environment'
import {groundY} from '../../world/relief'
import {padY} from '../../world/grades'
import {
  trailAxis as f,face,lip,lanternY,cherryBanks,gardenLamps,plantingHeight,wallWeight,type Bank
} from '../../world/scenery/cherryBank'
import {Geo,Batch,tint,flatMat,type P3} from '../core/mesh'
import type {Surfaces} from '../core/surfaces'

// The ordinary 3 m terrain grid remains intact below the planted bank.
// Only this ~6 m wide strip needs sub-metre sampling at the stone edge.
function bank(batch:Batch,s:Surfaces,b:Bank){
  const stone=batch.get(s.stone),shade=batch.get(s.plain),grass=batch.get(s.lawn)
  const r=rng(b.side*67313),span=b.end-b.start,n=Math.ceil(span/.737)
  const next=(j:number)=>lerp(b.start,b.end,j/n)
  const point=(u:number,d:number,offset=0):P3=>{
    const [x,z]=f.pt(u,b.side*d)
    return [x,padY(x,z)+offset,z]
  }
  const lipHeight=(u:number)=>.039+face*wallWeight(b,u)
  // The stone wall and cap have separate joints. At each end the coping
  // descends flush with the pavement rather than closing off the path.
  for(let j=0;j<n;j++){
    const a=next(b.side>0?j+1:j),z=next(b.side>0?j:j+1)
    const h=lipHeight(a),k=lipHeight(z),u=lerp(a,z,.986),v=lerp(a,z,.008)
    const front=lip-.122
    shade.quad(point(a,front,-.012),point(z,front,-.012),point(z,front,k),point(a,front,h),'#393b3d')
    const height=(t:number)=>Math.max(.012,lipHeight(t)-.065)
    for(let i=0;i<5;i++){
      const left=lerp(v,u,i/5),right=lerp(v,u,(i+.927)/5)
      const d=front-.011-r()*.01
      stone.quad(point(left,d,-.035),point(right,d,-.035),point(right,d,height(right)),point(left,d,height(left)),
        tint('#50545a',.73+.3*r()),[0,.1,.36,.98])
    }
    const edge=front-.047,back=lip+.134
    stone.quad(point(a,edge,h-.064),point(u,edge,lipHeight(u)-.064),point(u,edge,lipHeight(u)),point(a,edge,h),
      '#494747',[0,0,1,.108])
    stone.quad(point(a,edge,h),point(u,edge,lipHeight(u)),point(u,back,lipHeight(u)),point(a,back,h),
      '#676661',[0,0,1,.471])
    stone.quad(point(a,back,h),point(u,back,lipHeight(u)),point(u,back,0),point(a,back,0),
      '#433f3b',[0,0,1,.42])
    // Low kerb along the mouth of the walk.
    const curb=4.202,cap=.095
    stone.quad(point(a,curb,.024),point(u,curb,.024),point(u,curb,cap),point(a,curb,cap),'#72716a',[0,0,1,.154])
    stone.quad(point(a,curb,cap),point(u,curb,cap),point(u,curb+.146,cap),point(a,curb+.146,cap),'#939288',[0,0,1,.3])
    stone.quad(point(a,curb+.146,cap),point(u,curb+.146,cap),point(u,curb+.146,-.03),point(a,curb+.146,-.03),'#676661')
  }
  const length=Math.ceil(span/.294),width=Math.ceil((b.back-lip)/.26)
  for(let i=0;i<=length;i++)for(let j=0;j<=width;j++){
    const u=lerp(b.start,b.end,i/length),d=lerp(lip,b.back,j/width)
    const [x,z]=f.pt(u,b.side*d)
    const y=plantingHeight(b,u,d,x,z)
    const epsilon=.055,dy=(dx:number,dz:number)=>{
      const a=f.toLocal(x+dx,z+dz)
      return plantingHeight(b,a.u,Math.max(lip,a.d*b.side),x+dx,z+dz)
    }
    const a=dy(-epsilon,0)-dy(epsilon,0),c=dy(0,-epsilon)-dy(0,epsilon)
    const h=2*epsilon,len=Math.hypot(a,h,c)
    const edge=i===0||i===length||j===width
    const index=grass.vert([x,y+(edge?-.026:.002),z],[a/len,h/len,c/len],
      tint('#fbfff0',.879+.13*r()),x/3.26,z/3.26)
    if(i&&j){
      const k=index-width-2,l=index-width-1,m=index-1
      if(b.side>0)grass.idx.push(k,l,index,k,index,m)
      else grass.idx.push(k,index,l,k,m,index)
    }
  }
}

function glassCone(g:Geo,frame:Geo,x:number,y:number,z:number){
  const iron='#242e34'
  const p=(j:number,h:number,r:number):P3=>[x+r*cos(j*TAU/6),y+h,z+r*sin(j*TAU/6)]
  frame.pole(x,y-.486,z,.083,.134,.274,iron,9)
  frame.pole(x,y-.232,z,.135,.162,.031,'#47505a')
  frame.pole(x,y+.239,z,.339,.338,.055,iron,12)
  frame.pole(x,y+.294,z,.336,.031,.046,'#464b4d',12)
  frame.pole(x,y+.34,z,.032,.021,.036,iron,6)
  for(let j=0;j<6;j++){
    frame.rod(p(j,-.207,.137),p(j,.246,.301),.016,.024,iron,5)
    g.quad(p(j,-.202,.129),p(j,.241,.285),p(j+1,.241,.285),p(j+1,-.202,.129),j%2?'#f9f7ee':'#d5e1df')
  }
}

export function blossomWalk(s:Surfaces){
  const root=new T.Group(),batch=new Batch()
  for(const b of cherryBanks)bank(batch,s,b)
  const iron=batch.get(s.plain)
  const shade=flatMat({side:T.DoubleSide})
  for(const {x,z} of gardenLamps){
    const y=groundY(x,z),top=y+lanternY
    iron.pole(x,y-.021,z,.149,.128,.182,'#283338',9)
    iron.pole(x,y+.143,z,.127,.079,.228,'#35414a',9)
    iron.pole(x,y+.281,z,.081,.046,lanternY-.591,'#273036',9)
    for(const offset of [.32,1.21,2.84])iron.pole(x,y+offset,z,.084,.083,.027,'#526069')
    glassCone(batch.get(shade),iron,x,top,z)
    iron.box(x,y+1.475,z,.1,.274,.128,'#264867',PI*.025)
    iron.box(x-.054,y+1.508,z,.008,.033,.087,'#dceae9')
  }
  batch.finish(root,true,true)
  const trees=cherryGrove(s),petals=new CherryWind()
  root.add(trees.root,petals.mesh)
  return {root,petals,update(camera:T.Vector3,time:number,budget:Quality,mode:Weather,night:number,dt:number,visitor?:Visitor){
    petals.update(camera,time,dt,budget,mode,night,visitor)
    root.visible=Math.abs(camera.x+220)<302&&Math.abs(camera.z+400)<303
    if(!root.visible)return
    trees.update(camera,time,budget,mode)
    shade.emissive.set('#ffcb76').multiplyScalar(night*2.47)
  }}
}
