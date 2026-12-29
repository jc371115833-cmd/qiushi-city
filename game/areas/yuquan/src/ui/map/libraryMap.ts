import {cos,sin,TAU,PI,abs,type Point} from '../../math'
import {furnishings,slabs,flights,localLibrary} from '../../world/buildings/library'
import {atLift,inLower,type Local} from '../../navigation/roomRoute'
import type {Game} from '../../game'

const navy='#0a212e',floor='#315462',gold='#ffd65d',mint='#5ae5c4'
export function libraryMap(c:CanvasRenderingContext2D,g:Game,yaw:number,time:number){
  const b=g.books,f=b.level,a=localLibrary(g.p)
  const k=6.81,cs=cos(yaw),sn=sin(yaw)
  function screen(u:number,d:number):Point{
    const x=u-a.u,z=a.d-d
    return [95+k*(cs*x+sn*z),95+k*(cs*z-sn*x)]
  }
  function visible(u:number,d:number,w:number,l:number){return abs(u-a.u)<w*.5+15&&abs(d-a.d)<l*.5+15}
  function block(u:number,d:number,w:number,l:number,color:string,stroke?:string){
    const x=u-w*.5,y=-d-l*.5
    c.fillStyle=color;c.fillRect(x,y,w,l)
    if(stroke){c.strokeStyle=stroke;c.lineWidth=1/k;c.strokeRect(x,y,w,l)}
  }
  c.save();c.fillStyle=navy;c.fillRect(0,0,190,190)
  c.translate(95,95);c.rotate(-yaw);c.scale(k,k);c.translate(-a.u,a.d)
  for(const v of slabs){
    if(v.level===f&&visible(v.u,v.d,v.w,v.l))block(v.u,v.d,v.w+.029,v.l+.032,floor)
  }
  for(const s of flights){
    if(s.top!==f&&s.bottom!==f)continue
    const len=s.to-s.from
    block(s.u,(s.from+s.to)/2,s.w,abs(len),'#516e74')
    const count=Math.abs(len)<3?5:10
    for(let i=0;i<=count;i++)block(s.u,s.from+len*i/count,s.w,.124,'#c3dddd')
  }
  for(const v of furnishings){
    const {u,d,w,l,kind}=v
    if(v.level!==f||!visible(u,d,w,l)||kind==='staff'||kind==='pot')continue
    const thin=kind==='partition'||kind==='balcony'
    const color=thin?'#c1d1d4':kind==='shelf'?'#908c71':kind==='desk'||kind==='lift'?'#339883':'#617e88'
    block(u,d,w,l,color,thin?'#dce5df':'#b0c7c4')
  }
  const leg=b.leg
  if(leg&&leg.path.length){
    c.beginPath();c.moveTo(a.u,-a.d)
    for(const v of leg.path)c.lineTo(v.u,-v.d)
    c.lineWidth=5.12/k;c.lineJoin=c.lineCap='round';c.strokeStyle='#1b2b32';c.stroke()
    c.lineWidth=3.2/k;c.strokeStyle=gold;c.stroke()
  }
  c.restore()
  function tag(text:string,v:Local,paint:string){
    const [x,y]=screen(v.u,v.d),len=Math.hypot(x-95,y-95)
    if(len<17.5||len>82)return
    c.save();c.translate(x,y)
    c.beginPath();c.arc(0,0,12.4,0,TAU);c.fillStyle=paint;c.fill();c.strokeStyle=navy;c.lineWidth=2;c.stroke()
    c.font='bold 15px "Microsoft YaHei"';c.fillStyle=navy;c.textBaseline='middle';c.textAlign='center';c.fillText(text,0,1)
    c.restore()
  }
  if(f===2)tag('借',{u:0,d:24.39},mint)
  if(f===1&&!inLower(a,f))tag('出',{u:0,d:.3},mint)
  if(!inLower(a,f))tag('电',atLift(f),mint)
  for(const s of flights){
    if(!s.bottom||s.bottom!==f&&s.top!==f||f===1&&inLower(a,f)!==(s===flights[2]))continue
    tag(s.bottom===f?'上':'下',{u:s.u,d:(s.from+s.to)/2},gold)
  }
  if(f>=3)tag(f===5?'报':f===4?'参':'阅',{u:-12.7,d:18.78},mint)
  if(leg){
    const [x,y]=screen(leg.goal.u,leg.goal.d),len=Math.hypot(x-95,y-95)
    c.save();c.translate(95,95);c.rotate(Math.atan2(y-95,x-95));c.fillStyle=gold;c.strokeStyle=navy;c.lineWidth=1.7
    if(len>82){
      c.beginPath();c.moveTo(91,0);c.lineTo(75,-11);c.lineTo(78,0);c.lineTo(75,11);c.closePath();c.fill();c.stroke()
    }else{
      c.beginPath();c.arc(len,0,8.8+2*sin(time*4),0,TAU);c.strokeStyle=gold;c.lineWidth=3;c.stroke()
    }
    c.restore()
  }
  c.save();c.translate(95,95)
  c.fillStyle='#abffec30';c.beginPath();c.moveTo(0,0);c.arc(0,0,41,-PI*.7,-PI*.3);c.fill()
  c.beginPath();c.moveTo(0,-13);c.lineTo(10,11);c.lineTo(0,6);c.lineTo(-10,11);c.closePath()
  c.strokeStyle=navy;c.lineWidth=2.5;c.fillStyle='#ffffff';c.fill();c.stroke();c.restore()
}
