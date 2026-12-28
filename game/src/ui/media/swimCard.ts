import type {SwimMeet} from '../../activities/sports/swim'
import {download} from '../ui'

const ink='#07283f',aqua='#7cf9df',gold='#ffda45',milk='#fffcf1'
const sans='"Microsoft YaHei","PingFang SC",sans-serif'
const digits='Race,Arial,sans-serif'

// Capture only an arm recovery, with one fallback if frames were skipped.
// The CSS overlay isn't in the WebGL canvas. Portrait players get three
// consecutive shots instead of a wide crop through their shoulders.
export class SwimCard {
  private run:SwimMeet|null=null
  private frames:HTMLCanvasElement[]=[]
  private wide=false
  private quality=0
  watch(r:SwimMeet|null,screen:HTMLCanvasElement){
    if(r!==this.run){
      this.run=r;this.frames=[];this.quality=0
      this.wide=screen.width>=screen.height
    }
    if(!r||r.paused||r.end||r.phase!=='swimming'||r.elapsed<1.2||r.speed<.946)return
    const progress=r.distance/r.pool.length,k=r.beat%2
    const pose=k>.29&&k<.723||k>1.39&&k<1.72
    const frame=this.wide?0:progress<.36?0:progress<.67?1:2
    const quality=pose&&progress>.29?r.sideView?3:2:1
    if(this.wide?quality<=this.quality:this.frames[frame]||!pose&&progress<.93)return
    this.quality=quality
    const photo=this.frames[frame]??=document.createElement('canvas')
    photo.width=this.wide?984:322;photo.height=619
    const ctx=photo.getContext('2d')!,s=Math.max(photo.width/screen.width,photo.height/screen.height)
    const w=screen.width*s,h=screen.height*s
    ctx.imageSmoothingQuality='high'
    ctx.drawImage(screen,(photo.width-w)/2,(photo.height-h)*.496,w,h)
  }
  save(r:SwimMeet){
    if(this.run!==r||!r.finished)return
    const page=document.createElement('canvas')
    page.width=1080;page.height=1440
    const c=page.getContext('2d')!
    const rect=(x:number,y:number,w:number,h:number,color:string)=>{
      c.fillStyle=color;c.fillRect(x,y,w,h)
    }
    function text(s:string,x:number,y:number,size:number,color=milk,face=sans,align:CanvasTextAlign='left',limit=956){
      c.textBaseline='alphabetic';c.textAlign=align;c.font='800 '+size+'px '+face;c.fillStyle=color;c.fillText(s,x,y,limit)
    }
    function wave(x:number,y:number,w:number,shade:string,stroke:number){
      c.strokeStyle=shade;c.lineWidth=stroke;c.beginPath()
      for(let i=0;i<=w;i+=2)c.lineTo(x+i,y+Math.sin(i*.087)*9)
      c.stroke()
    }
    rect(0,0,1080,1440,ink)
    wave(52,72,132,aqua,7);wave(52,94,132,aqua,7)
    text('七舍浪花杯',214,106,63,milk,sans,'left',428)
    text('玉泉校区　/　自由泳',1023,98,32,aqua,sans,'right')
    rect(48,162,984,619,'#316c82')
    const first=this.frames.find(Boolean)
    if(first)for(let i=0;i<(this.wide?1:3);i++)c.drawImage(this.frames[i]||first,48+i*331,162)
    rect(48,731,154,50,gold)
    text('第  4  道',125,766,27,ink,sans,'center')
    text(r.info.title+'　'+r.pool.length+' 米',56,870,38,aqua)
    text(r.record?'新个人纪录':'完成比赛',1023,870,33,gold,sans,'right')
    text(r.time.toFixed(2),54,1058,190,milk,digits,'left',500)
    text('秒',Math.min(554,69+c.measureText(r.time.toFixed(2)).width),1056,48)
    text(String(r.rank),888,1058,160,gold,digits,'right')
    text('/ 3',1022,1056,68,milk,digits,'right')
    rect(56,1114,968,2,'#3a5968')
    const data=[['平均速度',(r.pool.length/r.time).toFixed(2),'米/秒'],['完美划水',String(r.perfect),'次'],['最长连击',String(r.longest),'次']]
    data.forEach(([label,value,unit],i)=>{
      const x=56+348*i
      text(label,x,1186,30,'#a9d0d6')
      text(value,x,1274,68,milk,digits)
      text(unit,x+c.measureText(value).width+14,1274,28,'#a9d0d6')
    })
    rect(0,1338,1080,102,aqua)
    text('GTA：求是之城',49,1402,33,ink)
    text(r.rank===1?'今天，七舍楼下我最快。':'下一趟，等你来追。',1025,1401,32,ink,sans,'right')
    download(page.toDataURL('image/jpeg',.94),'求是之城-七舍浪花杯-'+r.pool.length+'米-'+r.time.toFixed(2)+'秒.jpg')
  }
}
