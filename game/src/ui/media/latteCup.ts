import {cos,rng,sin,TAU} from '../../math'
import {type Drop,type LatteArt,designs} from '../../activities/dining/latte'
import {roasts} from '../../activities/delivery/errands'
import {download} from '../ui'

type Ctx=CanvasRenderingContext2D
export const size=960,center=size/2,radius=372
const ink='#512714'
function disk(c:Ctx,x:number,y:number,r:number,fill:string|CanvasGradient){
  c.fillStyle=fill;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()
}
function shade(c:Ctx,r:number,colors:[number,string][]){
  const g=c.createRadialGradient(0,0,0,0,0,r)
  for(const [t,color] of colors)g.addColorStop(t,color)
  disk(c,0,0,r,g)
}
function bean(c:Ctx,x:number,y:number,a:number){
  c.save();c.translate(x,y);c.rotate(a)
  const g=c.createLinearGradient(-26,-7,17,9)
  g.addColorStop(0,'#371606');g.addColorStop(.347,'#79462a');g.addColorStop(1,'#321206')
  c.fillStyle=g;c.shadowColor='#1d0b06a8';c.shadowOffsetY=4;c.shadowBlur=7
  c.beginPath();c.ellipse(0,0,22,32,.17,0,TAU);c.fill()
  c.shadowColor='transparent'
  c.strokeStyle='#27110d';c.lineWidth=3;c.beginPath();c.moveTo(3,-30)
  c.bezierCurveTo(-12,-6,15,3,-4,29);c.stroke()
  c.restore()
}

// Bake the countertop, porcelain and crema once. A stroke only redraws
// the paths on the cached image, even on a small rotated touchscreen.
export function coffeeBase(roast:number){
  const sheet=document.createElement('canvas')
  sheet.width=sheet.height=size
  const c=sheet.getContext('2d')!,r=rng(22615)
  const board=c.createLinearGradient(0,0,size,size)
  board.addColorStop(0,'#c99361');board.addColorStop(1,'#905737')
  c.fillStyle=board;c.fillRect(0,0,size,size)
  for(let i=0;i<1221;i++){
    const y=r()*1140-70
    c.strokeStyle=i%2?'#55261622':'#ffe7c31c';c.lineWidth=1+r()*3.1
    c.beginPath();c.moveTo(0,y);c.bezierCurveTo(273,y+9*r(),719,y-70*r(),size,y-58);c.stroke()
  }
  c.translate(center,center)
  c.shadowColor='#321404a6';c.shadowBlur=41;c.shadowOffsetY=21
  disk(c,0,0,449,'#cac1ae')
  c.shadowColor='transparent'
  shade(c,449,[[0,'#a19982'],[.85,'#b4a590'],[.97,'#efeadb'],[.99,'#fff9e7'],[1,'#d4cdbb']])
  c.save();c.rotate(.641);c.shadowColor='#29100393';c.shadowBlur=24;c.shadowOffsetY=9
  c.strokeStyle='#e9e4d9';c.lineWidth=44;c.beginPath();c.ellipse(438,0,73,104,-.14,0,TAU);c.stroke()
  c.shadowColor='transparent';c.strokeStyle='#fff9ef';c.lineWidth=13;c.stroke();c.restore()
  c.shadowColor='#361500ad';c.shadowBlur=21;c.shadowOffsetX=6;c.shadowOffsetY=12
  disk(c,0,0,407,'#c5bca8')
  c.shadowColor='transparent'
  shade(c,407,[[0,'#fff9ef'],[.9,'#bcb6a5'],[.943,'#ece5d4'],[.976,'#fffdf4'],[1,'#ebe3cf']])
  c.save();c.beginPath();c.arc(0,0,radius,0,TAU);c.clip()
  shade(c,radius,[[0,['#78351b','#a95728','#723921'][roast]],[.7,'#96451b'],[.909,'#ac6027'],[.984,'#e3994c'],[1,'#83421d']])
  // Broken, gently elliptical streams of dark coffee through the foam.
  for(let j=0;j<322;j++){
    const a=TAU*r(),t=radius*(.47+.55*Math.sqrt(r()))
    c.strokeStyle=j%4?'#ffdf9a19':'#541d091d';c.lineWidth=.7+4*r()
    c.beginPath();c.ellipse(0,0,t,t*(.85+.161*r()),a-1.1,a,a+.14+.91*r());c.stroke()
  }
  for(let i=0;i<4713;i++){
    const a=TAU*r(),t=radius*(i%4?.73+.27*Math.sqrt(r()):r())
    disk(c,t*cos(a),t*sin(a),.48+r()**4*3.4,i%3?'#ffe6b344':'#561e1255')
  }
  c.restore()
  bean(c,-402,377,-.768);bean(c,-359,414,.899);bean(c,-416,431,-1.728)
  bean(c,369,-386,.665);bean(c,418,-378,-.254)
  return sheet
}
function path(c:Ctx,points:Drop[]){
  c.beginPath()
  const x=(i:number)=>points[i].x*radius,y=(i:number)=>points[i].y*radius
  c.moveTo(x(0),y(0))
  for(let i=1;i<points.length;i++)c.lineTo(x(i),y(i))
  if(points.length===1)c.lineTo(x(0)+.1,y(0))
}
export function drawCup(c:Ctx,base:HTMLCanvasElement,art:LatteArt,guide:boolean,cursor?:Drop){
  c.drawImage(base,0,0)
  c.save();c.translate(center,center);c.lineCap=c.lineJoin='round'
  c.beginPath();c.arc(0,0,radius,0,TAU);c.clip()
  if(guide&&!art.free){
    for(const line of designs[art.design].lines){
      path(c,line.map(([x,y])=>({x,y})))
      c.setLineDash([6,18])
      c.strokeStyle='#41190f91';c.lineWidth=11;c.stroke()
      c.strokeStyle='#ffdf99';c.lineWidth=7;c.stroke()
      c.setLineDash([])
    }
  }
  for(const line of art.strokes){
    path(c,line)
    c.strokeStyle='#e8a9626e';c.lineWidth=43;c.stroke()
    c.strokeStyle='#ffe5adba';c.lineWidth=34;c.stroke()
    c.strokeStyle='#fff5da';c.lineWidth=26;c.stroke()
    c.strokeStyle='#fff9eb';c.lineWidth=16;c.stroke()
    const p=line[0]
    disk(c,p.x*radius,p.y*radius,17,'#fff6e0')
  }
  if(cursor){
    c.beginPath();c.arc(cursor.x*radius,cursor.y*radius,23,0,TAU)
    c.lineWidth=8;c.strokeStyle=ink;c.stroke()
    c.lineWidth=4;c.strokeStyle=art.drawing?'#ffcb48':'#fffbe6';c.stroke()
  }
  c.restore()
}

export function saveLatte(base:HTMLCanvasElement,art:LatteArt,roast:number){
  const sheet=document.createElement('canvas')
  sheet.width=1080;sheet.height=1350
  const c=sheet.getContext('2d')!,design=designs[art.design]
  const title=design?.name||'随手一杯'
  c.fillStyle='#fffaed';c.fillRect(0,0,1080,1350)
  c.fillStyle=ink;c.font='bold 33px "Microsoft YaHei",sans-serif'
  c.fillText('麦思威   /   生活空间',60,78)
  c.textAlign='right';c.font='bold 24px Georgia,serif'
  c.fillText('Y U Q U A N     ·     C A F É     0 2',1020,76)
  c.save();c.translate(60,118);drawCup(c,base,art,false);c.restore()
  c.textAlign='left';c.fillStyle=ink
  c.font='bold 79px "Microsoft YaHei",sans-serif';c.fillText(title,56,1181)
  c.font='bold 31px "Microsoft YaHei",sans-serif';c.fillText(roasts[roast].name+'　·　'+(design?.note||'这一杯，送给一起下课的人。'),61,1241,942)
  c.fillStyle='#835c45';c.font='25px "Microsoft YaHei",sans-serif'
  c.fillText('GTA：求是之城     /     浙江大学玉泉校区 · 二食堂',61,1304)
  c.translate(914,1150);c.rotate(-.079)
  c.strokeStyle=c.fillStyle='#ac4839';c.lineWidth=5;c.strokeRect(-97,-48,194,96)
  c.lineWidth=2;c.strokeRect(-89,-40,178,80);c.textAlign='center'
  c.font='bold 39px "Microsoft YaHei",sans-serif'
  c.fillText(art.free?'手作':art.score()+' 分',0,15)
  download(sheet.toDataURL('image/png'),'求是之城-杯中玉泉-'+title+'.png')
}
