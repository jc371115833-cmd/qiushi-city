import * as T from 'three'
import {type Climb,type ClimbCourse,type Flag,type ClimbId,centre,ribbon} from '../../activities/sports/cycling'
import {dist,move,sin} from '../../math'
import {groundY} from '../../world/relief'
import {createPerson} from '../people/people'
import {Geo,basicMat,flatMat,canvasMap,textPlate,shadow,type P3} from '../core/mesh'
import type {V2} from '../../math'

const navy='#112b42',white='#fffce9',mint='#54ffdb',tangerine='#ff672e',cream='#ffda6d'
function banner(index:number,gate:Flag,last:boolean){
  const map=canvasMap(576,84,c=>{
    c.fillStyle=last?tangerine:navy;c.fillRect(0,0,576,84)
    c.fillStyle=last?navy:mint;c.fillRect(0,79,576,5)
    for(let u=0;u<6;u++)for(let v=0;v<5;v++){
      if((v+u)%2)continue
      for(const left of [0,480]){
        c.fillStyle=last?navy:u<3?mint:white
        c.fillRect(left+u*16,v*16,16,16)
      }
    }
    c.font='bold 49px Race, sans-serif';c.fillStyle=last?white:mint;c.textAlign='center'
    c.fillText(last?'FINISH':('0'+(index+1)).slice(-2),last?205:159,57)
    c.font='900 44px "Microsoft YaHei", sans-serif';c.fillStyle=white
    c.fillText(last?'冲  线':gate.label,last?388:329,55,247)
  })
  const mesh=new T.Mesh(new T.PlaneGeometry(5.48,.788),new T.MeshBasicMaterial({map}))
  mesh.position.set(gate.x,gate.h+3.56,gate.z);mesh.rotation.y=-gate.yaw
  return mesh
}

// A painted timing band follows each corner and the camber below it.
// All coordinates are evaluated in the live riding surface frame.
function paint(course:ClimbCourse,gate:Flag){
  const mat=new Geo(),tape=new Geo()
  const mid=gate.side*1.42,r=gate.side?1.052:2.183
  function vertex(d:number,dx:number,h=.103):P3{
    const a=course.position(gate.s-d),p=move(a,a.yaw,0,mid+dx)
    return [p.x,groundY(p.x,p.z)+h,p.z]
  }
  function mark(x:number,to:number,d:number,end:number,color:string,raised=.118){
    tape.quad(vertex(d,x,raised),vertex(d,to,raised),vertex(end,to,raised),vertex(end,x,raised),color)
  }
  for(let i=0;i<16;i++){
    const s=i*ribbon/16,d=(i+1)*ribbon/16
    for(let j=0;j<4;j++){
      const a=-r+r*.5*j,b=a+r*.5
      mat.quad(vertex(s,a),vertex(s,b),vertex(d,b),vertex(d,a),mint)
    }
    for(const k of [-1,1])mark(r*k,(r-.078)*k,s,d,mint)
  }
  mark(-r,r,ribbon,ribbon-.117,mint)
  for(let j=0;j<6;j++){
    const x=-r+r*j/3,y=-r+r*(j+1)/3
    mark(x,y,centre-.226,centre+.226,navy,.133)
    mark(x,y,centre-.14,centre+.14,white,.141)
  }
  for(const s of [1,-1])for(const d of [1.54,2.47,6.24,7.17]){
    const x=.76*s
    tape.quad(vertex(d-.4,0,.15),vertex(d+.035,0,.15),vertex(d+.58,x,.15),vertex(d+.17,x,.15),white)
  }
  return [mat.mesh(basicMat({side:T.DoubleSide,transparent:true,depthWrite:false,opacity:.42}),false,false),
    tape.mesh(basicMat({side:T.DoubleSide}),false,false)] as const
}
function poles(g:Flag,finish:boolean){
  const frame=new Geo(),light=new Geo()
  const color=finish?tangerine:navy
  for(const sign of [-1,1]){
    const {x,z}=move(g,g.yaw,0,sign*2.86),base=groundY(x,z)-.14
    const height=g.h+3.92-base
    frame.pole(x,base,z,.23,.174,.57,navy,10)
    frame.pole(x,base+.48,z,.125,.121,height-.45,color,12)
    frame.pole(x,base+.64,z,.141,.139,.57,tangerine,10)
    for(const d of [.47,.63,1.14,1.31,height-.94,height-.75]){
      light.pole(x,base+d,z,.144,.144,.073,d>.65?white:cream,12)
    }
    const a=move(g,g.yaw,.113,sign*2.86),b=move(g,g.yaw,.113,sign*2.16)
    frame.rod([a.x,g.h+2.32,a.z],[b.x,g.h+3.22,b.z],.053,.053,navy)
    for(let n=0;n<3;n++){
      const near=move(g,g.yaw,0,sign*(2.8-n*.206))
      light.box(near.x,g.h+3.105,near.z,.144,.051,.124,cream,-g.yaw)
    }
  }
  const back=move(g,g.yaw,.069)
  frame.box(back.x,g.h+3.56,back.z,5.62,.838,.128,color,-g.yaw)
  light.box(g.x,g.h+3.15,g.z,5.61,.04,.149,finish?cream:mint,-g.yaw)
  for(let i=0;i<22;i++){
    const p=move(g,g.yaw,0,(i-10.5)*.25)
    light.box(p.x,groundY(p.x,p.z)+.118,p.z,.251,.023,finish?.47:.14,i%2?navy:white,-g.yaw)
  }
  return [frame.mesh(flatMat(),false),light.mesh(basicMat(),false,false)]
}
function fans(c:ClimbCourse,index:number){
  const finish=index===c.flags.length-1
  const gather=index===0?0:index===(c.id==='ascent'?4:5)?1:finish?2:-1
  const group=new T.Group()
  const crowd:ReturnType<typeof createPerson>[]=[]
  if(gather<0)return {crowd,group}
  const g=c.flags[index]
  const slogans=c.id==='ascent'?['今天不推车','坡度不算绩点','教七就快到了']:['骑出西门','最陡一段！','放学一起骑']
  for(const sign of [-1,1]){
    if(!finish&&sign!==(gather===0?1:-1))continue
    const line=new T.Group()
    const hub=move(g,g.yaw,-2.66,sign*3.13)
    const base=groundY(hub.x,hub.z)
    line.position.set(hub.x,base,hub.z);line.rotation.y=-g.yaw-sign*1.18
    const bar=new Geo()
    for(const u of [-1,1])bar.pole(u,-.2,0,.029,.029,1.067,navy,8)
    bar.box(0,.573,0,2.13,.472,.033,navy)
    const card=textPlate(sign===1&&finish?'再冲一下！':slogans[gather],2.1,.45,
      {bg:sign>0?'#ec5229':navy,color:sign>0?white:mint,border:white,emissive:.44,width:384})
    card.position.set(0,.573,.022)
    line.add(bar.mesh(flatMat()),card)
    group.add(line)
    for(let k=0;k<3;k++){
      const seat=move(g,g.yaw,-1.71-k*.99,sign*(3.68+.14*(k%2)))
      const person=createPerson(finish&&k===1?(c.id==='ascent'?18:8):112+index+k*3+sign)
      const root=person.root
      root.rotation.y=-g.yaw-sign*(.89+.15*k)
      root.position.set(seat.x,groundY(seat.x,seat.z)+.071,seat.z)
      root.add(shadow(1.08,.91));group.add(root);crowd.push(person)
    }
  }
  return {crowd,group}
}
function build(c:ClimbCourse){
  const root=new T.Group()
  const flags=c.flags.map((g,i)=>{
    const group=new T.Group(),finish=i===c.flags.length-1
    const [mat,tape]=paint(c,g)
    const team=fans(c,i)
    group.add(...poles(g,finish),mat,tape,banner(i,g,finish),team.group)
    root.add(group)
    return {group,mat,tape,g,team}
  })
  return {root,flags}
}

export class RaceFlags{
  root=new T.Group()
  private routes:Partial<Record<ClimbId,ReturnType<typeof build>>>={}
  update(r:Climb,cam:V2,time:number){
    let current=this.routes[r.id]
    if(!current){current=this.routes[r.id]=build(r.course);this.root.add(current.root)}
    for(const child of this.root.children)child.visible=child===current.root
    for(const [i,{group,g,mat,tape,team}] of current.flags.entries()){
      group.visible=i>=r.index-1&&dist(g,cam)<98&&g.s-r.s> -7.9
      if(!group.visible)continue
      team.group.visible=dist(g,cam)<54
      if(team.group.visible)for(const [k,person] of team.crowd.entries()){
        const wave=sin(time*1.48+k*3.62)>-.34||r.rung&&r.index===i
        person.pose(wave?'wave':'idle',time+k*.093)
      }
      const active=i===r.index
      mat.visible=tape.visible=i>=r.index
      mat.material.opacity=active?(r.ready?.64:r.rung?.22:.43)+.07*sin(time*6):.26
    }
  }
}
