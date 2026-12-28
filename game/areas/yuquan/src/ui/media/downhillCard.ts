import {type Climb,climbs} from '../../activities/sports/cycling'
import {courseLength,coursePoint,slopeDrop,pages,totalPages,type Downhill} from '../../activities/sports/downhill'
import {download} from '../ui'
import {duration} from '../../format'
import type {Result} from '../../state'

// Read the canvas immediately after rendering. Portrait screens have room for
// three consecutive shots so a jump is never cropped down to just the torso.
export class HillCard{
  private ride?:Downhill|Climb
  private memory?:HTMLCanvasElement
  private panels:HTMLCanvasElement[]=[]
  private portrait=false
  private bestShot=0
  watch(ride:Downhill,screen:HTMLCanvasElement){
    if(ride!==this.ride){this.ride=ride;this.bestShot=0;this.memory=undefined;this.panels=[];this.portrait=screen.width<screen.height}
    let quality=0
    if(ride.d>6&&ride.d<18)quality=1
    if(ride.d>114&&ride.d<131)quality=2
    if(ride.rise>1.27&&ride.gap<5.6&&ride.next?.jump)quality=3
    if(ride.rise>1.35&&ride.flash>0&&ride.caught)quality=4
    if(ride.rise>1.37&&ride.flash>0&&ride.caught&&ride.d>208&&ride.d<234)quality=5
    if(this.portrait&&ride.d>514&&ride.d<523&&!this.panels[2])quality=6
    const pane=this.portrait?(quality===1?0:quality===6?2:1):0
    this.capture(screen,quality,pane)
  }
  watchClimb(ride:Climb,screen:HTMLCanvasElement){
    if(this.ride!==ride){this.ride=ride;this.bestShot=0;this.memory=undefined;this.panels=[];this.portrait=screen.width<screen.height}
    const k=ride.index,last=ride.course.flags.length-1
    if(ride.missed||ride.distance>16.4||ride.distance<11||!ride.s)return
    const shots=ride.id==='switchback'?[0,5,last]:[1,4,last]
    const pane=shots.indexOf(k)
    if(pane<0)return
    this.capture(screen,this.portrait?pane+1:[1,3,2][pane],pane)
  }
  private capture(screen:HTMLCanvasElement,quality:number,pane:number){
    if(quality<=this.bestShot)return
    this.bestShot=quality
    const mem=this.memory??=document.createElement('canvas')
    const shot=this.portrait?this.panels[pane]??=document.createElement('canvas'):mem
    this.snap(shot,screen,this.portrait?328:1000)
    if(this.portrait){
      mem.width=1000;mem.height=562
      const ctx=mem.getContext('2d')!
      ctx.fillStyle='#fffaf0';ctx.fillRect(0,0,1000,562)
      for(let i=0;i<3;i++)ctx.drawImage(this.panels[i]||shot,i*336,0)
    }
  }
  private snap(mem:HTMLCanvasElement,screen:HTMLCanvasElement,width:number){
    mem.width=width;mem.height=562
    const ctx=mem.getContext('2d')!
    ctx.imageSmoothingQuality='high'
    const factor=Math.max(mem.width/screen.width,mem.height/screen.height)
    const w=screen.width*factor,h=screen.height*factor
    ctx.drawImage(screen,(mem.width-w)/2,(562-h)*.52,w,h)
  }
  save(r:Result){
    if((!r.hill&&!r.climb)||!this.memory)return
    const c=document.createElement('canvas')
    c.width=1120;c.height=1410
    const ctx=c.getContext('2d')!
    const blue='#102e40',aqua='#4de3be',milk='#fffaf0',red='#d34129'
    const font='"Microsoft YaHei", "PingFang SC", sans-serif'
    function box(x:number,y:number,w:number,h:number,fill:string){
      ctx.fillStyle=fill;ctx.fillRect(x,y,w,h)
    }
    function text(msg:string,x:number,y:number,size:number,color=blue,align:CanvasTextAlign='left',digits=false){
      ctx.font=`800 ${size}px ${digits?'Race, ':''}${font}`
      ctx.fillStyle=color;ctx.textAlign=align;ctx.fillText(msg,x,y)
    }
    box(0,0,1120,1410,milk)
    box(0,0,1120,13,blue)
    box(60,54,13,43,red)
    text('GTA：求是之城   /   玉泉校区',90,88,33)
    const q=r.climb,b=r.hill
    const course=q&&climbs[q.id]
    if(!q&&!b)return
    const total=course?.flags.length
    const trail=q?'单车爬坡    /    '+(q.id==='ascent'?'图书馆  →  教七后坡':'西门外  →  石虎山路'):'长板下坡    /    图书馆  →  正大门'
    const stamp=q?(q.perfects===total?'全 程 压 线':q.hits===total?'一 路 连 响':r.medal===3?'金 牌 冲 坡':'全 程 骑 完'):
      b!.pages===totalPages?'全 是 重 点':b!.pages>=12?'免 修 早 八':'准 时 下 课'
    text(trail,1060,87,28,blue,'right')
    text(r.job.title,56,186,79)
    ctx.save();ctx.translate(894,165);ctx.rotate(-.087)
    ctx.lineWidth=5;ctx.strokeStyle=red
    ctx.beginPath();ctx.roundRect(-149,-45,298,90,7);ctx.stroke()
    text(stamp,0,15,43,red,'center')
    ctx.restore()
    ctx.drawImage(this.memory,60,229)
    box(60,732,233,59,'#ffdc55')
    text(q?['','BRONZE','SILVER','GOLD'][r.medal]+'   ★':'Y U Q U A N',176,772,29,blue,'center')
    box(60,791,1000,172,blue)
    const metrics=q?[
      ['完赛用时',duration(r.time,true)],['响铃',q.hits+' / '+total],['精准压线',q.perfects+' 次'],['极速   km/h',q.peak.toFixed(1)]
    ]:[
      ['接住讲义',b!.pages+' / '+totalPages],['连续收集',b!.chain+' 页'],['全程用时',duration(r.time,true)],['极速   km/h',b!.peak.toFixed(1)]
    ]
    for(const [i,[title,amount]] of metrics.entries()){
      const x=184+i*250
      text(title,x,852,27,aqua,'center')
      text(amount,x,924,amount.length>6?49:55,'#ffffff','center',true)
      if(i)box(x-124,836,2,80,'#305462')
    }
    if(q&&course){
      const cycling=course,total=cycling.flags.length
      text('骑行剖面',60,1039,36)
      text(`全程 ${cycling.length} 米     累计爬升 ${cycling.height.toFixed(1)} 米`,1060,1039,29,blue,'right')
      const heights=cycling.points.map(p=>p.h),low=Math.min(...heights),range=Math.max(...heights)-low
      const point=(s:number)=>[76+968*s/cycling.length,1207-119*(heights[s]-low)/range] as const
      for(let i=0;i<4;i++)box(60,1082+i*44,1000,2,'#e4dfd5')
      ctx.beginPath();ctx.moveTo(...point(0))
      for(let i=1;i<=cycling.length;i++)ctx.lineTo(...point(i))
      ctx.strokeStyle=blue;ctx.lineWidth=5;ctx.stroke()
      for(const [i,flag] of cycling.flags.entries()){
        const [x,y]=point(flag.s)
        ctx.fillStyle=[milk,aqua,'#ffb22f'][q.bell[i]]
        ctx.beginPath();ctx.arc(x,y,11,0,2*Math.PI);ctx.fill()
        ctx.strokeStyle=blue;ctx.lineWidth=3;ctx.stroke()
        if(i%2===1)text(q.splits[i].toFixed(1)+'s',x,1264,23,blue,i===total-1?'right':'center',true)
      }
      text('分段用时',60,1264,25)
      box(60,1301,1000,3,blue)
      text(`${r.time.toFixed(2)} 秒上坡，你能快多少？`,60,1361,31)
      text('玉泉校区  ·  游戏内成绩',1060,1361,24,'#556d71','right')
      download(c.toDataURL('image/jpeg',.95),'求是之城-'+r.job.title+'-'+r.time.toFixed(2)+'秒.jpg')
      return
    }
    if(!r.hill)return
    text('滑行轨迹',60,1039,36)
    text(`全程 ${Math.round(courseLength)} 米     净降 ${slopeDrop.toFixed(1)} 米`,1060,1039,29,blue,'right')
    const start=coursePoint(0).y
    const trace=(d:number)=>[76+968*d/courseLength,1098+103*(start-coursePoint(d).y)/slopeDrop] as const
    for(let i=0;i<4;i++)box(60,1082+i*44,1000,2,'#e4dfd5')
    ctx.beginPath()
    ctx.moveTo(...trace(0))
    for(let i=1;i<=200;i++)ctx.lineTo(...trace(i*courseLength/200))
    ctx.strokeStyle=blue;ctx.lineWidth=5;ctx.stroke()
    for(const page of pages){
      const [x,y]=trace(page.d)
      ctx.fillStyle=r.hill.missed.includes(page.index)?milk:page.jump?aqua:'#ffd04a'
      ctx.beginPath();ctx.arc(x,y,11,0,2*Math.PI);ctx.fill()
      ctx.strokeStyle=blue;ctx.lineWidth=3;ctx.stroke()
    }
    text('图书馆',60,1264,27)
    text('碧玉池',261,1264,27,blue,'center')
    text('求是北路',537,1264,27,blue,'center')
    text('国旗台',747,1264,27,blue,'center')
    text('正大门',1060,1264,27,blue,'right')
    box(60,1301,1000,3,blue)
    text('还有谁能把 17 页都带下山？',60,1361,31)
    text('玉泉校区  ·  游戏内成绩',1060,1361,24,'#556d71','right')
    download(c.toDataURL('image/jpeg',.95),'求是之城-长板下坡-'+r.hill.pages+'页.jpg')
  }
}
