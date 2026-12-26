import * as T from 'three'
import {Geo,Batch,type P3,canvasMap,flatMat,textPlate} from './mesh'
import type {Surfaces} from './surfaces'
import {FENCES} from '../places'
import {PI,TAU,sin,cos,abs} from '../math'

function athleticsPrinting(root:T.Group){
  // Draw the two finish-line stencils on a single alpha-tested surface.
  const map=canvasMap(384,1664,c=>{
    c.translate(185,1664)
    for(let i=0;i<8;i++){
      c.save();c.translate(0,-104-i*208);c.rotate(PI/2)
      c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff3db'
      c.font='bold 165px Arial';c.fillText(String(i+1),0,-55,152)
      c.lineWidth=4;c.strokeStyle='#fff3de'
      c.beginPath();c.moveTo(-14,76);c.lineTo(0,57);c.lineTo(14,76);c.stroke()
      c.restore()
    }
  })
  const mat=new T.MeshLambertMaterial({map,alphaTest:.29})
  for(const side of [-1,1]){
    const m=new T.Mesh(new T.PlaneGeometry(2.41,10.48).rotateX(-PI/2),mat)
    m.position.set(194+side*41.69,.089,-178.6+side*40.84)
    m.rotation.y=side>0?PI:0
    m.receiveShadow=true;root.add(m)
  }
}
export function trackDetails(root:T.Group,s:Surfaces){
  const b=new Batch(),concrete=b.get(s.masonry),g=b.get(s.plain),m=b.get(s.metal)
  const roof='#e7e8e1',frame='#e1e1d9',wire='#566a58'
  // The stadium is open across the through road between its two bleacher banks.
  for(const side of [0,1]){
    const z0=side?-235.2:-252.89
    for(let i=0;i<9;i++){
      const z=z0+i*.746,y=3.23-i*.338
      concrete.box(193,y*.5,z,41.8,y,.773,'#ced0ca',0,2.8)
      g.box(193,y-.034,z+.34,41.86,.086,.076,'#e5e4d9')
      for(let j=0;j<5;j++){
        const x=176.36+j*8.3
        g.box(x,y+.08,z-.04,6.84,.156,.407,side?'#abbebc':'#aab7b7')
        if(side&&!(i%3))for(let k=0;k<14;k++){
          const sx=x-3.2+k*.49
          g.box(sx,y+.181,z-.03,.454,.058,.39,i<5?'#2e6580':'#e3e6dd')
        }
        g.box(x+3.66,y-.098,z+.51,.68,.14,.4,'#cdcdc6')
      }
    }
    for(const x of [172.3,213.65]){
      m.rod([x,4.07,z0],[x,1.35,z0+6.31],.042,.042,frame)
      for(let j=0;j<5;j++)m.pole(x,3.12-j*.68,z0+j*1.51,.036,.036,.95,frame,6)
    }
  }
  concrete.box(193,1.54,-253.21,42,3.1,.36,'#d7d6d2',0,3)
  // Painted steel column trusses with a slight outward rake over the front rows.
  for(let i=0;i<7;i++){
    const x=172.36+i*6.87
    for(const z of [-252.7,-235.68]){
      m.pole(x,.1,z,.156,.127,z<-246?7.33:7.93,frame)
      m.pole(x,.01,z,.21,.197,.72,'#848e89',10)
    }
    for(const [z,v] of [[-252.7,-246],[-235.68,-231.1],[-235.68,-241.5],[-252.7,-253.8]]){
      m.rod([x,5.92,z],[x,7.39+(v+253)*.04,v],.088,.067,frame)
    }
    m.rod([x,6.91,-254],[x,7.94,-227],.065,.071,frame)
    m.rod([x,7.85,-254],[x,8.92,-227],.081,.071,frame)
    for(let j=0;j<18;j++){
      const z=-254+j*1.5,y=6.91+.058*j
      m.rod([x,y+(j%2)*.96,z],[x,y+.058+(1-j%2)*.96,z+1.5],.034,.034,frame,5,false)
    }
  }
  for(let j=0;j<22;j++){
    const v=-253.77+j*1.242,y=8.04+.05*j
    g.box(193,y,v,43.31,.136,1.28,roof)
    m.box(193,y-.138,v+.42,43.23,.15,.092,frame)
  }
  for(const x of [171.4,214.69])m.rod([x,8.076,-254.4],[x,9.12,-226.91],.112,.112,'#b5b5a9')
  for(const z of [-247,-237])for(let i=0;i<14;i++)m.pole(173.22+i*3.04,z<-240?7.74:8.08,z,.13,.26,.15,frame)
  m.box(193,8.97,-226.91,43.43,.53,.16,'#d8d7c9')
  m.box(193,8.71,-226.84,43.43,.054,.17,'#626c6a')
  const plate=textPlate('浙 江 大 学 田 径 场',12.5,.783,{bg:'#224a6a',color:'#fbf4dc',width:960})
  plate.position.set(193,8.711,-226.71);root.add(plate)
  // Fences are in short runs, with accessible gaps at the four corners.
  const grid=canvasMap(128,128,c=>{
    c.beginPath()
    for(let i=-128;i<=256;i+=24){
      c.moveTo(i,0);c.lineTo(i+128,128)
      c.moveTo(i,0);c.lineTo(i-128,128)
    }
    c.lineWidth=2.15;c.strokeStyle='#fffffa';c.stroke()
  })
  grid.wrapS=grid.wrapT=T.RepeatWrapping
  const fence=b.get(flatMat({map:grid,alphaTest:.25,side:T.DoubleSide}))
  const fencePanel=(x:number,z:number,x1:number,z1:number,h:number)=>{
    m.pole(x,.06,z,.061,.055,h,'#476858',7)
    m.rod([x,h,z],[x1,h,z1],.04,.04,wire,5)
    m.rod([x,.26,z],[x1,.26,z1],.042,.042,wire,5)
    fence.quad([x,.28,z],[x1,.28,z1],[x1,h,z1],[x,h,z],wire,[0,0,4,h])
  }
  for(const fence of FENCES)fencePanel(...fence)
  for(const s of [-1,1]){
    for(let j=0;j<8;j++){
      const z=-178.6+s*(36.28+1.31*j)
      for(let k=0;k<3;k++)g.flat(153.31+23*k+s*3,.081,z,.07,.4,'#f3f2e9')
      g.flat(153+4.63*j,.082,z,.118,1.24,'#dfdbda')
    }
    for(const x of [162,225]){
      for(let j=0;j<5;j++)g.flat(x+j*.171,.082,-178.6+s*34.8,.071,.31,'#e8d7ce',.38)
    }
  }
  b.split(root,112)
  athleticsPrinting(root)
}
