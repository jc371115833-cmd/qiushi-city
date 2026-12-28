import type {Flight} from '../../activities/flight/flight'
import {frames,flightCount} from '../../activities/flight/shots'
import {PLACES} from '../../world/places'
import {timeOfDay} from '../../format'
import {dist} from '../../math'

const ink='#162e38',paper='#faf6ec',jade='#136956',accent='#eac444'
const count=(i:number)=>String(i+1).padStart(2,'0')
function surface(w:number,h:number){
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  const c=canvas.getContext('2d')!
  c.imageSmoothingQuality='high'
  return c
}
function text(c:CanvasRenderingContext2D,value:string,x:number,y:number,size:number,color=ink,right=false,script=false,max=2400){
  c.font=script?`${size}px Race,Brush,"STKaiti",serif`:`800 ${size}px "Microsoft YaHei",Arial,sans-serif`
  c.textBaseline='middle';c.fillStyle=color;c.textAlign=right?'right':'left'
  c.fillText(value,x,y,max)
}
function cover(c:CanvasRenderingContext2D,img:HTMLCanvasElement,x:number,y:number,w:number,h:number){
  const scale=Math.max(w/img.width,h/img.height)
  const sw=w/scale,sh=h/scale
  c.drawImage(img,(img.width-sw)*.5,(img.height-sh)*.5,sw,sh,x,y,w,h)
}
function nearest(f:Flight){
  let home=PLACES[0],near=Infinity
  for(const p of PLACES){
    const d=dist(p,f)
    if(d<near){near=d;home=p}
  }
  return home.name
}
type SmallPrint={image:HTMLCanvasElement,time:string,height:string}

// The journal stores identifiers only. Keep at most one reduced frame per
// location in memory for the contact sheet, even after multiple retakes.
export class AirBook{
  private tiles=new Map<number,SmallPrint>()
  get count(){return this.tiles.size}
  has(i:number){return this.tiles.has(i)}
  reset(){this.tiles.clear()}
  next(i:number){
    for(let a=1;a<=flightCount;a++){
      const j=(i+a)%flightCount
      if(!this.has(j))return j
    }
    return -1
  }
  shoot(source:HTMLCanvasElement,f:Flight,ref:number){
    const time=timeOfDay(f.hour),height=Math.round(f.height)+' m'
    const place=ref<0?nearest(f):frames[ref].label
    const raw=source.toDataURL('image/jpeg',.968)
    const w=source.width,h=source.height,s=w/1440
    const c=surface(w+Math.round(64*s),h+Math.round(173*s))
    c.fillStyle=paper;c.fillRect(0,0,c.canvas.width,c.canvas.height)
    c.drawImage(source,Math.round(32*s),Math.round(32*s))
    c.scale(s,s)
    const y=h/s+32
    c.fillStyle=jade;c.fillRect(32,y+28,95,82)
    text(c,ref<0?'自由':count(ref),ref<0?46:53,y+70,ref<0?31:42,paper,false,false,78)
    text(c,'云上玉泉',151,y+56,47,ink,false,true)
    text(c,'GTA：求是之城   /   YUQUAN  FROM  ABOVE',153,y+98,21,jade)
    text(c,place,1470,y+54,33,ink,true,false,718)
    text(c,`离地 ${height}     /     ${time}`,1470,y+98,23,jade,true)
    if(ref>=0){
      const small=surface(832,504)
      cover(small,source,0,0,832,504)
      this.tiles.set(ref,{image:small.canvas,time,height})
    }
    return {raw,card:c.canvas.toDataURL('image/jpeg',.962),place,time}
  }
  poster(){
    if(this.count!==flightCount)return ''
    const c=surface(1800,2250)
    c.fillStyle=paper;c.fillRect(0,0,1800,2250)
    c.fillStyle=ink;c.fillRect(0,0,1800,256)
    c.fillStyle=accent;c.fillRect(75,59,11,142)
    text(c,'云上玉泉',117,112,107,paper,false,true)
    text(c,'YUQUAN   /   FROM ABOVE',124,201,29,accent)
    text(c,'GTA：求是之城',1724,101,56,paper,true,true)
    text(c,'浙江大学玉泉校区    /    杭州',1724,182,30,paper,true)
    frames.forEach((subject,i)=>{
      const p=this.tiles.get(i)!
      const x=70+844*(i%2),y=312+605*Math.floor(i/2)
      cover(c,p.image,x,y,816,494)
      c.fillStyle=jade;c.fillRect(x,y+511,55,51)
      text(c,count(i),x+10,y+538,29,paper)
      text(c,subject.label+' · '+subject.subject,x+73,y+539,32,ink,false,false,446)
      text(c,p.height+'   /   '+p.time,x+816,y+539,26,jade,true)
    })
    c.fillStyle='#bed0c5';c.fillRect(70,2122,1660,2)
    text(c,'从教十八出发，带回六张玉泉。',70,2175,36,ink,false,true)
    text(c,'YQ 18     /     06 FRAMES',1730,2175,30,jade,true)
    return c.canvas.toDataURL('image/jpeg',.956)
  }
}
