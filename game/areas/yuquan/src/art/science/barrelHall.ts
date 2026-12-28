import {Front} from '../core/front'
import type {P3} from '../core/mesh'
import type {Zone} from '../retail/shopfront'
import {gallery,works,barrel as b,archHeight} from '../../world/buildings/instrumentWorks'
import {factoryWindow} from './worksWindows'
import {labGlass} from '../teaching/labGlass'

const w=b.w,a=works.w,h=b.eaves,back=gallery.rear,d=b.front
export const barrelFront=new Front(works.pt(a,d),works.pt(a+w,d))
const rear=new Front(works.pt(a+w,back),works.pt(a,back))
const sides=[new Front(works.pt(a+w,d),works.pt(a+w,back)),new Front(works.pt(a,back),works.pt(a,d))]
const slate='#566977',beam='#585751',putty='#afa493',brick='#ac674e'
function shell(k:Zone){
  const f=barrelFront
  for(let j=0;j<b.n;j++){
    const x=w*j/b.n,y=w*(j+1)/b.n,p=archHeight(x),q=archHeight(y)
    const v=(u:number,z:number,h:number)=>f.at(u,h,z)
    const first=.418,last=back-d-.366
    k.steel.quad(v(x,first,p),v(y,first,q),v(y,last,q),v(x,last,p),j%7===1?'#607481':slate)
    for(const [wall,depth] of [[f,.419],[rear,.368]] as const){
      const pt=(u:number,v:number,t:number)=>wall.at(u,v,t)
      k.stucco.quad(pt(x,h-.015,0),pt(y,h-.015,0),pt(y,q,0),pt(x,p,0),brick,[0,0,(y-x)/3,((p+q)*.5-h)/3])
      k.steel.quad(pt(x,p-.186,depth),pt(y,q-.186,depth),pt(y,q,depth),pt(x,p,depth),'#c6b9a5')
      k.g.quad(pt(x,p-.186,.01),pt(y,q-.186,.01),pt(y,q-.186,depth),pt(x,p-.186,depth),beam)
      wall.line(k.steel,[x,p+.013,depth],[y,q+.013,depth],.047,'#dbd3bf',5)
    }
    for(let i=0;i<3;i++){
      const u=x+(y-x)*i/3,t=p+(q-p)*i/3
      f.box(k.metal,u,t+.009,(first+last)/2,.038,.038,first-last,'#83939b')
    }
  }
  for(let i=0;i<9;i++){
    const z=(back-d)*i/8
    for(let j=0;j<b.n;j++){
      const u=w*j/b.n,v=w*(j+1)/b.n
      f.line(k.finish,[u,archHeight(u)+.027,z],[v,archHeight(v)+.027,z],.028,beam,4)
    }
  }
}
function side(k:Zone,s:Front,left:boolean){
  const n=8,len=s.len/n
  s.face(k.stucco,s.len*.5,(h-1.481)/2,0,s.len,h+1.481,brick,3.421)
  s.box(k.stone,s.len/2,-.069,.061,s.len,2.331,.135,'#887e70',2.589)
  const off=left?-back:0
  s.box(k.steel,(s.len+off)/2,h-.028,.1,s.len-off+.532,.201,.314,slate)
  for(let i=0;i<n;i++){
    const x=i*len
    if(x<off-.041)continue
    s.box(k.stucco,x+.115,3.023,.077,.308,6.11,.218,'#9b5a46',2.145)
    factoryWindow(k,s,x+len*.5,3.593,len-.889,3.264,5,i)
    for(const sign of [-1,1])s.face(k.finish,x+len*.5,3.466+.419*sign,.117,len-.837,.039,beam)
    if(i%3===0){
      s.line(k.steel,[x+.124,-.877,.297],[x+.124,h,.297],.074,putty)
      for(let j=0;j<4;j++)s.box(k.metal,x+.124,1.053+1.526*j,.225,.193,.055,.161,beam)
    }
  }
}
function industrialDoor(k:Zone,s:Front){
  const x=w/2,y=-.537
  s.box(k.g,x,1.744,.079,6.066,5.204,.184,'#4b4943')
  for(const sign of [-1,1]){
    const u=x+sign*1.427
    s.box(k.steel,u,(y+4.13)/2,.177,2.844,4.13-y,.087,'#345753')
    for(let i=0;i<=15;i++)s.box(k.metal,u-1.381+i*.184,1.773,.251,.043,4.492,.064,'#4c6d64')
    for(const i of [-.168,2.547,3.434,4.071])s.box(k.steel,u,i,.301,2.836,.107,.124,'#254541')
    for(const side of [-1,1])s.box(k.steel,u+side*1.385,1.781,.302,.102,4.672,.122,'#254541')
    for(let j=0;j<4;j++)labGlass(s,k,u-.971+j*.647,2.994,.292,.606,.762,true,'#849897')
    s.line(k.metal,[x+sign*.179,.814,.441],[x+sign*.179,1.364,.441],.033,'#c5c2b5')
  }
  s.box(k.steel,x,4.33,.293,8.856,.147,.728,beam)
  s.box(k.finish,x,4.443,.584,9.125,.099,.276,putty)
  for(let j=-4;j<=4;j++)s.box(k.metal,x+j*.971,4.28,.372,.077,.249,.511,'#493f36')
}
function end(k:Zone,s:Front,gate:boolean){
  s.face(k.stucco,w*.5,(h-1.266)*.5,0,w,h+1.271,brick,3.71)
  s.box(k.stucco,w/2,h-.215,.027,w,.427,.134,'#984f3e',2.616)
  s.box(k.stone,w*.5,-.143,.056,w,2.322,.127,'#7e786f',2.14)
  for(let i=0;i<=4;i++)s.box(k.stucco,.171+(w-.342)*i/4,2.552,.081,.324,7.184,.221,'#945540',2.432)
  s.box(k.steel,w/2,h+.403,.221,3.827,.751,.175,beam)
  for(let i=0;i<6;i++)s.box(k.finish,w/2,h+.123+i*.112,.307,3.722,.044,.079,putty)
  for(let i=0;i<4;i++){
    const x=(i+.5)*w/4
    if(!gate||i===0||i===3)factoryWindow(k,s,x,2.831,3.683,2.661,5,i)
    factoryWindow(k,s,x,5.293,3.676,1.117,5,i+3)
  }
  if(gate)industrialDoor(k,s)
  else for(const u of [4.611,13.836]){
    const path:P3[]=[[-.546,3.024,.35],[-.228,4.012,.38],[.226,4.016,.38],[.54,3.021,.35]]
    for(let i=1;i<path.length;i++){
      const [x,y,d]=path[i-1],[q,r,a]=path[i]
      s.line(k.metal,[x+u,y,d],[q+u,r,a],.028,beam,5)
    }
    s.box(k.finish,u,2.692,.33,1.157,1.241,.761,'#aba99e')
  }
}
export function barrelHall(k:Zone){
  shell(k)
  side(k,sides[0],false)
  side(k,sides[1],true)
  end(k,rear,false)
  end(k,barrelFront,true)
}
