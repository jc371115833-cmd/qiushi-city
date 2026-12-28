import * as T from 'three'
import {PI,TAU,cos,sin,rng,eachEdge,type Point} from '../../math'
import {pools,longPool,deckY,waterY,blockEdge,ladderPositions,poolApron,poolLights,
  poolFence,hedgeRuns,poolGates,stands,type Basin} from '../../world/sports/swimming'
import {Geo,Batch,UP,canvasMap,tileTexture,flatMat,type P3} from '../core/mesh'
import {Front} from '../core/front'
import type {Surfaces} from '../core/surfaces'
import {poolRoof} from './poolRoof'

const inox='#e1e3de',blue='#235592',plaster='#e8dac3'
function tileDeck(b:Batch){
  const tile=tileTexture(canvasMap(512,512,c=>{
    const r=rng(2308)
    c.fillStyle='#99938c';c.fillRect(0,0,512,512)
    for(let i=0;i<16;i++)for(let j=0;j<16;j++){
      const a=222+Math.round(r()*19)
      c.fillStyle=`rgb(${a+8},${a},${a-16})`;c.fillRect(i*32+1.2,j*32+1.2,30.8,30.8)
      c.fillStyle='#ffffff5c';c.fillRect(i*32+1.3,j*32+1.3,30,1.3)
      for(let k=0;k<12;k++){
        c.fillStyle=r()>.5?'#83797628':'#fff4dd56'
        c.fillRect(i*32+r()*30+1.5,j*32+r()*30+1.5,1.72,1.17)
      }
    }
  }),8)
  const g=b.get(flatMat({map:tile}))
  const contour=(path:Point[])=>path.map(([x,z])=>new T.Vector2(x,-z))
  const outline=contour(poolApron),cuts=pools.map(p=>contour(p.outline))
  const faces=T.ShapeUtils.triangulateShape(outline,cuts)
  for(const {x,y} of [outline,...cuts].flat()){
    const q=longPool.toLocal(x,-y)
    g.vert([x,deckY,-y],UP,'#fff5e8',q.u/2.65,-q.d/2.65)
  }
  for(const tri of faces)g.idx.push(...tri)
  eachEdge(poolApron,(a,c)=>g.wall(a,c,.044,.083,.166,plaster,2.65),true)
  return g
}
function ropes(b:Batch){
  // The grooves and alternating floats repeat along the cord's length.
  // A pair of triangles per side replaces hundreds of separate cylinders.
  return b.get(flatMat({map:tileTexture(canvasMap(64,512,c=>{
    const colors=['#c43831','#f9f4e8','#2559ae','#f9f4e8','#f6c841','#f9f4e8','#285fba','#f9f4e8']
    for(let i=0;i<8;i++){
      c.fillStyle=colors[i];c.fillRect(0,i*64,64,64)
      for(let j=0;j<6;j++){
        const v=i*64+j*64/6
        c.fillStyle='#000b208c';c.fillRect(0,v,64,1.94)
        c.fillStyle='#ffffff74';c.fillRect(0,v+2.15,64,1.45)
      }
    }
  }),8)}))
}
function ladder(m:Geo,f:Front,p:Basin,u:number,s:number){
  const v=p.half*s
  for(const offset of [-.282,.282]){
    const local=(d:number,h:number):P3=>f.at(u+offset,h,v+d*s)
    let a=local(.49,deckY)
    m.pole(a[0],deckY,a[2],.094,.076,.041,inox)
    const join=(d:number,h:number)=>{
      const b=local(d,h)
      m.rod(a,b,.026,.026,inox,8,false);a=b
    }
    join(.49,.596)
    for(let i=1;i<=12;i++){
      const t=i*PI/12
      join(.088+.402*cos(t),.596+.362*sin(t))
    }
    join(-.24,.371);join(-.219,waterY-.027)
  }
  for(const h of [.224,.456])f.line(m,[u-.287,h,v-.244*s],[u+.287,h,v-.244*s],.031,inox)
}

function startRow(f:Front,g:Geo,m:Geo,tile:Geo,b:Batch){
  const n=longPool.lanes,u=blockEdge
  const numbers=b.get(flatMat({map:canvasMap(768,96,c=>{
    c.fillStyle=blue;c.fillRect(0,0,768,96)
    c.font='bold 73px Arial';c.fillStyle='white';c.textAlign='center'
    for(let i=0;i<n;i++)c.fillText(String(i+1),96*i+48,74)
  })}))
  f.box(tile,u+.21,.247,0,.941,.192,20.33,'#faebd8',2.68)
  for(let i=0;i<n;i++){
    const v=longPool.lane(i)
    f.box(m,u,.552,v,.278,.426,.174,'#bdc4c6')
    f.box(m,u,.36,v,.367,.051,.289,inox)
    f.box(g,u-.031,.774,v,.709,.073,.629,'#efece0')
    f.box(g,u-.032,.817,v,.677,.016,.602,'#a2adb0')
    const x=u-.141
    numbers.quad(f.at(x,.437,v-.11),f.at(x,.437,v+.11),f.at(x,.661,v+.11),f.at(x,.661,v-.11),
      '#f7f8f8',[i/n+.002,.001,(i+1)/n-.002,.999])
    for(const d of [-.181,.181]){
      f.line(m,[u-.382,.752,v+d],[u-.415,.58,v+d],.021,inox)
      f.line(m,[u-.415,.58,v+d],[u-.366,.535,v+d],.022,inox)
    }
    f.line(m,[u-.366,.535,v-.199],[u-.366,.535,v+.199],.023,inox)
  }
}
function lifeguardChair(g:Geo,m:Geo,x:number,z:number){
  const f=new Front([x,z],[x+1,z+.018])
  for(const s of [-1,1]){
    const u=s*.291
    for(const d of [-1,1])f.line(m,[s*.386,deckY,d*.394],[u,1.646,d*.284],.03,inox)
    f.line(m,[u,1.548,.262],[u,2.346,.287],.03,inox)
    f.line(m,[u,1.641,-.241],[u,1.967,-.176],.025,inox)
    f.line(m,[u,1.967,-.176],[u,1.979,.287],.025,inox)
  }
  for(let i=0;i<5;i++)f.box(m,0,.347+i*.291,-.375+i*.019,.687,.043,.128,'#c7cac5')
  f.box(g,0,1.605,0,.674,.113,.614,'#e7e6dc')
  f.box(g,0,1.715,0,.581,.132,.519,'#b43125')
  f.box(g,0,2.131,.259,.609,.334,.065,'#b43125')
  for(let i=0;i<16;i++){
    const ring=(j:number):P3=>[.103*cos(j*TAU/16),2.127+.103*sin(j*TAU/16),.219]
    f.line(g,ring(i),ring(i+1),.023,i%4?'#fffcf1':'#f29646',5)
  }
}
function rails(root:T.Group,b:Batch,s:Surfaces){
  const g=b.get(s.plain),m=b.get(s.metal),light=b.get(s.windowLight),leaves=b.get(s.bushes)
  for(const {x,z,h,side} of poolLights){
    const f=new Front([x,z],[x-side,z-side*.018])
    m.pole(x,.091,z,.096,.071,h,inox,8)
    m.pole(x,.101,z,.144,.137,.361,'#9da2a0')
    for(const y of h>7?[h,h-2.337]:[h]){
      f.box(m,0,y-.366,0,1.343,.076,.093,'#a2afad')
      for(const u of [-.371,.371]){
        f.box(m,u,y,0,.534,.677,.256,'#4b5151')
        f.face(light,u,y,.147,.413,.493,'#e9f4ee')
      }
    }
    f.box(g,0,1.825,0,.189,1.117,.189,blue)
  }
  for(const p of stands)lifeguardChair(g,m,p.x,p.z)
  const signs=['浅水区','请勿奔跑','请勿跳水','泳道入口','注意安全']
  const fence=new Front(poolApron[0],poolApron[1])
  for(const [i,x] of [196.18,211.67,227.39,242.732,263.71].entries()){
    const u=x-poolApron[0][0]
    fence.panel(root,u,1.441,.086,1.137,.631,signs[i],{width:256,bg:blue,border:'#edf6fb',color:'white'})
    fence.box(g,u,1.442,.04,1.152,.658,.045,blue)
  }
  for(const [a,z] of hedgeRuns){
    const p:Point=[a,poolFence(a)+.224],q:Point=[z,poolFence(z)+.224]
    g.wall(p,q,.521,.209,.232,'#a19480')
    leaves.wall(p,q,.442,.453,.456,'#588041',1.22)
    for(let i=a+.18;i<z-.19;i+=.53)
      leaves.ellipsoid(i,.593,poolFence(i)+.225,.322,.123+.04*sin(i),.231,'#658445',5,3)
  }
  for(const [i,[left,right]] of poolGates.entries()){
    const gate=new Front([right,poolFence(right)],[left,poolFence(left)])
    for(const u of [0,gate.len])gate.box(m,u,1.348,0,.126,2.681,.15,inox)
    gate.box(g,gate.len/2,2.609,0,gate.len+.304,.574,.208,blue)
    const back=new Front(gate.end,gate.start)
    back.panel(root,gate.len/2,2.604,.12,gate.len+.246,.553,i?'出口  ·  七舍':'七舍方向   ↑   出口',
      {width:544,bg:blue,border:'#e6eefa',color:'#f6f5ee'})
    gate.panel(root,gate.len/2,2.604,.12,gate.len+.246,.553,i?'泳 道 入 口':'玉 泉 游 泳 池',
      {width:544,bg:blue,border:'#e6eefa',color:'#f6f5ee'})
  }
}
export function outdoorPools(root:T.Group,b:Batch,s:Surfaces,water:Geo){
  const g=b.get(s.plain),m=b.get(s.metal),tile=tileDeck(b),floats=ropes(b)
  poolRoof(b,g,m)
  rails(root,b,s)
  for(const p of pools){
    const f=new Front(p.a,p.b)
    water.floor(p.outline,waterY,'#70bdd5')
    for(const v of [-p.half,p.half]){
      const sign=Math.sign(v)
      f.box(tile,p.length/2,waterY,v+sign*.116,p.length,.117,.267,'#fcf5ed',2.67)
      f.box(g,p.length/2,deckY+.003,v+sign*1.227,p.length+.261,.016,.208,'#4b4943')
      for(const width of [-.109,.109])
        f.box(m,p.length/2,deckY+.016,v+sign*1.227+width,p.length+.298,.019,.022,inox)
      for(const u of ladderPositions(p))ladder(m,f,p,u,sign)
    }
    for(const u of [0,p.length])f.box(tile,u,waterY,0,.187,.136,p.half*2,plaster,2.651)
    for(let i=1;i<p.lanes;i++){
      const v=p.lane(i)-p.half/p.lanes
      floats.rod(f.at(.037,waterY+.008,v),f.at(p.length-.037,waterY+.008,v),.055,.055,'#ffffff',9,false,1.371)
    }
    if(p===longPool)startRow(f,g,m,tile,b)
  }
}
