import {concertName} from '../../art/theatre/concertScreen'
import {modeNames,type Encore} from '../../activities/concert/encore'
import {download} from '../ui'
import {rng} from '../../math'

export function exposure(screen:HTMLCanvasElement){
  const c=document.createElement('canvas')
  const ratio=screen.width/screen.height
  c.width=ratio>1?1240:768;c.height=Math.round(c.width/ratio)
  const ctx=c.getContext('2d')!
  ctx.imageSmoothingQuality='high'
  ctx.drawImage(screen,0,0,c.width,c.height)
  return c
}
export function concertTicket(run:Encore,photos:HTMLCanvasElement[]){
  const c=document.createElement('canvas')
  c.width=1080;c.height=1440
  const q=c.getContext('2d')!
  const cream='#fff4d8',ink='#111c39',gold='#ffd45b',bright='#67ebce'
  const family='"Microsoft YaHei","PingFang SC",sans-serif'
  function box(x:number,y:number,w:number,h:number,color:string){
    q.fillStyle=color;q.fillRect(x,y,w,h)
  }
  function label(txt:string,x:number,y:number,size:number,color:string,right=false,font=family){
    q.fillStyle=color;q.font='800 '+size+'px '+font
    q.textAlign=right?'right':'left';q.textBaseline='middle'
    q.fillText(txt,x,y)
  }
  function still(index:number,x:number,y:number,w:number,h:number){
    const shot=photos[index]
    if(!shot)return
    q.save();q.beginPath();q.rect(x,y,w,h);q.clip()
    const ratio=Math.max(w/shot.width,h/shot.height)
    q.imageSmoothingQuality='high'
    q.drawImage(shot,x+(w-shot.width*ratio)/2,y+(h-shot.height*ratio)*.37,shot.width*ratio,shot.height*ratio)
    q.restore()
  }
  box(0,0,1080,1440,ink)
  box(31,31,1018,1378,cream)
  box(31,31,1018,78,bright)
  label('GTA：求是之城   /   玉泉毕业季',70,71,33,ink)
  label('Y U Q U A N    L I V E',1010,71,25,ink,true,'Arial')
  label(concertName,66,201,104,ink,false,'Brush,'+family)
  label('永谦剧场',1004,176,33,ink,true)
  label('乐队纪念票',1004,224,26,ink,true)
  const tall=(photos[0]?.width??0)<(photos[0]?.height??0)
  if(tall){
    // Preserve the complete stage height in three portrait strips.
    for(const [i,title] of ['01   /   合奏','02   /   主音吉他','03   /   谢幕'].entries()){
      still(i,68+319*i,293,306,681)
      label(title,74+319*i,1002,22,ink)
    }
  }else{
    still(0,68,293,944,417);still(1,68,721,466,253);still(2,546,721,466,253)
    for(let i=0;i<2;i++)label(i?'02   /   谢幕':'01   /   主音吉他',i?551:75,1002,22,ink)
  }
  label('本机成绩   ·   '+modeNames[run.mode]+'档',81,1074,29,ink)
  label(run.score.toLocaleString('zh-CN'),74,1167,109,ink,false,'Race,Arial')
  for(const [index,name] of ['精准','命中','最高连击'].entries()){
    const x=454+index*129
    label(name,x,1084,23,ink)
    label(String([run.perfect,run.hits,run.peak][index]),x,1153,63,ink,false,'Race,Arial')
  }
  q.save();q.translate(922,1115);q.rotate(-.17)
  q.fillStyle=gold;q.beginPath();q.arc(0,0,82,0,Math.PI*2);q.fill()
  label(run.rank,run.rank==='SS'?-43:-22,-8,78,ink,false,'Race,Arial')
  label(run.full?'全连':'评级',-21,44,21,ink);q.restore()
  for(let i=0;i<47;i++)box(44+i*21.48,1245,11.47,2,ink)
  for(const x of [31,1049]){
    q.beginPath();q.arc(x,1246,27,0,Math.PI*2);q.fillStyle=ink;q.fill()
  }
  label('每一次返场，都从同学的一声“再来”开始。',72,1325,29,ink)
  const rand=rng(49+run.score)
  for(let x=733;x<1005;){
    const w=2+Math.floor(rand()*6)
    box(x,1293,w,62,ink)
    x+=w+3+Math.floor(rand()*4)
  }
  download(c.toDataURL('image/jpeg',.947),'永谦剧场-'+concertName+'-'+run.score+'.jpg')
}
