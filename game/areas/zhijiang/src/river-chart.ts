import {drawingContext} from '../../../platform/drawing'
import {along,crossing,piers,shipping,spanLength} from './river-route'
import {basin,berth,buoy,gauge,trialRoute,slip,wharves,type Voyage,type VoyageLog} from './voyage'
import type {Point} from './campus'

const ink='#153d40',paper='#ffeed1',gold='#ffcf66',water='#1c6366',vermilion='#9f362d'
const north=basin.top-9,left=basin.left-5,extent=410,height=250
export function spanOptions(surveyed:number[]){
  return '<option value="0">自动选孔</option>'+Array.from({length:crossing.spans},(_,i)=>
    '<option value="'+(i+1)+'">第 '+String(i+1).padStart(2,'0')+' 孔'+(surveyed.includes(i+1)?' · 已巡':'')+'</option>').join('')
}

export function chart(c:CanvasRenderingContext2D,width:number,v?:Voyage,log?:VoyageLog,target=0){
  const scale=width/extent
  c.save()
  c.scale(scale,scale)
  c.beginPath();c.rect(0,0,extent,height);c.clip()
  c.translate(-left,-north)
  const fill=(color:string)=>c.fillStyle=color
  const line=(color:string,w:number,path:Point[])=>{
    c.strokeStyle=color;c.lineWidth=w;c.lineJoin='round';c.beginPath()
    for(const p of path)c.lineTo(p.x,p.z)
    c.stroke()
  }
  function disc(p:Point,r:number,color:string){
    fill(color);c.beginPath();c.arc(p.x,p.z,r,0,2*Math.PI);c.fill()
  }
  fill(v?ink:'#39785d');c.fillRect(left,north,extent,height)
  fill(v?water:'#b0ddd0')
  c.fillRect(left,basin.top,extent,basin.bottom-basin.top)
  for(let i=0;i<=8;i++){
    line('#ffffff26',.68,[{x:125+i*50,z:north},{x:125+i*50,z:north+height}])
    line('#ffffff26',.68,[{x:left,z:north+25*i},{x:left+extent,z:north+25*i}])
  }
  c.setLineDash([7,4])
  for(const z of shipping)line(v?'#ffecd239':'#366f6c61',1.2,[{x:left,z},{x:left+extent,z}])
  c.setLineDash([])
  if(!v){
    c.strokeStyle='#3e88883d';c.lineWidth=.87
    for(let i=0;i<41;i++){
      const x=left+11+(79*i)%376,z=basin.top+9+(i*37)%214
      c.beginPath();c.moveTo(x,z)
      for(let j=0;j<3;j++)c.quadraticCurveTo(x+3+6*j,z+2.5,x+6+6*j,z)
      c.stroke()
    }
  }
  const bridge=[crossing.north,crossing.south]
  line(ink,11,bridge);line('#d5bf90',6,bridge)
  for(const p of piers)disc(p,v?5:3.7,ink)
  fill('#a2663d')
  for(const p of wharves)c.fillRect(p.x-p.w/2,p.z-p.d/2,p.w,p.d)
  if(!v&&!log){
    c.setLineDash([4,3])
    line(vermilion,2.2,trialRoute(target))
    c.setLineDash([])
  }
  if(v||log){
    const path=(v?.track??log!.track).map(([x,z])=>({x,z}))
    if(v)path.push(v)
    line(v?ink:paper,v?7:4,path)
    line(v?gold:vermilion,v?3.7:2.25,path)
  }
  if(v){
    if(v.stage===1&&v.targetSpan){
      const p=along((v.targetSpan-.5)*spanLength)
      disc(p,8,vermilion);disc(p,4,paper)
    }
    for(const f of v.traffic){
      fill('#d47d52');c.fillRect(f.x-13,f.z-4,26,8)
    }
    disc(buoy,4.2,'#ffba8b')
    if(!v.complete){
      c.setLineDash([8,6]);line('#fffacfbd',2.7,[v,v.goal]);c.setLineDash([])
      disc(v.goal,12,gold);disc(v.goal,6,ink)
    }
    c.translate(v.x,v.z);c.rotate(v.yaw)
    c.beginPath();c.moveTo(0,-16);c.lineTo(12,13);c.lineTo(0,8);c.lineTo(-12,13);c.closePath()
    c.strokeStyle=ink;c.lineWidth=5;c.stroke();fill('#fff6de');c.fill()
  }else{
    for(const [name,p] of [['北埠',slip],['水尺',gauge],['南埠',berth]] as const){
      disc(p,4.6,vermilion);disc(p,2.1,paper)
      fill(ink);c.textAlign='left';c.font='bold 10px sans-serif';c.fillText(name,p.x+11,p.z+3)
    }
    c.fillStyle=ink;c.textAlign='left';c.font='bold 13px serif';c.fillText('钱 塘 江',left+32,342)
    c.font='9px sans-serif';c.fillText('Q I A N T A N G',left+32,358)
    c.save();c.translate(265,423);c.rotate(-.752)
    c.font='bold 10px serif';c.fillText('钱塘江大桥',0,0);c.restore()
    if(target){
      const p=along((target-.5)*spanLength)
      disc(p,10,paper);disc(p,8.6,vermilion)
      c.fillStyle=paper;c.font='bold 9px sans-serif';c.textAlign='center';c.fillText(String(target),p.x,p.z+3)
    }
    c.translate(left+extent-28,north+46)
    disc({x:0,z:0},15,ink)
    c.rotate(.665);c.fillStyle=paper
    c.beginPath();c.moveTo(0,-11);c.lineTo(7,8);c.lineTo(0,4);c.lineTo(-7,8);c.closePath();c.fill()
  }
  c.restore()
}

// The elevation and the live atlas count from the same (north) end.
function spanStrip(c:CanvasRenderingContext2D,surveyed:number[],active:number){
  c.save();c.translate(56,970)
  const width=1328/crossing.spans
  c.textAlign='center';c.lineWidth=3;c.font='bold 25px sans-serif'
  for(let i=0;i<crossing.spans;i++){
    const x=i*width,done=surveyed.includes(i+1)
    c.strokeStyle=c.fillStyle=done?vermilion:ink
    c.strokeRect(x,0,width,23)
    c.beginPath();c.moveTo(x,23)
    for(let j=1;j<=4;j++)c.lineTo(x+j*width/4,j%2?0:23)
    c.stroke()
    c.fillRect(x-4,24,8,42);c.fillRect(x-8,65,16,5)
    if(i===crossing.spans-1){c.fillRect(x+width-4,24,8,42);c.fillRect(x+width-8,65,16,5)}
    if(done||active===i+1){
      c.fillStyle=active===i+1?gold:vermilion
      c.beginPath();c.roundRect(x+13,32,width-26,39,6);c.fill()
      c.fillStyle=active===i+1?ink:paper
    }
    c.fillText(String(i+1).padStart(2,'0'),x+width/2,61)
  }
  c.restore()
}
export function voyageCard(log?:VoyageLog,surveyed:number[]=log?[log.span]:[],target=0){
  const c=drawingContext(1440,1200)
  c.fillStyle=paper;c.fillRect(0,0,1440,1200)
  c.strokeStyle=ink;c.lineWidth=3;c.strokeRect(21,21,1398,1158)
  c.fillStyle=ink;c.font='bold 56px KaiTi, serif';c.fillText('钱 塘 巡 桥',56,94)
  c.font='23px sans-serif';c.fillText('之江校区    /    月轮桥廊 · 模型艇航迹',506,89)
  c.fillStyle=vermilion;c.textAlign='right';c.font='bold 26px sans-serif'
  c.fillText(log?'第 '+log.span+' 孔　/　已靠泊':(target?'第 '+target+' 孔　/　':'')+'试航示意图',1380,89)
  c.save();c.translate(56,128);chart(c,1328,undefined,log,target);c.restore()
  spanStrip(c,surveyed,log?.span??target)
  c.strokeStyle='#8c7655';c.lineWidth=1;c.beginPath();c.moveTo(56,1070);c.lineTo(1384,1070);c.stroke()
  c.fillStyle=ink;c.textAlign='left';c.font='bold 31px sans-serif'
  c.fillText(log?log.metres+' 米   ·   '+log.seconds.toFixed(1)+' 秒   ·   已巡 '+surveyed.length+' 孔':'北岸抄表　→　穿过桥孔　→　南岸靠泊',57,1133)
  c.textAlign='right';c.font='23px sans-serif'
  c.fillText('求是之城    /    游戏水域 · 非实测航图',1380,1131)
  return c.canvas
}
