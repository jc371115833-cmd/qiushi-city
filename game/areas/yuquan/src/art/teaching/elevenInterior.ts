import * as T from 'three'
import {clamp,ease,cos,sin} from '../../math'
import {oldFoyer as hall} from '../../world/buildings/gateHalls'
import {Geo} from '../core/mesh'
import {Front} from '../core/front'
import type {Visitor} from '../core/doorStrips'
import {contact,ledStrip,type ShopKit,type Zone} from '../retail/shopfront'
import {levelWork} from './labEntry'
import {exhibitBoard} from './elevenExhibit'

const {f:frame,m,top:y,ceiling,l,r,back}=hall
const f=new Front(frame.a,frame.b)
const base='#64757c',white='#e9e6dc',trim='#b7bcb8'
function room(k:Zone){
  const w=r-l,h=ceiling-y,length=-back
  f.box(k.tile,m,y-.231,back/2,w,.462,length+.016,'#e9e6db',5.181)
  f.box(k.inside,m,ceiling+.071,back/2,w,.142,length+.07,'#f9f6ed')
  for(const u of [l+.531,r-.531]){
    f.box(k.inside,u,y+.005,back/2,.106,.008,length,'#908e83')
    f.box(k.inside,u,y+.005,-.078,.713,.008,.111,base)
  }
  for(const d of [back+.51,-.46])f.box(k.inside,m,y+.005,d,w-1,.009,.11,'#908e83')
  // Stone skirting follows the solid side walls, returning to the glass.
  const side=(u:number,d:number,w:number,t:number)=>{
    f.box(k.inside,u,y+h*.5,d,w,h,t,white)
    f.box(k.tile,u,y+.51,d,w+.043,1.02,t+.043,'#bdc2ba',4.831)
    f.box(k.metal,u,y+1.033,d,w+.052,.045,t+.052,trim)
    f.box(k.inside,u,y+.092,d,w+.062,.185,t+.062,base)
    f.box(k.inside,u,ceiling-.124,d,w+.124,.244,t+.124,'#ded9cc')
  }
  for(const s of [-1,1]){
    const width=w/2-hall.glass
    side(m+s*w/2,back/2-.087,.116,length-.174)
    side(m+s*(hall.glass+width/2),-.162,width,.162)
  }
  side(m,back,w,.126)
  f.box(k.inside,m,ceiling-.094,-.048,hall.glass*2,.191,.235,white)
  for(const {u,d,r} of hall.piers){
    side(u,d,r*2,r*2)
    contact(f,k,u,y,d,1.19,1.24)
    for(const dx of [-.211,.211])f.box(k.metal,u+dx,y+1.783,d+r+.012,.018,1.378,.016,trim)
  }
  // The edge bays are partial tiles. Keep the lights centred between seams.
  const sx=w/20,sz=length/15
  for(let i=1;i<20;i++)f.box(k.inside,l+i*sx,ceiling-.005,back/2,.017,.016,length,'#b6b6ab')
  for(let j=1;j<15;j++)f.box(k.inside,m,ceiling-.005,-j*sz,w,.016,.017,'#b6b6ab')
  for(const i of [2,7,12,17])for(const j of [2,7,12]){
    ledStrip(f,k,l+(i+.5)*sx,ceiling-.064,-(j+.5)*sz,sx-.101,sz-.113)
  }
  f.box(k.inside,m,y+.012,-1.141,3.881,.02,1.697,'#434e52')
  for(let i=0;i<14;i++)f.box(k.fixtures,m,y+.025,-.417-i*.108,3.79,.009,.018,'#646c6b')
  const exit=f.panel(k.signs,m,y+2.69,-.177,.847,.244,'安全出口',{color:'#ddffde',bg:'#176043',width:224,emissive:1.15})
  exit.rotation.y+=Math.PI
  exit.userData.reach=24
}
function fixtures(k:Zone){
  const {a,b,start,end,h}=hall.screen,u=(a+b)/2,d=(start+end)/2
  f.box(k.inside,u,y+h*.5,d,b-a,h,start-end,'#dddcd4')
  for(const [high,color] of [[.087,base],[1.245,trim],[h,white]] as const){
    f.box(k.inside,u,y+high,d,b-a+.046,.072,start-end+.06,color)
  }
  for(let i=0;i<=5;i++){
    const t=i/5
    f.box(k.metal,a,y+h/2,end+t*(start-end),.052,h,.041,trim)
    f.box(k.metal,a+t*(b-a),y+h/2,start,.042,h,.058,trim)
  }
  f.face(k.inside,u+.107,y+1.123,start+.034,1.722,2.246,'#626c70')
  for(const sign of [-1,1]){
    const x=u+.107+sign*.41
    f.face(k.inside,x,y+1.085,start+.051,.801,2.17,'#c2b59f')
    f.face(k.clear,x,y+1.631,start+.061,.591,.823,'#7b9c9e')
    f.box(k.metal,x-sign*.318,y+.99,start+.112,.03,.422,.041,trim)
  }
  f.panel(k.signs,u+.107,y+2.392,start+.056,.578,.212,'100',{bg:'#235471',width:128}).userData.reach=27
  contact(f,k,u,y,d,b-a+1.281,start-end+1.396)
  const {u:x,d:z,length}=hall.bench
  for(let i=-1;i<=1;i++){
    const t=z+i*length/3
    f.box(k.metal,x,y+.448,t,.599,.082,.818,trim)
    f.box(k.inside,x+.031,y+.498,t,.521,.023,.762,'#4f767f')
    f.box(k.metal,x-.281,y+.676,t,.071,.496,.818,trim)
    f.box(k.inside,x-.242,y+.741,t,.016,.341,.758,'#587887')
    for(let j=-3;j<=3;j++)f.box(k.fixtures,x-.23,y+.741,t+j*.09,.016,.198,.018,'#3c5a64')
  }
  for(const t of [z-.896,z+.896]){
    f.box(k.metal,x,y+.217,t,.11,.439,.078,base)
    f.box(k.metal,x,y+.033,t,.602,.063,.091,base)
  }
  contact(f,k,x,y,z,1.632,length+.645)
}
function foliage(k:Zone){
  for(const {u,d,size:s} of hall.plants){
    const [x,,z]=f.at(u,0,d)
    k.inside.pole(x,y,z,.198*s,.264*s,.527*s,'#8f4931',12)
    k.inside.pole(x,y+.49*s,z,.29*s,.29*s,.079*s,'#a85533',12)
    k.inside.disk(x,y+.572*s,z,.24*s,'#453d35',12)
    contact(f,k,u,y,d,1.04*s,.967*s)
    for(let j=0;j<25;j++){
      const a=j*2.4+u,dx=cos(a),dz=sin(a),v=j/25,reach=.247+v*.372
      const leaf=(t:number,lift:number,offset=0)=>f.at(u+s*(dx*t-dz*offset),y+s*lift,d+s*(dz*t+dx*offset))
      const high=1.822-.749*v,stem=leaf(.11,.826-.13*v),tip=leaf(reach,high-.421*v)
      k.fixtures.rod(leaf(.036,.56),stem,.013*s,.01*s,'#52712e',4,false)
      const fold=leaf(reach*.558,high-.175)
      for(const side of [-1,1]){
        const edge=leaf(reach*.549,high-.223,.077*side)
        const color=['#325838','#587e32','#73892f','#365f32'][(j+side+1)%4]
        for(const p of [stem,tip]){
          k.inside.tri(p,edge,fold,color)
          k.inside.tri(fold,edge,p,color)
        }
      }
    }
  }
}

// The fixed sidelights stay in the porch batch. Only two rail-mounted
// leaves translate, with a second trigger for a following camera in the gap.
export function elevenInterior(shops:ShopKit){
  const roomRoot=new T.Group()
  shops.root.add(roomRoot)
  shops.zone(new Front(frame.pt(l,0),frame.pt(r,0)),k=>levelWork(k,hall.datum,()=>{
    room(k);fixtures(k);foliage(k);exhibitBoard(f,k)
  }),43,roomRoot)
  const doors=new T.Group(),width=hall.span/2
  const leaves=[-1,1].map(s=>{
    const leaf=new T.Group(),glass=new Geo(),metal=new Geo()
    glass.box(0,1.142,0,width-.049,2.239,.017,'#9daeb0')
    for(const x of [-width*.5+.023,width*.5-.023])metal.box(x,1.14,0,.062,2.272,.062,trim)
    for(const t of [.078,2.228])metal.box(0,t,0,width,.108,.068,trim)
    metal.box(0,1.146,0,width,.074,.05,'#355471')
    for(let j=-2;j<=2;j++)metal.box(j*.212,1.146,0,.119,.027,.054,'#e7e9e5')
    for(const z of [-.075,.075]){
      metal.box(-s*(width/2-.14),1.149,z,.032,.668,.038,trim)
      for(const t of [.887,1.411])metal.box(-s*(width/2-.14),t,z*.5,.032,.034,.091,trim)
    }
    leaf.add(glass.mesh(shops.pane,false,false),metal.mesh(shops.s.metal))
    doors.add(leaf)
    return {leaf,s}
  })
  doors.name='教十一 · 玻璃门'
  doors.position.set(...f.at(m,y,.021))
  doors.rotation.y=f.yaw;roomRoot.add(doors)
  let slide=0
  const opening=(x:number,z:number,reach:number)=>{
    const {u,d}=frame.toLocal(x,z)
    return clamp((reach-Math.abs(d))*.86)*clamp((3.436-Math.abs(u-m))*.74)
  }
  return {root:roomRoot,update(x:number,z:number,dt:number,visitor?:Visitor){
    roomRoot.visible=(x-doors.position.x)**2+(z-doors.position.z)**2<46**2
    if(!roomRoot.visible){slide=0;return}
    const foot=visitor&&visitor.y<hall.datum+hall.ceiling?opening(visitor.x,visitor.z,4.2):0
    const target=Math.max(foot,opening(x,z,2.5))
    slide=ease(slide,target,target>slide?16:4.81,dt)
    for(const {s,leaf} of leaves)leaf.position.x=s*width*(.5+slide)
  }}
}
