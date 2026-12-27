import * as T from 'three'
import {gameLights,miniPitches,northPitch,tennis,dormPads,courtOutline} from '../../world/sports/sportSites'
import {Geo,Batch,type P3} from '../core/mesh'
import {cos,sin,TAU,eachEdge,type Point} from '../../math'
import {sites} from '../../world/survey'
import type {Surfaces} from '../core/surfaces'
const white='#e9e9da'
export function additionalCourts(g:Geo,marks:Geo,paint:Geo){
  for(const pitch of [...miniPitches,northPitch]){
    const {w,d,at}=pitch,full=pitch===northPitch
    const rect=(u:number,v:number,a:number,b:number)=>[at(u,v),at(a,v),at(a,b),at(u,b)]
    const stripe=(a:Point,b:Point)=>marks.stripe(a,b,.122,.078,white,1,.014)
    for(let j=0;j<10;j++)g.floor(rect(-w/2,-d/2+j*d/10,w/2,-d/2+(j+1)*d/10),.049,j%2?'#528552':'#447747',3.25)
    eachEdge(rect(-w/2,-d/2,w/2,d/2),stripe,true)
    stripe(at(-w/2,0),at(w/2,0))
    const v=full?6.93:3
    for(let i=0;i<48;i++){
      const a=(i:number)=>at(v*cos(i*TAU/48),v*sin(i*TAU/48))
      stripe(a(i),a(i+1))
    }
    for(const k of [-1,1]){
      const s=full?15.76:5.3
      eachEdge(rect(-s,k*d/2,s,k*(d/2-(full?12:5.83))),stripe,true)
      if(full)eachEdge(rect(-7,k*d/2,7,k*(d/2-4.63)),stripe,true)
      const [x,z]=at(0,k*(d/2-(full?9.21:5.92)))
      marks.disk(x,.081,z,.14,white)
    }
  }
  // The school track is beyond the university wall.
  const oval=sites.adjacentField.p
  g.floor(sites.adjacentTrack.p,.049,'#ae624b',3.2)
  paint.floor(oval,.061,'#437b51',3)
  for(let i=0;i<4;i++){
    const edge:Point[]=oval.map(([x,z])=>[688.4+(x-688.4)*(1+i*.035),-103+(z+103)*(1+i*.09)])
    eachEdge(edge,(a,b)=>marks.stripe(a,b,.072,.076,white,2,.05),true)
  }
  for(const p of dormPads){
    g.floor(courtOutline(p),.049,'#567c78',3.1)
    eachEdge(courtOutline(p),(a,b)=>marks.stripe(a,b,.084,.075,white,1,.02),true)
    marks.stripe(p.at(-p.w*.5,0),p.at(p.w*.5,0),.09,.074,white)
  }
  for(const {w,d,at} of tennis){
    const outline=[at(-w/2,-d/2),at(w/2,-d/2),at(w/2,d/2),at(-w/2,d/2)]
    const stripe=(a:Point,b:Point)=>marks.stripe(a,b,.079,.078,white,1,.014)
    g.floor(outline,.048,'#496975',2.6)
    eachEdge(outline,stripe,true)
    stripe(at(0,-6.4),at(0,6.4))
    for(const k of [-1,1]){
      stripe(at(k*4.115,-d/2),at(k*4.115,d/2))
      stripe(at(-4.115,k*6.4),at(4.115,k*6.4))
    }
  }
}
export function matchEquipment(root:T.Group,s:Surfaces,mat:T.Material){
  const parts=new Batch(),g=parts.get(s.metal),net=parts.get(mat)
  for(const pitch of [...miniPitches,northPitch]){
    const {at,d}=pitch,full=pitch===northPitch
    const v=full?3.66:1.5,h=full?2.44:2.05
    for(const k of [-1,1]){
      const spot=(x:number,y:number,depth:number):P3=>{
        const [u,z]=at(x,(d/2+depth)*k)
        return [u,y+.039,z]
      }
      for(const sign of [-1,1]){
        const x=v*sign
        g.rod(spot(x,0,0),spot(x,h,0),.055,.055,white,7)
        g.rod(spot(x,.082,0),spot(x,.082,1.27),.038,.038,white,7)
        g.rod(spot(x,.082,1.27),spot(x,h,.58),.037,.037,white,7)
        g.rod(spot(x,h,0),spot(x,h,.58),.034,.034,white)
        net.quad(spot(x,.08,0),spot(x,.08,1.27),spot(x,h,.58),spot(x,h,0),white)
      }
      g.rod(spot(-v,h,0),spot(v,h,0),.053,.053,white)
      net.quad(spot(-v,.08,1.27),spot(v,.08,1.27),spot(v,h,.58),spot(-v,h,.58),white)
      net.quad(spot(-v,h,.58),spot(v,h,.58),spot(v,h,0),spot(-v,h,0),white)
    }
  }
  const light=parts.get(s.windowLight)
  for(const [x,z,h,yaw] of gameLights){
    const st='#818f89',dx=cos(yaw),dz=-sin(yaw)
    g.pole(x,.035,z,.156,.107,h-.28,st,7)
    g.pole(x,.043,z,.205,.205,.26,'#6f7c76',8)
    g.box(x,h-.34,z,1.74,.082,.09,st,yaw)
    for(const u of [-.5,.5]){
      const a=x+dx*u,b=z+dz*u
      g.box(a,h,b,.79,.635,.178,'#545d5c',yaw)
      light.box(a-dz*.103,h,b+dx*.103,.692,.534,.038,'#eaf7ff',yaw)
      for(const sgn of [-1,1])g.box(a-dz*.126,h+.097*sgn,b+dx*.126,.695,.021,.028,st,yaw)
    }
  }
  for(const {at} of tennis){
    const cord=(u:number,y:number):P3=>{const [x,z]=at(u,0);return [x,y,z]}
    for(const sign of [-1,1]){
      const [x,z]=at(6.04*sign,0)
      g.pole(x,.04,z,.083,.081,1.13,'#396353')
      g.rod(cord(0,.963),cord(6.04*sign,1.138),.046,.046,white,6)
      net.quad(cord(0,.051),cord(6.04*sign,.051),cord(6.04*sign,1.138),cord(0,.963),'#384543')
    }
  }
  parts.split(root,83)
}
