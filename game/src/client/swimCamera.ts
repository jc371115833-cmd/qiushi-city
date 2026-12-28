import type {PerspectiveCamera} from 'three'
import type {SwimMeet} from '../activities/sports/swim'
import {waterY,longPool} from '../world/sports/swimming'
import {padY} from '../world/grades'
import {lerp,smooth} from '../math'

// Camera and actors use the same race axis. The practice room starts 2.165 m
// behind the touchpad. Keep the boom inside it and below the barrel roof.
export function swimShot(c:PerspectiveCamera,r:SwimMeet){
  const b=r.pool,h=padY(b.x,b.z)+waterY,phone=c.aspect<1
  const at=(x:number,z:number)=>b.spot(b.length-z,b.lane(3)+x)
  const shot=(x:number,y:number,z:number,tx:number,ty:number,tz:number,fov:number)=>{
    const p=at(x,z),q=at(tx,tz)
    c.position.set(p.x,h+y,p.z);c.lookAt(q.x,h+ty,q.z)
    c.fov=fov;c.updateProjectionMatrix();c.updateMatrixWorld(true)
  }
  const d=r.distance,block=b===longPool
  if(r.free){
    const f=r.free,x=f.x-b.lane(3),z=f.z
    const dx=Math.sin(f.angle),dz=-Math.cos(f.angle)
    const clip=(p:number,s:number,lo:number,hi:number)=>Math.abs(s)<.001?Infinity:((s<0?lo:hi)-p)/s
    const back=Math.min(r.sideView?1.143:3.375,clip(f.x,dx,-10.53,10.53),clip(z,dz,-1.822,b.length+2.017))
    const high=r.sideView?3.581:1.656+(3.375-back)*.431
    shot(x+back*dx,high,z+back*dz,x-.128*dx,-.15,z-.128*dz,phone?69:57)
  }else if(r.phase==='select'){
    const shift=phone?0:Math.min(1,c.aspect*.44)
    const eye=block?1.25:.15
    shot(-1.217,eye+.23,2.138,-shift,eye-(phone?.514:.139),.274,phone?67:42)
  }else if(r.end){
    const shift=phone?0:Math.min(1,c.aspect*.422)
    shot(1.458,.638,d-2.468,shift,phone?-.345:.144,d-.657,phone?66:39)
  }else if(r.sideView){
    const focus=d-(d>2?1:.5*d)
    shot(3.566,1.954,focus-.445,0,block?1.181*(1-smooth(r.elapsed/.73)):-.064,focus+.216,phone?73:46)
  }else{
    const glide=block?1-smooth(r.elapsed/.878):0
    const launch=block?1-smooth((r.elapsed-.415)/.873):0
    const start=block?-3.362:-1.921
    const ahead=lerp(0,1.023,smooth(d/3))
    shot(.267+launch*.642,1.798+.533*glide,Math.max(start,d-4.162),
      0,-.193+1.19*glide,d+.127-ahead,phone?68:53+r.flow*3.4)
  }
}
