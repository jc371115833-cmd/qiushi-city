import type {RCRun} from '../../activities/remote/rcRun'
import {medals,lapTime} from '../../activities/remote/rcCourse'
import {routePlan} from '../games/remoteUI'
import {download} from '../ui'

export class RCMemory{
  private run:RCRun|null=null
  private frame?:HTMLCanvasElement
  private airborne=false
  // Preserve the real render without HUD. Prefer a mid-air frame to the
  // first rolling shot, and don't allocate or read pixels every frame.
  watch(r:RCRun|null,canvas:HTMLCanvasElement){
    if(this.run!==r){this.frame=undefined;this.airborne=false;this.run=r}
    if(!r?.track||r.paused||this.airborne||r.elapsed<.628)return
    if(this.frame&&r.car.air<.183)return
    this.airborne=r.car.air>=.183
    this.frame??=document.createElement('canvas')
    const scale=Math.min(1,1940/Math.max(canvas.width,canvas.height))
    const f=this.frame
    f.width=Math.floor(canvas.width*scale);f.height=Math.floor(canvas.height*scale)
    f.getContext('2d')!.drawImage(canvas,0,0,f.width,f.height)
  }
  save(r:RCRun){
    if(!r.track||!r.end||!r.rank||!this.frame)return
    const h=1470,w=1240,d=document.createElement('canvas')
    d.width=w;d.height=h
    const c=d.getContext('2d')!,f=this.frame,t=r.track
    c.fillStyle='#112831';c.fillRect(0,0,w,h)
    const scale=Math.max((w-84)/f.width,824/f.height)
    c.save();c.beginPath();c.rect(42,42,w-84,824);c.clip()
    c.drawImage(f,(w-f.width*scale)/2,42+Math.min(0,824-f.height*scale)*.658,f.width*scale,f.height*scale)
    c.restore()
    const yellow='#ffda49',mint='#72ecc9',cream='#fffbec'
    const text=(label:string,x:number,y:number,size:number,color=cream,face='"Microsoft YaHei",sans-serif')=>{
      c.font='800 '+size+'px '+face;c.fillStyle=color;c.fillText(label,x,y)
    }
    c.fillStyle='#102631';c.fillRect(42,71,390,105)
    text('GTA：求是之城',64,143,52,yellow,'Race,Brush,"STKaiti",serif')
    for(let i=0;i<56;i++)for(let j=0;j<2;j++)if((i+j)%2===0){
      c.fillStyle=yellow;c.fillRect(61+i*20,886+20*j,20,20)
    }
    text('玉泉遥控车社   /   小车大作业',64,1009,37,mint)
    text(t.title,59,1114,82)
    text(lapTime(r.time),57,1260,125,yellow,'Race,Arial,sans-serif')
    text(medals[r.rank]+(r.record?'　个人最佳':''),738,1254,46,yellow)
    text(Math.round(r.car.distance)+' 米　　最高时速 '+(r.car.peak*3.6).toFixed(1)+' km/h　　腾空 '+r.car.jumps+' 次　　复位 '+r.resets+' 次',63,1383,36)
    const {pts,cx,cz,w:dx,h:dz}=routePlan(t),k=Math.min(380/dx,158/dz)
    c.beginPath();for(const p of pts)c.lineTo(950+(p.x-cx)*k,1069+(p.z-cz)*k)
    c.lineWidth=13;c.lineJoin='round';c.lineCap='round';c.strokeStyle=mint;c.stroke()
    c.beginPath();c.arc(950+(pts[0].x-cx)*k,1069+(pts[0].z-cz)*k,16,0,Math.PI*2)
    c.fillStyle=yellow;c.fill()
    download(d.toDataURL('image/jpeg',.948),'求是之城-'+t.title+'-'+r.time.toFixed(2)+'秒.jpg')
  }
}
