import * as T from 'three'
import {Art,pi} from './art'
import type {Building} from './campus'
import {facade,roof,sand,slate,wood} from './facade'

const pine='#38735e',wine='#703328',grey='#d9d5ca'
const tilt=(angle:number)=>new T.Quaternion().setFromEuler(new T.Euler(0,0,angle))

// Projecting gable with two separate slopes. The narrow strip courses of
// the green house continue to the top of the triangular wall.
function gable(a:Art,x:number,y:number,z:number,w:number,d:number,rise:number,tone:string,metal=false){
  const runs=Math.ceil(rise/.184)
  for(let j=0;j<runs;j++){
    const height=rise/runs,u=w*(1-j/runs)
    a.box(x,y+(j+.5)*height,z,u,height+.012,d,tone)
    if(metal)a.box(x,y+j*height,z+d*.5,u,.038,.1,'#143f35')
  }
  const angle=Math.atan2(rise,w/2)
  for(const s of [-1,1]){
    const q=tilt(-s*angle),span=Math.hypot(w*.5,rise)+.78
    a.box(x+s*w/4,y+rise*.5+.1,z,span,.22,d+1.21,metal?'#485554':slate,undefined,q)
    a.box(x+s*w/4,y+rise*.5-.09,z+d*.5+.52,span,.17,.22,metal?pine:wine,undefined,q)
    if(metal)for(let j=0;j<25;j++)a.box(x+s*w/4,y+rise*.5+.217,z+d*(j/24-.5),
      span,.068,.067,'#8d918b',undefined,q)
  }
  a.box(x,y+rise+.24,z,.35,.18,d+1.25,metal?'#71817d':wood)
}

function greyVeranda(a:Art,b:Building,y:number){
  const {x,z,w,d}=b,front=z+d/2
  const f=facade(a,x,y,front,0),edge=facade(a,x,y,front+2.38,0)
  f.box(0,4.11,1.26,w*.7,.24,2.57,'#c5c2b9',a.stone)
  f.box(0,8.19,1.22,w*.72,.31,2.69,slate)
  for(const side of [-1,1]){
    for(const n of [2,6])f.box(side*n*w*.055,4.1,2.16,.78,8.21,.72,'#c2c1bd',a.stone)
    const u=side*w*.22
    gable(a,x+u,y+8.27,front-.75,5.32,6.86,1.78,'#aea89d')
    f.box(side*w*.35,4.1,.51,.117,8.18,.124,wine)
    for(const v of [0,4.1]){
      const r=w*.11-.385
      for(let i=0;i<20;i++){
        const t=(i+.5)/10-1,h=2.34+1.287*Math.sqrt(1-t*t)
        f.box(u+t*r,v+(h+4.11)/2,2.16,r*.1+.005,4.11-h,.67,'#c2c1bd',a.stone)
      }
      edge.arch(u,v+2.34,r,1.287,'#bab1a6',.144)
    }
  }
  for(const v of [0,4.1]){
    for(let j=-24;j<=24;j++){
      if(!v&&Math.abs(j)<7)continue
      f.box(j*.27,v+.604,2.35,.077,.924,.09,wine)
    }
    for(const height of [.182,.95,1.1])for(const s of [-1,1]){
      f.box(s*(v?3.35:4.24),v+height,2.35,v?6.756:4.75,.12,.129,wine)
    }
  }
}

export function cottage(a:Art,b:Building,y:number){
  const {x,z,w,d,name}=b
  const green=name==='绿房',pale=name==='白房',stone=name==='灰房'
  if(!green&&!pale&&!stone)return false
  const color=green?pine:pale?wine:'#57917c'
  const tint=stone?'#cfcec4':pale?'#d3cabc':'#bbb8a1'
  a.box(x,y-1.981,z,w+.14,4.08,d+.14,grey,a.stone)
  a.box(x,y+4.098,z,w,8.21,d,tint,stone?a.stone:a.greyBrick)
  const front=z+d/2
  for(let side=0;side<4;side++){
    const t=side*pi/2,span=side%2?d:w,depth=side%2?w:d
    const f=facade(a,x+Math.sin(t)*depth/2,y,z+Math.cos(t)*depth/2,t)
    f.box(0,.507,.071,span+.14,1.054,.192,'#c0b9a9',a.stone)
    f.box(0,1.089,.126,span+.16,.102,.217,sand)
    if(green){
      f.box(0,6.17,.023,span+.11,4.128,.107,'#1e463b')
      for(let j=0;j<23;j++)f.box(0,4.185+j*.178,.063,span+.153,.157,.136,j%3?'#386e5c':'#346553')
    }
    for(const s of [-1,1])f.box((span*.5-.281)*s,4.11,.169,.103,8.19,.126,green?pine:wine)
    const count=side%2?3:pale?7:5
    for(let j=0;j<count;j++){
      const u=span*(j-(count-1)*.5)/count
      for(const y of [2.5,6.237]){
        if(!side&&Math.abs(u)<1&&y<4)continue
        if(green&&side%2===0&&Math.abs(u)<1&&y>4)continue
        f.window(u,y,1.673,2.167,false,color)
        f.box(u,y-.409,.195,1.69,.064,.129,color)
        for(const s of [-1,1])f.box(u+s*.416,y,.21,.043,2.1,.094,color)
      }
    }
  }
  const f=facade(a,x,y,front,0)
  f.box(0,1.83,.143,2.82,3.694,.306,color)
  for(const s of [-1,1]){
    f.box(.697*s,2.36,.316,1.156,1.789,.086,'#36535b',a.lit)
    f.box(s*.692,2.73,.387,1.23,.076,.073,color)
    f.box(s*.691,1.01,.331,1.002,.688,.084,green?'#244638':wood)
    f.box(s*.135,1.255,.427,.079,.447,.159,'#bc9048')
  }
  if(stone){
    roof(a,b,y+8.24,3.48,'#695242')
    greyVeranda(a,b,y)
  }else{
    if(green){
      gable(a,x,y+8.2,z,w,d,4.17,'#3b6b55',true)
      f.box(0,10.013,.112,2.22,.96,.156,'#234837')
      for(let i=-1;i<=1;i++)f.box(i*.671,10.013,.227,.536,.711,.123,'#243131')
      f.box(-6.112,6.63,-.14,1.452,13.31,1.074,tint,a.greyBrick)
      f.box(-6.112,13.2,-.14,1.747,.204,1.379,'#695948')
    }else{
      // The white house has two roof planes and gable ends.
      const half=d/2+.68,rise=3.7
      for(const s of [-1,1]){
        const q=new T.Quaternion().setFromEuler(new T.Euler(s*Math.atan2(rise,half),0,0))
        a.box(x,y+8.24+rise/2,z+s*half/2,w+1.331,.263,Math.hypot(half,rise)+.14,'#544039',undefined,q)
        a.box(x,y+8.01,z+s*half,w+1.375,.221,.234,wine)
      }
      for(let j=0;j<24;j++){
        const depth=d*(1-j/24)
        a.box(x,y+8.21+(j+.5)*rise/24,z,w,rise/24+.004,depth,tint,a.greyBrick)
      }
      a.box(x,y+11.926,z,w+1.52,.257,.332,wood)
    }
    const bay=green?1.69:2.26
    for(const s of [-1,1]){
      const u=s*bay
      a.part('post',x+u,y+1.916,front+1.94,.346,3.871,.346,color)
      for(const v of [.417,3.642,3.811])a.part('post',x+u,y+v,front+1.94,.56,.136,.56,color)
      if(pale)for(const sign of [-1,1])a.part('orb',x+u+.192*sign,y+3.717,front+2.134,.194,.192,.128,sand)
    }
    gable(a,x,y+3.91,front+.896,bay*2+.95,3.22,1.125,color)
  }
  a.label(x,y+3.523,front+.453,1.67,.484,name,0,true)
  return true
}
