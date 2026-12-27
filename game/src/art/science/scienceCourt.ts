import * as T from 'three'
import {Batch,Geo,type P3,canvasMap,flatMat,tileTexture} from '../core/mesh'
import type {Surfaces} from '../core/surfaces'
import {Front} from '../core/front'
import {rng,sin,cos,type Point} from '../../math'
import {frontStairs,sideStairs,leftSteps,terrace as y,piers,lWing,pots} from '../../world/buildings/scienceHall'

// Bare, streaked cast concrete is shared by the low parapet and both
// cheek walls. Keep the wall scale independent of the ceramic cladding.
function castConcrete(){
  const r=rng(9467)
  return flatMat({map:tileTexture(canvasMap(512,512,c=>{
    c.fillStyle='#ddd8d3';c.fillRect(0,0,512,512)
    for(let i=0;i<720;i++){
      c.globalAlpha=.018+r()*.084;c.fillStyle=i%3?'#716760':'#fffefe'
      c.fillRect(r()*512,r()*440-50,1+r()*3,25+r()*320)
    }
    c.globalAlpha=.46;c.fillStyle='#615758'
    for(let j=0;j<4;j++)c.fillRect(j*128,0,1.25,512)
    c.globalAlpha=.19
    for(let j=0;j<3400;j++)c.fillRect(r()*512,r()*512,r()*2.1,r())
  }))})
}

export function cycad(g:Geo,leaves:Geo,x:number,y:number,z:number,k=1,seed=16){
  const random=rng(seed)
  g.disk(x,y+.008,z,k*.404,'#55423b',19)
  g.pole(x,y,z,.258*k,.348*k,.425*k,'#925845',17)
  g.pole(x,y+.404*k,z,.374*k,.376*k,.065*k,'#c98461',17)
  g.disk(x,y+.472*k,z,.331*k,'#372d23',17)
  g.pole(x,y+.448*k,z,.069*k,.124*k,.349*k,'#674c28',9)
  const at=(t:number,a:number,len:number,flank=0):P3=>[
    x+k*(cos(a)*len*t-flank*sin(a)),y+k*(.683+.861*t-(len-.195)*1.56*t*t),z+k*(sin(a)*len*t+flank*cos(a))]
  for(let i=0;i<22;i++){
    const a=i*2.414+random()*.25,len=.36+.503*i/22+random()*.05
    for(let j=0;j<11;j++){
      const t=j/11,u=t+1/11,l=.022+.105*sin(.18+2.918*t)
      for(const s of [-1,1]){
        const tip=at(u+.092,a,len,l*s)
        tip[1]-=.042*k
        leaves.tri(at(t,a,len),at(u,a,len),tip,i<6?'#5c8438':i%2?'#344f28':'#23472c')
      }
    }
  }
}

export function scienceCourt(s:Surfaces,root:T.Group,details:T.Group,base:Batch,trim:Batch){
  const concrete=castConcrete(),wall=base.get(concrete),g=base.get(s.plain),stone=base.get(s.stone),metal=trim.get(s.metal)
  const extras=trim.get(s.plain),leaves=trim.get(s.trim)
  // The space beneath the glass corner is open. Support only its piers.
  wall.floor(lWing,y-.038,'#e9e5df',2.8)
  const soffit=new Geo()
  soffit.floor(lWing,y-.365,'#978e89',2.9)
  root.add(soffit.mesh(s.trim))
  stone.floor(lWing,y,'#c5bfb8',1.99)
  for(const [u,d] of piers){
    wall.box(u,(y-.58)/2,-d,.565,y-.12,.565,'#ddd7d0',0,2.8)
    g.box(u,.169,-d,.592,.36,.592,'#665f5b')
    wall.box(u,y-.423,-d,.705,.272,.705,'#b6aca4',0,2.84)
  }
  function rail(a:Point,b:Point){
    const f=new Front(a,b),u=f.len/2
    f.box(wall,u,y-.151,0,f.len+.021,.383,.36,'#d9d1c9',3.4)
    f.box(g,u,y-.334,0,f.len,.036,.368,'#4e4740')
    f.box(wall,u,y+.653,0,f.len+.068,.661,.227,'#e1dbd5',3.4)
    f.box(stone,u,y+.991,0,f.len+.073,.066,.239,'#c6b9ad',1.77)
    f.box(g,u,y+.324,0,f.len,.046,.235,'#675f5c')
    const n=Math.ceil(f.len/2.511)
    for(let j=0;j<=n;j++)f.box(g,j*f.len/n,y+.167,0,.102,.433,.093,'#685f58')
  }
  rail(lWing[5],lWing[0]);rail(lWing[0],lWing[1])
  rail([-10.33,2.757],[-4.62,2.757])
  rail([4.376,2.757],[19.43,2.757])
  rail([19.353,6.126],[22.048,6.126])
  rail([22.048,6.126],[22.048,2.757])
  rail([22.048,2.757],[27.768,2.757])
  rail([27.768,2.757],[27.768,-.151])
  rail([-27.56,-14.45],[-27.56,-16.35])
  rail([-27.56,-16.35],[-24.668,-16.35])
  const deck=(x0:number,x1:number,d0:number,d1:number)=>{
    const u=(x0+x1)/2,l=(d0+d1)/2,w=x1-x0,h=d1-d0
    wall.box(u,(y-.38)/2,-l,w,y+.238,h,'#b6ac9e',0,2.96)
    stone.box(u,y-.062,-l,w+.017,.124,h+.023,'#bcb7ae',0,2.41)
    extras.box(u,y-.431,-d0+.018,w,.093,.063,'#706562')
    for(let i=0;i<Math.floor(w/.873);i++)extras.flat(x0+i*.873+.26,y+.002,-l,.009,h,'#837771')
  }
  deck(-10.33,27.839,-2.91,2.221)
  deck(19.5,22.11,-6.221,-2.91)
  deck(-27.66,-24.43,14.53,16.44)
  for(const stair of [frontStairs,sideStairs,leftSteps]){
    const {start,end,n,w}=stair,run=(end-start)/n
    const f='u' in stair?new Front([stair.u-w/2,-start],[stair.u+w/2,-start]):
      new Front([start,-stair.d-w/2],[start,-stair.d+w/2])
    for(let j=0;j<n;j++){
      const level=y*(j+1)/n,x=w/2,z=-(j+.5)*run
      f.box(wall,x,(level-.326)/2,z,w,level+.252,run+.002,'#aaa097',1.963)
      f.box(stone,x,level-.026,z+.013,w,.052,run+.027,'#c8c1b8',1.418)
      f.box(g,x,level-.065,z+run/2+.001,w,.038,.036,'#746861')
      for(let t=1;t<3;t++)f.box(extras,x,level+.003,z+run/2-.036*t,w,.005,.013,'#675e55')
      for(let t=.9;t<w;t+=1.143)f.box(extras,t,level-.042,z,.008,.091,run+.028,'#797470')
    }
    for(const sign of [-1,1]){
      if(stair===sideStairs&&sign<0)continue
      const u=w/2+sign*(w/2+.111),r=.115,l=end-start
      for(const edge of [-r,r]){
        const side=(a:number,b:number)=>f.at(u+edge,b,-a)
        for(let j=0;j<7;j++){
          const k=j*l/7,m=(j+1)*l/7
          const low=side(k,-.22),high=side(k,.927+y*j/7),far=side(m,.927+y*(j+1)/7),base=side(m,-.22)
          if(edge>0)wall.quad(low,base,far,high,'#d3c9c3',[j/3,0,(j+1)/3,1])
          else wall.quad(base,low,high,far,'#d3c9c3',[(j+1)/3,0,j/3,1])
        }
      }
      const v=(edge:number,a:number,h:number)=>f.at(u+edge,h,-a)
      g.quad(v(-r,0,-.19),v(r,0,-.19),v(r,0,.927),v(-r,0,.927),'#a19891')
      for(const offset of [-.063,0]){
        f.line(metal,[u,.952+offset,0],[u,y+.952+offset,-l],.026,offset?'#665e58':'#bcb8b4')
      }
      g.quad(v(-r,0,.927),v(r,0,.927),v(r,l,y+.927),v(-r,l,y+.927),'#b9afa7')
      if(stair===frontStairs){
        for(let j=0;j<5;j++){
          const p=f.at(u-sign*.349,y*(2*j+1)/n,-(2*j+.5)*run)
          cycad(extras,leaves,...p,.431,2467+j)
        }
      }
    }
  }
  for(const [i,[u,d]] of pots.entries())cycad(extras,leaves,u,y+.004,-d,i===2?1.154:.936,i+782)
  // Door mat with fine rubber ridges.
  extras.box(0,y+.012,-1.477,4.156,.022,1.327,'#723931')
  for(let i=0;i<33;i++)extras.box(0,y+.026,-.883-.0364*i,4.088,.006,.01,'#9d5847')
  const sign=new Front([-1,.98],[1,.98]).panel(details,1,y+.036,-2.445,1.68,.298,'欢 迎 光 临',{color:'#e9c487',emissive:.16})
  sign.rotation.x=-Math.PI/2
}
