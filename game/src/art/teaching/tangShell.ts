import * as T from 'three'
import {Batch,tint,type Geo,type P3} from '../core/mesh'
import {type Surfaces} from '../core/surfaces'
import {sin,cos,TAU,rng,eachEdge,max,hypot,type Point} from '../../math'
import {drumX,drumZ,flyTower,skyDeck,wingBlocks,lobbyWall,arc,baseY} from '../../world/buildings/theatre'

export function roundHall(s:Surfaces,white:T.Material,glass:T.Material){
  const root=new T.Group(),b=new Batch(),panel=b.get(white),g=b.get(s.plain),pane=b.get(glass),light=b.get(s.windowLight)
  const axis=(a:number,r:number,y:number):P3=>[sin(a)*r,y,cos(a)*r]
  const n=64,step=TAU/n,cream='#f3f3ed'
  root.position.set(drumX,baseY,drumZ);root.userData.surveyed=true
  g.pole(0,-1,0,15.403,15.403,15.377,'#365365',n)
  for(let i=0;i<n;i++){
    const a=step*i,t=a+step
    const strip=(geo:Geo,r:number,h:number,y:number,w:number,tone:string)=>geo.wall(
       [sin(a)*r,cos(a)*r],[sin(t)*r,cos(t)*r],w,y,h,tone,geo===panel?2.79:0)
    for(const [lo,hi] of [[.281,4.76],[5.53,9.56],[10.082,11.61],[12.03,13.452],[14.4,15.013]]){
      const r=lo>14?11.283:15.529
      pane.quad(axis(a,r,lo),axis(t,r,lo),axis(t,r,hi),axis(a,r,hi),i%3?'#daebea':'#adbfca')
      const [x,,z]=axis(a,r+.056,6)
      g.box(x,(lo+hi)/2,z,.123,hi-lo,.11,'#8c9292',a)
      strip(g,r+.06,.079,hi-.324,.107,'#a6acad')
    }
    strip(panel,15.588,.781,-.074,.376,'#ababa1')
    for(const [y,h] of [[5.166,.82],[9.795,.998],[11.883,.394],[13.874,.944]]){
      strip(panel,15.616,h,y,.527,cream)
      strip(g,15.648,.046,y-h/2-.047,.667,'#868f94')
    }
    // The pergola at the drum projects over the footway. Exposed square
    // beams and inclined ribs leave real gaps for light and sky.
    if(i<19||i>=36){
      strip(panel,20.24,.922,5.173,.371,cream)
      strip(g,20.28,.058,5.662,.394,'#bec0b6')
      strip(g,20.252,.147,4.682,.389,'#939894')
      for(let k=0;k<4;k++)strip(g,20.161, k===3?.064:.026,5.837+.171*k,.057,'#848b8c')
      for(let k=0;k<6;k++)strip(panel,16.17+k*.691,.124,9.314-k*.358,.133,cream)
      if(i%2===0){
        const r=20.211
        panel.box(sin(a)*r,6.1,cos(a)*r,.24,2.817,.285,cream,a)
        panel.rod(axis(a,r,7.399),axis(a,15.711,9.831),.195,.195,'#ffffff',4)
        g.rod(axis(a,20.194,7.206),axis(a,15.66,7.206),.093,.093,'#c8c9c4',4)
        light.pole(sin(a)*17.79,4.708,cos(a)*17.79,.104,.14,.04,'#fff8d5')
      }
    }
    for(let k=0;k<4;k++)strip(g,15.75,.047,14.51+k*.193,.046,'#afbfc4')
    if(i%2===0)g.pole(sin(a)*15.714,14.14,cos(a)*15.714,.049,.049,1.022,'#828988',6)
  }
  g.pole(0,4.769,0,20.345,20.311,.416,'#dfded6',n)
  g.pole(0,14.11,0,15.94,15.95,.275,'#eceae4',n)
  panel.pole(0,15.02,0,11.916,11.918,.253,'#ede7db',n)
  g.pole(0,15.273,0,11.866,1.23,1.92,'#bc8166',n)
  g.pole(0,17.16,0,1.29,1.254,.166,'#a08665',16)
  for(let j=0;j<18;j++)g.rod(axis(j*TAU/18,11.881,15.28),axis(j*TAU/18,1.201,17.19),.041,.038,'#855d4d',5)
  b.finish(root)
  return root
}

export function shell(root:T.Group,s:Surfaces,white:T.Material,glass:T.Material){
  const b=new Batch(),g=b.get(s.plain),w=b.get(white),v=b.get(glass),m=b.get(s.metal)
  const random=rng(97)
  const flip=(p:Point[])=>p.map(([u,d])=>[u,-d] as Point)
  const air=(x:number,h:number,z:number,a=0)=>{
    g.box(x,h+.64,z,1.858,1.288,1.12,'#dfe0d8',a)
    m.box(x,h+.91,z,1.994,.63,1.215,'#80888d',a)
    for(let i=0;i<5;i++)g.box(x,h+.702+i*.114,z,2.022,.036,1.24,'#c4cac6',a)
    for(const side of [-1,1])g.pole(x+cos(a)*side*.437,h+1.303,z-sin(a)*side*.437,.397,.397,.09,'#616868',12)
  }
  for(const {ring,h} of wingBlocks){
    const outline=flip(ring)
    g.floor(outline,h-.054,'#aca9a2',3)
    eachEdge(outline,(a,c)=>{
      const length=hypot(c[0]-a[0],c[1]-a[1])
      if(length<.5)return
      const count=max(1,Math.round(length/2.264))
      w.wall(a,c,.35,(h-1.4)*.5,h+1.49,'#f7f4ec',2.66)
      g.wall(a,c,.461,h+.103,.099,'#999d9b')
      w.wall(a,c,.513,h-.342,.854,'#f9f7f1',2.74)
      for(let j=0;j<3;j++){
        const y=h*(j+.53)/3
        g.wall(a,c,.49,y,.014+h/5.219,'#9e988e')
        v.wall(a,c,.58,y,h/5.69,j===1?'#c4d7df':'#cbd3d1')
        g.wall(a,c,.65,y+h/14,.061,'#c7d0d1')
        g.wall(a,c,.639,y-h/11,.094,'#8a9398')
      }
      if(length>3)for(let j=0;j<count;j++){
        const x=a[0]+(c[0]-a[0])*j/count,z=a[1]+(c[1]-a[1])*j/count
        const wide=j%4===0
        if((Math.abs(x)<17.9&&-z>19.6)||(-z<17&&Math.abs(x)<18))continue
        w.box(x,h/2-.242,z,wide?.661:.098,h-.037,wide?.661:.676,wide?'#f5f5ed':'#a0a4a3',-Math.atan2(c[1]-a[1],c[0]-a[0]),2.21)
      }
    },true)
  }
  for(let j=0;j<8;j++)air(26.87+j*1.712,13.51,-49.37+j*1.653,.76)
  for(let j=0;j<6;j++)air(-41.3+j*1.389,12.77,-39-j*1.665,-.81)
  const roof=(poly:Point[],h:number,base:number)=>{
    const ring=flip(poly)
    eachEdge(ring,(a,c)=>{
      w.wall(a,c,.351,(h+base)/2,h-base,'#d8ad87',2.706)
      for(let y=base+.282;y<h-.42;y+=2.159){
        g.wall(a,c,.399,y,.167,'#f4e8dc')
        g.wall(a,c,.407,y-.13,.053,'#97836c')
      }
      g.wall(a,c,.562,h-.27,.643,'#ccd1ce')
      m.wall(a,c,.613,h+.088,.109,'#858d90')
    },true)
    g.floor(ring,h,'#e2e0d9')
    for(let k=1;k<37;k++){
      const a=poly[0],c=poly[1],d=poly[2],e=poly[3],p=k/37
      g.wall([a[0]+(c[0]-a[0])*p,-a[1]],[e[0]+(d[0]-e[0])*p,-e[1]],.04,h+.011,.06,'#a8adad')
    }
  }
  roof(skyDeck,18.647,10.46)
  roof(flyTower,23.84,11.43)
  g.floor(flip([...lobbyWall,[16.62,31.126],[-16.62,31.126]]),11.506,'#d5d3c6')
  g.floor(flip([...lobbyWall.map((_,i)=>arc((i-12)*.047,26.384)),[15.11,31.126],[-15.11,31.126]]),14.267,'#b5b9b8')
  g.box(0,12.271,-29.819,26.432,3.436,1.11,'#d3bc9b')
  for(let i=0;i<12;i++){
    const x=-33.087+i*.663
    m.box(x,12.919,-36.14,.478,.021,1.204,tint('#79858c',.77+.55*random()))
  }
  b.finish(root)
}
