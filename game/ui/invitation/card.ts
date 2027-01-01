import {encode} from 'uqr'
import {campuses,type Edition} from '../../gameplay/postcards'
import {drawingContext} from '../../platform/drawing'
import {drawCampus} from '../postcardArt'

type Pen=CanvasRenderingContext2D
interface Ticket {
  area:string
  campus:string
  stop:string
  edition:Edition
  url:string|null
  english:boolean
  challenge?:{title:string;action:string}
}
const ink='#0c2e3e',paper='#fff9e7',yellow='#ffdd58',border='#1c4c57'
const tau=2*Math.PI

function label(c:Pen,value:string,x:number,y:number,size:number,max:number,colour=ink,weight=800){
  c.fillStyle=colour
  c.font=weight+' '+size+'px "Microsoft YaHei","PingFang SC",system-ui,sans-serif'
  c.fillText(value,x,y,max)
}

function plane(c:Pen,x:number,y:number,scale:number){
  c.save()
  c.translate(x,y)
  c.scale(scale,scale)
  c.fillStyle=yellow
  c.fill(new Path2D('M-43 -2L40 -30L8 36L-5 12L-24 25L-19 6Z'))
  c.fillStyle='#ee9b34'
  c.fill(new Path2D('M-19 6L40 -30L-5 12L-24 25Z'))
  c.fillStyle='#fff1a6'
  c.fill(new Path2D('M40 -30L-5 12L8 36Z'))
  c.restore()
}

// Paint whole modules in physical pixels, including four quiet modules on
// every edge. Do not shrink an unusually long address into an unreadable QR.
function drawCode(c:Pen,url:string){
  let qr:ReturnType<typeof encode>
  try{qr=encode(url,{border:4,ecc:'Q',maxVersion:12})}catch{return false}
  const ratio=c.canvas.width/1440
  const step=Math.floor(410*ratio/qr.size)
  if(step<3)return false
  const side=step*qr.size
  const x=Math.round(1170*ratio-side/2),y=Math.round(371*ratio-side/2)
  c.save()
  c.resetTransform()
  c.fillStyle='white'
  c.fillRect(x,y,side,side)
  c.fillStyle=ink
  qr.data.forEach((row,j)=>row.forEach((black,i)=>{
    if(black)c.fillRect(x+i*step,y+j*step,step,step)
  }))
  c.restore()
  return true
}

function souvenir(c:Pen){
  c.save()
  c.translate(1170,372)
  c.rotate(-.15)
  c.strokeStyle=ink;c.lineWidth=5
  for(const r of [165,178]){
    c.beginPath();c.arc(0,0,r,0,tau);c.stroke()
  }
  c.fillStyle=border
  c.beginPath();c.arc(0,0,132,0,tau);c.fill()
  c.setLineDash([9,12])
  c.strokeStyle=paper
  c.stroke(new Path2D('M-130 25Q-27 154 -22 70Q-22 37 -70 61Q-96 76 -84 35'))
  plane(c,12,-13,2.12)
  c.restore()
}

export function invitationCard({area,campus,stop,edition,url,english,challenge}:Ticket){
  // A 16:9 card still gives a typical QR five pixels per module on touch.
  const c=drawingContext(1792,1008)
  try{
    c.scale(1792/1440,1008/810)
    c.lineCap=c.lineJoin='round'
    c.fillStyle=border;c.fillRect(0,0,1440,810)
    c.save()
    const round=(x:number,y:number,w:number,h:number,r:number)=>{
      c.beginPath()
      if(c.roundRect)c.roundRect(x,y,w,h,r)
      else c.rect(x,y,w,h)
    }
    round(24,24,1392,762,30)
    c.clip()
    c.fillStyle=ink;c.fillRect(24,24,904,762)
    c.fillStyle=paper;c.fillRect(928,24,488,762)
    c.save()
    c.beginPath();c.rect(24,24,904,524);c.clip()
    const art=campuses.find(id=>id===area)
    if(art){
      c.translate(476,344);c.scale(4.65,4.65)
      drawCampus(c,art,edition)
    }else{
      c.fillStyle=border;c.fillRect(24,24,904,524)
      plane(c,476,286,4)
    }
    c.restore()
    c.fillStyle=ink
    round(54,45,302,60,30);c.fill()
    plane(c,96,74,.6)
    label(c,english?'QIUSHI CITY':'GTA：求是之城',137,85,28,197,paper)
    c.fillStyle=yellow;c.fillRect(78,600,8,35)
    label(c,campus,109,631,36,474,yellow)
    label(c,stop,74,734,79,793,paper)
    c.textAlign='right'
    label(c,(english?edition:area).toUpperCase(),868,629,28,251,'#89d8ca',700)

    c.textAlign='center'
    const scannable=!!url&&drawCode(c,url)
    if(!scannable)souvenir(c)
    label(c,scannable?challenge?.title??(english?'Game invitation':'校园游戏邀请'):(english?'Travel keepsake':'校园纪念卡'),1170,115,44,426)
    label(c,scannable?challenge?.action??(english?'Scan to play':'扫码从本站出发'):(english?'Qiushi City':'求是之城'),1170,651,42,418)
    label(c,scannable&&url?new URL(url).host:'CAMPUS   /   SOUVENIR',1170,715,28,402,'#42676a',600)
    c.strokeStyle='#dbbf83';c.lineWidth=4;c.setLineDash([8,16])
    c.beginPath();c.moveTo(942,61);c.lineTo(942,750);c.stroke()
    c.restore()
    for(const y of [24,786]){
      c.beginPath();c.arc(928,y,25,0,tau);c.fillStyle=border;c.fill()
    }
    const png=c.canvas.toDataURL('image/png')
    if(!png.startsWith('data:image/png;'))throw new Error('Card export unavailable')
    return {png,scannable}
  }finally{
    c.canvas.width=c.canvas.height=0
  }
}
