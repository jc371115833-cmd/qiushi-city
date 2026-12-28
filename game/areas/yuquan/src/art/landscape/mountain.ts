import {bankFerns} from './woodland'
import * as T from 'three'
import {Batch,textPlate,type P3,tint} from '../core/mesh'
import type {Surfaces} from '../core/surfaces'
import {PI,TAU,cos,sin,rng,lerp,type Point} from '../../math'
import {sites} from '../../world/survey'
import {groundY,interval,treadCount,alongWalk} from '../../world/relief'
import {qinPosts,tablet,trailSigns,clearings,hillSeats} from '../../world/scenery/ridge'

function gazebo(root:T.Group,b:Batch,s:Surfaces){
  const {x,z}=sites.qin,y=groundY(x,z)
  const stone=b.get(s.paving),wood=b.get(s.plain),tiles=b.get(s.trim)
  const rad=PI/3
  const p=(angle:number,r:number,h:number):P3=>[x+r*cos(angle),y+h,z+r*sin(angle)]
  const beam=(a:P3,d:P3,r=.093,c='#55352b',n=7)=>wood.rod(a,d,r,r,c,n)
  stone.pole(x,y-.29,z,3.48,3.48,.34,'#8d8372',6,2.3)
  stone.pole(x,y+.04,z,3.21,3.21,.067,'#c6bca6',6,2.7)
  for(let i=0;i<6;i++){
    const a=i*rad,d=(i+1)*rad,[u,v]=qinPosts[i]
    wood.pole(u,y+.16,v,.156,.134,2.99,'#6b4431',12)
    stone.pole(u,y+.083,v,.243,.221,.23,'#87847c',10,1.4)
    for(const h of [.35,2.68,2.86])wood.pole(u,y+h,v,.178,.178,.065,'#402820')
    for(const h of [2.63,2.95,3.07])beam(p(a,2.636,h),p(d,2.636,h),.098,'#563528',8)
    for(const j of [-1,1]){
      beam(p(a,2.63,2.25),p(a+j*.29,2.43,2.698),.074,'#7b5035')
      beam(p(a,2.63,2.58),p(a+j*.37,2.36,2.879),.05,'#442b20')
    }
    beam(p(a,2.63,2.57),p(a,3.34,3.43),.085)
    beam(p(a,.13,4.59),p(a,3.94,3.42),.139)
    if(i!==1&&i!==2&&i!==5){
      for(const h of [.51,.87,1.06])beam(p(a,2.58,h),p(d,2.58,h),h===.51?.118:.061)
      for(let j=0;j<5;j++)beam(p(a,2.15+.099*j,.543),p(d,2.15+.099*j,.543),.068,'#76482c',5)
      for(let j=1;j<=12;j++){
        const t=j/13,u=p(a,2.563,.58),v=p(d,2.563,.58)
        const f=lerp(u[0],v[0],t),r=lerp(u[2],v[2],t)
        beam([f,y+.58,r],[f,y+1.03,r],.025)
      }
    }
    const roof=(t:number,l:number):P3=>{
      const r=.122+3.969*t,h=4.96-1.69*Math.pow(t,.61)+.54*(2*l-1)**4*t**4
      const A=p(a,r,h),B=p(d,r,h)
      return [lerp(A[0],B[0],l),y+h,lerp(A[2],B[2],l)]
    }
    for(let j=0;j<25;j++){
      const f=j/25,t=(j+1)/25
      for(let v=0;v<6;v++){
        const r=v/6,h=(v+1)/6
        tiles.quad(roof(r,f),roof(r,t),roof(h,t),roof(h,f),j%3===1?'#464845':'#373c40')
        tiles.rod(roof(r,f),roof(h,f),j?.024:.11,j?.04:.13,j?'#525657':'#3a3c3b',5,false)
      }
      tiles.rod(roof(1,f),roof(1,t),.08,.08,'#343738',6)
      if(j%2===1)beam(roof(.18,f),roof(1,f),.056,'#603a28',6)
    }
    tiles.rod(roof(1,0),p(a,4.34,4.11),.132,.028,'#464744')
  }
  wood.pole(x,y+4.69,z,.45,.25,.47,'#323533',12)
  wood.ellipsoid(x,y+5.29,z,.215,.217,.215,'#484742')
  wood.pole(x,y+5.36,z,.132,.025,.37,'#383834')
  const board=textPlate('秦 亭',1.36,.452,{font:'Brush',bg:'#392f24',color:'#dfbb72',border:'#926645'})
  board.position.set(x,y+2.76,z+2.404);root.add(board)
}

function signposts(root:T.Group,b:Batch,s:Surfaces){
  const g=b.get(s.plain),wood=b.get(s.bark)
  for(const {x,z,yaw,top,base} of trailSigns){
    const y=groundY(x,z)
    wood.box(x,y+1.2,z,.146,2.51,.132,'#bd9662',yaw,1.5)
    g.box(x,y+1.917,z,1.54,.7,.16,'#554134',yaw)
    g.box(x,y+2.248,z,1.573,.045,.194,'#99734c',yaw)
    for(let i=0;i<2;i++){
      const t=textPlate(i?base:top,1.409,i?.194:.32,{color:i?'#e9dcc2':'#fff5d6',width:384})
      t.position.set(x+.087*sin(yaw),y+(i?1.755:2.041),z+.087*cos(yaw));t.rotation.y=yaw;root.add(t)
    }
  }
  const {x,z}=tablet,y=groundY(x,z),a=1.009
  const stone=b.get(s.masonry)
  stone.pole(x,y-.22,z,1.51,1.118,.584,'#a3988b',8,2.7)
  stone.box(x,y+1.39,z,1.49,2.349,.68,'#c5b6a1',a,2.7)
  stone.box(x,y+2.518,z,1.448,.166,.63,'#c7b3a0',a+.082,2.7)
  for(const [i,label] of Array.from('浙大毅行').entries()){
    const face=textPlate(label,.397,.382,{font:'Brush',color:'#882f1b'})
    face.position.set(x+.349*sin(a),y+2.14-.421*i,z+.349*cos(a));face.rotation.y=a;root.add(face)
  }
}

function restStops(b:Batch,s:Surfaces){
  const stone=b.get(s.paving),base=b.get(s.masonry),top=b.get(s.plain),r=rng(12970)
  for(const {x,z,w,d,yaw} of clearings){
    const y=groundY(x,z)
    const n=Math.round(w/1.296),m=Math.round(d/.715)
    stone.box(x,y-.053,z,w,.221,d,'#6b6c61',yaw,1.5)
    for(let i=0;i<n;i++)for(let j=0;j<m;j++){
      const u=(i+.5)*w/n-w*.5,v=(j+.5)*d/m-d*.5
      const X=x+cos(yaw)*u+sin(yaw)*v,Z=z+cos(yaw)*v-sin(yaw)*u
      stone.box(X,y+.065,Z,w/n-.012,.0284,d/m-.009,tint('#bfbbb1',.813+r()*.289),yaw,1.688)
    }
  }
  for(const {x,z,yaw} of hillSeats){
    const y=groundY(x,z)
    for(const k of [-1,1]){
      const a=x+cos(yaw)*k*.713,c=z+sin(yaw)*k*.713
      base.box(a,y+.243,c,.244,.447,.393,'#8b8c7a',-yaw,1.87)
      top.box(a,y+.448,c,.231,.044,.391,'#656453',-yaw)
    }
    base.box(x,y+.504,z,2.17,.113,.508,'#cecbc0',-yaw,1.62)
    stone.box(x,y+.569,z,2.142,.022,.483,'#d6d3c9',-yaw,1.98)
  }
}

function foundation(b:Batch,s:Surfaces){
  const {x,z}=sites.yanqing,g=b.get(s.masonry),plain=b.get(s.plain)
  const r=rng(8476)
  const run=(a:Point,d:Point,h:number)=>{
    const len=Math.hypot(d[0]-a[0],d[1]-a[1]),n=Math.ceil(len/.55)
    const angle=-Math.atan2(d[1]-a[1],d[0]-a[0])
    for(let j=0;j<n;j++){
      const t=(j+.5)/n,u=x+lerp(a[0],d[0],t),v=z+lerp(a[1],d[1],t)
      const m=h*(sin(j*.841)*.17+.84+r()*.26)
      const floor=groundY(u,v)
      g.box(u,floor+m-.412,v,len/n-.006,.841,.48,tint('#776f60',.72+r()*.42),angle,1.73)
      plain.box(u,floor+m+.033,v,len/n,.083,.58,'#786e5b',angle)
    }
  }
  run([-5.6,-.16],[-5.6,5.4],.39);run([-5.6,5.4],[4.92,5.4],.44)
  run([4.92,5.4],[4.92,-3.45],.57);run([4.92,-3.45],[-1.4,-3.45],.52)
  run([-3,2.61],[3.3,2.61],.268)
  for(let i=0;i<53;i++){
    const a=x+r()*9-4.6,c=z+r()*7-3.2
    g.box(a,groundY(a,c)+.09,c,.32,.18,.237,r()<.57?'#706655':'#794d40',r()*PI,1.7)
  }
}
function understory(b:Batch,s:Surfaces){
  const r=rng(82313),g=b.get(s.plain),leaf=b.get(s.trim)
  for(let i=4;i<treadCount-6;i+=2){
    const [x,z]=alongWalk(i*interval)
    const [a,d]=alongWalk((i+1)*interval)
    const dir=Math.atan2(a-x,z-d)
    for(const sign of [-1,1]){
      const radial=(1.61+r()*1.8)*sign
      const u=x+radial*cos(dir),v=z+radial*sin(dir)
      const y=groundY(u,v)
      if(r()<.29){
        const k=.076+r()*.3
        g.ellipsoid(u,y-.048,v,k,.58*k,k*.83,tint('#776b57',.59+r()*.63),6,4)
      }
      for(let j=0;j<6;j++){
        const theta=r()*TAU,len=.19+r()*.46,w=.014+r()*.026
        const tip:P3=[u+cos(theta)*len,y+len*(.27+r()*.8),v+sin(theta)*len]
        const mid:P3=[lerp(u,tip[0],.42),lerp(y,tip[1],.47)+len*.36,lerp(v,tip[2],.42)]
        const ux=-sin(theta)*w,vz=cos(theta)*w
        const l:P3=[mid[0]+ux,mid[1],mid[2]+vz],f:P3=[mid[0]-ux,mid[1],mid[2]-vz]
        leaf.quad([u,y-.039,v],l,tip,f,tint(r()<.5?'#537831':'#717d3b',.5+r()*.79))
      }
    }
  }
}
export function mountain(s:Surfaces){
  const root=new T.Group(),b=new Batch()
  gazebo(root,b,s);signposts(root,b,s);foundation(b,s);restStops(b,s)
  b.finish(root)
  const near=new T.Group(),foliage=new Batch()
  understory(foliage,s)
  foliage.finish(near,false,true)
  near.add(bankFerns())
  root.add(near)
  return {root,near}
}
