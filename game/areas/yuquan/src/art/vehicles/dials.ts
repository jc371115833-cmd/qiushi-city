import * as T from 'three'
import {type Game} from '../../game'
import {rides} from '../../content'
import {clamp} from '../../math'
import {directions,streetAt,glyphs,manoeuvreText,type Direction} from '../../navigation/directions'
import {slopeReading} from '../../navigation/gradient'
import {type RideKind} from '../../simulation/vehicleSpecs'
import {timeOfDay,meters} from '../../format'

type C=CanvasRenderingContext2D
const ivory='#efffff',mint='#76eed5',sun='#ffdb58',coral='#ff7351'
function post(c:C,s:string,x:number,y:number,size:number,color:string,w=390){
  c.fillStyle=color;c.font=`800 ${size}px "Arial", "Microsoft YaHei", sans-serif`
  c.textAlign='center';c.textBaseline='middle'
  c.fillText(s,x,y,w)
}
function piece(w:number,h:number){
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  const c=canvas.getContext('2d',{alpha:false})!
  const texture=new T.CanvasTexture(canvas)
  texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4
  texture.generateMipmaps=false;texture.minFilter=T.LinearFilter
  const material=new T.MeshBasicMaterial({map:texture,toneMapped:false,fog:false})
  return {canvas,c,texture,material}
}
function arrow(c:C,turn:Direction,x:number,y:number,k:number){
  c.save();c.translate(x-k*16,y-k*16);c.scale(k,k)
  c.lineCap=c.lineJoin='round';c.lineWidth=4.1;c.strokeStyle=sun
  c.stroke(new Path2D(glyphs[turn.kind]))
  c.restore()
}
function meter(c:C,g:Game,k:RideKind,turn:Direction|null){
  const {p}=g,km=Math.round(g.currentSpeed*3.6)
  const color=p.braking?coral:p.boosting?sun:mint
  const bg=c.createLinearGradient(0,0,0,204)
  bg.addColorStop(0,'#0f2a32');bg.addColorStop(1,'#080f19')
  c.fillStyle=bg;c.fillRect(0,0,416,204)
  // Tachometer bars compare the road speed with this vehicle's own
  // cruising velocity. The lower strip is the actual boost reserve.
  const power=clamp(g.currentSpeed/(rides[k].top*1.38))
  for(let i=0;i<27;i++){
    c.fillStyle=i<27*power?(i>20?sun:color):'#2b494e'
    c.fillRect(18+i*9,15,6,12)
  }
  const gear=p.braking?'B':p.speed<-.44?'R':'D'
  c.fillStyle='#152d35';c.fillRect(17,52,49,73)
  post(c,gear,41,93,42,color)
  post(c,String(km).padStart(2,'0'),161,90,129,ivory,166)
  post(c,'km/h',161,159,28,'#abc7d4')
  if(k==='fork'){
    const cm=Math.round(100*(g.active?.cargo?.lift??g.fork.lift))
    post(c,'货叉',332,43,29,'#9ec5cc')
    post(c,cm+' cm',332,114,46,cm>110?sun:color,143)
  }else if(turn&&turn.kind!=='straight'){
    arrow(c,turn,331,70,3.3)
    post(c,turn.kind==='arrive'?'到达':Math.round(turn.gap)+' m',331,149,38,sun,142)
  }else{
    post(c,timeOfDay(g.overrideHour??g.hour),332,47,42,'#cbe6ed')
    const grade=slopeReading(p)
    post(c,(grade>0?'+':'')+grade+'%',332,117,48,grade>0?sun:color,141)
    post(c,'坡度',332,157,23,'#94b8bc')
  }
  for(let i=0;i<16;i++){
    c.fillStyle=p.boost>i*6.25?color:'#344956'
    c.fillRect(18+i*24,178,20,11)
  }
}
function dashboard(c:C,g:Game,turn:Direction|null){
  const clock=timeOfDay(g.overrideHour??g.hour)
  const road=streetAt(g.world,g.p,g.p.yaw)
  c.fillStyle='#0b1a27';c.fillRect(0,0,500,256)
  // The centre display and HUD share a live, north-indicated map. Draw
  // from the game's canvas only while the vehicle is actually occupied.
  const map=document.getElementById('mini') as HTMLCanvasElement|null
  if(map){
    c.save();c.beginPath();c.roundRect(251,10,238,236,15);c.clip()
    c.drawImage(map,251,10,238,236);c.restore()
  }
  post(c,'玉泉   /   '+clock,125,37,29,mint,223)
  if(turn){
    arrow(c,turn,125,110,3.51)
    post(c,manoeuvreText(turn),125,184,32,sun,221)
    post(c,(g.target?.label??'')+'  '+meters(turn.total),125,223,23,ivory,220)
  }else{
    post(c,road||'浙江大学',125,114,44,ivory,223)
    const date=g.options.weather
    post(c,date==='rain'?'雨天 · 减速慢行':date==='mist'?'山雾 · 注意视野':'请留意来往行人',125,193,26,'#d6e7ef',225)
  }
}

/** Two textures shared between rides. No per-frame mesh creation and no
 * new dashboard upload at the main camera's refresh rate. */
export class Dials{
  readonly gauge=piece(416,204)
  readonly guide=piece(500,256)
  private last=-Infinity
  private lastKind?:RideKind
  private braking=false
  update(g:Game,time:number,hasConsole:boolean){
    const k=g.p.ride!.kind
    if(k===this.lastKind&&this.braking===g.p.braking&&time-this.last<.075)return
    this.last=time;this.lastKind=k;this.braking=g.p.braking
    const turn=g.route.length>1?directions(g.world,g.p,g.p.yaw,g.route,g.changeAtGate):null
    meter(this.gauge.c,g,k,turn)
    this.gauge.texture.needsUpdate=true
    if(hasConsole){dashboard(this.guide.c,g,turn);this.guide.texture.needsUpdate=true}
  }
}
