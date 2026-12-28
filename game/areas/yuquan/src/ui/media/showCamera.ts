import {hallPos,baseY} from '../../world/buildings/theatre'
import type {Encore} from '../../activities/concert/encore'
import type {PerspectiveCamera} from 'three'
import {cos,sin,clamp,smooth} from '../../math'

export function cameraForGig(c:PerspectiveCamera,r:Encore,waiting:number){
  const t=r.time,portrait=c.aspect<.983,slim=c.aspect<.635
  const shot=(x:number,h:number,d:number,u:number,y:number,at:number,angle:number,phone:number)=>{
    const pos=hallPos(x,d),target=hallPos(u,at)
    c.position.set(pos.x,baseY+h,pos.z)
    c.lookAt(target.x,baseY+y,target.z)
    c.fov=portrait?phone:angle+clamp((1.47-c.aspect)*9,0,7)
    c.updateProjectionMatrix()
  }
  const band=(phase:number)=>{
    const x=sin(phase)*1.301-.539
    if(portrait)shot(x*.47,2.821,slim?49.071:50.338,-.498,2.21,57.721,31,slim?58:52)
    else shot(x,2.673,51.312,-.379,2.072,57.451,34.827,54)
  }
  if(r.state==='ready'||r.state==='result'){
    const x=sin(waiting*.278)*.773
    if(portrait)shot(x,2.761,48.519,-.497,1.824,57.32,36,slim?57:49)
    else shot(x-1.433,2.71,50.25,-.392,1.923,57.734,35.74,56)
  }else if(t<4){
    const push=smooth(t*.25)
    shot(-2.417+1.583*push,5.617-2.706*push,39.562+10.393*push,-.412,3.573-1.118*push,57.492,43.1-6.62*push,58)
  }else if(t<10||t>=20&&t<24||t>=32&&t<36||t>=44&&t<48||t>=54){
    band(t*.464)
  }else if(t<16||t>=26&&t<30||t>=50&&t<54){
    shot(-.517+sin(t*.552)*.641,2.897+.113*cos(t),portrait?54.355:54.215,.561,2.657,56.876,39.24,60.3)
  }else if(t<18||t>=40&&t<44){
    shot(1.732+.532*cos(t*.768),3.493,portrait?57.022:57.741,.363,2.556,59.74,34.8,60)
  }else if(t<20||t>=30&&t<32||t>=48&&t<50){
    shot(2.033*cos(t*.891),3.786,62.342,-.033,2.296,56.951,46,69)
  }else if(t>=36&&t<40){
    shot(-3.574+sin(t*.546)*.635,2.748,55.666,-2.092,2.394,57.963,33,60)
  }else{
    shot(-3.29,2.546,46.49,.18,3.302,58.351,45,62)
  }
}
