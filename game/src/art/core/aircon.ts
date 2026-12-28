import {canvasMap,flatMat,type Geo} from './mesh'
import {TAU,cos,sin} from '../../math'
import type {Front} from './front'

// A single brushed panel for the whole campus. The round guard used to
// be dozens of rods and bars on each unit, even high above a player.
export function coolingPanels(){
  return flatMat({map:canvasMap(384,256,c=>{
    const disk=(x:number,y:number,r:number,col:string)=>{
      c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()
    }
    const paint=c.createLinearGradient(0,0,16,256)
    paint.addColorStop(0,'#fffef8');paint.addColorStop(.21,'#e9e5dc');paint.addColorStop(.93,'#d4d1c6')
    paint.addColorStop(1,'#9a9b90')
    c.fillStyle=paint;c.fillRect(0,0,384,256)
    c.fillStyle='#999a95';c.fillRect(280,3,3,247)
    c.fillStyle='#fffef6';c.fillRect(283,4,2,245)
    c.fillStyle='#376584';c.fillRect(299,62,65,22)
    c.fillStyle='#d0e0e4';c.fillRect(304,69,33,3);c.fillRect(304,76,46,2)
    for(let i=0;i<7;i++){
      c.fillStyle='#beb8ac';c.fillRect(302,178+i*7,58,2)
      c.fillStyle='#eae7df';c.fillRect(302,180+i*7,58,2)
    }
    for(const x of [13,266,370])for(const y of [14,239]){
      disk(x,y,4,'#b2ac9e');disk(x,y-.6,2.6,'#706f69')
    }
    c.translate(140,128)
    disk(0,0,115,'#faf8f1');disk(0,-1,111,'#89908f');disk(0,1,108,'#485358')
    disk(0,0,104,'#182a32')
    for(let i=0;i<4;i++){
      c.fillStyle='#46585f';c.beginPath();c.moveTo(-9,3)
      c.bezierCurveTo(12,-93,67,-102,77,-46)
      c.quadraticCurveTo(70,1,8,12);c.fill()
      c.rotate(TAU/4)
    }
    c.lineWidth=2;c.strokeStyle='#a7afa9'
    for(let i=0;i<20;i++){
      c.beginPath();c.moveTo(0,0);c.lineTo(107*cos(i*TAU/20),107*sin(i*TAU/20));c.stroke()
    }
    for(let i=29;i<=106;i+=7){
      c.beginPath();c.arc(0,0,i,0,TAU);c.stroke()
    }
    disk(0,0,26,'#abb3ae');disk(-1,-1,22,'#dadad1');disk(-1,1,17,'#c3c7bf')
  })})
}

export function aircon(f:Front,k:{finish:Geo,units:Geo},u:number,y:number,d:number,r=1){
  const p=(x:number,t:number,z:number)=>f.at(u+x*r,y+t*r,d+z*r)
  const x=.4515,h=.313,z=.1985,g=k.finish
  const points=[[-x,z],[x,z],[x,-z],[-x,-z]]
  const a=points.map(([dx,dz])=>p(dx,-h,dz)),b=points.map(([dx,dz])=>p(dx,h,dz))
  const paint='#dbd9ce'
  k.units.quad(a[0],a[1],b[1],b[0],'#ffffff')
  for(let i=1;i<=3;i++){
    const j=(i+1)%4
    g.quad(a[i],a[j],b[j],b[i],paint)
  }
  g.quad(b[0],b[1],b[2],b[3],paint)
  g.quad(a[3],a[2],a[1],a[0],'#b6b5ad')
  for(const sign of [-1,1]){
    const left=sign*.31-.021,right=left+.042,metal='#757876'
    g.quad(p(left,-.387,.214),p(right,-.387,.214),p(right,-.31,.214),p(left,-.31,.214),metal)
    g.quad(p(left,-.387,-.259),p(right,-.387,-.259),p(right,-.387,.214),p(left,-.387,.214),metal)
    for(const edge of [right,left]){
      const l=edge===left?-.259:.214,v=edge===left?.214:-.259
      g.quad(p(edge,-.387,l),p(edge,-.387,v),p(edge,-.31,v),p(edge,-.31,l),metal)
    }
  }
}
