import * as T from 'three'
import {TAU,sin,cos} from '../../math'
import {Geo,canvasMap} from '../core/mesh'
import type {Front} from '../core/front'

// A small exhibition of original geometric prints in the four passages.
// All 32 frames share one atlas and draw call.
const prints=[
  ['光栅','DIFFRACTION','#17344a','#7cddd7'],['干涉','INTERFERENCE','#e4b759','#373a41'],
  ['回波','ECHO','#bc563e','#ffdfa6'],['相位','PHASE','#d7e7da','#144b4e'],
  ['轨迹','TRAJECTORY','#213944','#f9ab76'],['折射','REFRACTION','#d47652','#f7e4c3'],
  ['叠加','SUPERPOSITION','#d8dacf','#153c5e'],['聚焦','FOCUS','#194943','#f5c26d']
]
function art(c:CanvasRenderingContext2D,i:number){
  const [title,en,bg,fg]=prints[i]
  c.fillStyle=bg;c.fillRect(0,0,512,512)
  c.fillStyle=c.strokeStyle=fg
  c.font='bold 15px Arial, sans-serif'
  c.fillText('BME   /   YUQUAN',38,46)
  c.fillText('0'+(i+1)+'   —   08',394,46)
  c.fillRect(38,64,436,1.5);c.fillRect(38,413,436,1.5)
  c.font='bold 39px "Microsoft YaHei",sans-serif';c.fillText(title,37,474)
  c.font='bold 23px Arial,sans-serif';c.textAlign='right';c.fillText(en,474,473)
  c.save();c.beginPath();c.rect(38,83,436,307);c.clip();c.translate(256,236)
  c.lineWidth=2.16
  for(let j=0;j<35;j++){
    const a=j/34-.5
    c.beginPath()
    for(let q=0;q<=185;q++){
      const t=q/185,v=t*TAU,x=t*486-243
      if(i===0)c.lineTo(322*a+37*sin(v+a*7),x)
      if(i===1)c.lineTo((31+j*4.1)*cos(v)+(j%2?61:-61),(31+j*4.1)*sin(v))
      if(i===2)c.lineTo(x,a*134+93*cos(.034*x+j*.153)*Math.exp(-.00012*x*x))
      if(i===3)c.lineTo(133*sin(v*3+a*.75),125*cos(v*2-a*.864))
      if(i===4)c.lineTo((152+96*a)*cos(v+a),115*sin(v*2+a*3))
      if(i===5)c.lineTo(x,a*163+.79*Math.abs(x)-(x<0?65:65+a*x*.84))
      if(i===6)c.lineTo(x,124*sin(v+a*6)*cos(v*1.53+a*.618))
      if(i===7)c.lineTo(x,a*(x+196)*(x-176)*.009-46*sin(v))
    }
    c.stroke()
  }
  c.restore()
}
export function opticsPrints(parent:T.Group){
  const g=new Geo()
  const map=canvasMap(2048,1024,c=>{
    for(let i=0;i<8;i++){
      c.save();c.translate(512*(i%4),512*(i>>2))
      art(c,i);c.restore()
    }
  })
  const layer=new T.Group()
  const mat=new T.MeshLambertMaterial({map,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.358})
  parent.add(layer)
  return {
    hang(f:Front,u:number,d:number,dir:number,i:number){
      const x=(i%4)/4,y=i<4?.5:0
      g.quad(f.at(u-dir*.738,1.067,d),f.at(u+dir*.738,1.067,d),f.at(u+dir*.738,2.773,d),f.at(u-dir*.738,2.773,d),
        '#ffffff',[x+.001,y+.001,x+.249,y+.499])
    },
    finish(){
      layer.add(g.mesh(mat,false,true))
    },
    update(x:number,z:number,night:number){
      layer.visible=(x+218)**2+(z+286)**2<87**2
      mat.emissiveIntensity=.296+night*.323
    }
  }
}
