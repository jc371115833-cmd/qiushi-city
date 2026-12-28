import {clamp,type V3} from '../../math'
import {gallery as g,galleryPosts,works as f,worksBase} from './instrumentWorks'
import type {Campus} from '../campus'

// The external stair is visible in the university photo. Exact dimensions
// and the walkable return to both balconies are a gameplay interpretation.
export const turn={outside:-4.046,mid:-2.023,start:-.192,end:-3.611,back:-5.627,count:11,slab:.187}
const t=turn
export const worksRiser=g.rise/(2*t.count)
export const worksTread=(t.start-t.end)/t.count
export const worksDeck=(level:number)=>g.first+g.rise*level
export const worksRail=1.068
export const worksTreads=Array.from({length:2*t.count},(_,i)=>{
  const up=i<t.count
  const a=up?t.outside:t.mid,b=up?t.mid:0
  const d=up?t.start-(i+.5)*worksTread:t.end+(i+.5-t.count)*worksTread
  return {a,b,d,y:(i+1)*worksRiser}
})
export function onGallery(x:number,z:number){
  if(x< -222||x> -195||z< -96||z> -87)return false
  const {u,d}=f.toLocal(x,z)
  return u>=t.outside&&u<=f.w&&d>=(u<0?t.back:0)&&d<=g.edge
}
export const byWorksStair=(p:V3)=>onGallery(p.x,p.z)&&p.y<worksBase+worksDeck(2)+2.876

// All three landings sit on the same terrace. Use the player's current
// elevation to distinguish the two flights above one another. Include the
// last upper landing, but never create a third, invisible flight.
export function worksFloor(x:number,z:number,from:number,ceiling=false){
  if(!onGallery(x,z))return ceiling?Infinity:0
  const {u,d}=f.toLocal(x,z)
  const onSteps=u<0&&d<t.start
  const at=clamp((t.start-d)/(t.start-t.end))*t.count
  const steps=onSteps?(u<t.mid?Math.ceil(at):2*t.count-Math.floor(at)):0
  const offset=g.first+steps*worksRiser
  const last=onSteps?1:2
  if(ceiling){
    const lo=offset-t.slab
    const n=Math.max(0,Math.ceil((from-.003-lo)/g.rise))
    return n<=last?lo+n*g.rise:Infinity
  }
  const n=Math.min(last,Math.floor((from+2*worksRiser+.01-offset)/g.rise))
  return n<0?0:offset+n*g.rise
}

// The orbiting boom samples a point every 29 cm. Include the tread nose
// and the steel bearer beneath it, even when looking downhill from a turn.
export function blocksWorksLens(x:number,z:number,y:number){
  if(!onGallery(x,z))return false
  const local=y-worksBase,level=worksFloor(x,z,local+.179)
  return level>0&&local-level<.391
}

export function worksStairSolids(w:Campus){
  const box=(a:number,b:number,c:number,d:number,low:number,high:number,tag:string,min=0)=>
    w.solid(f.box(a,b,c,d),high,tag,low,min,worksBase)
  const top=worksDeck(2)+worksRail
  box(t.outside-.056,t.outside+.05,t.back,g.edge,-1,top,'外楼梯护栏')
  box(t.outside,.001,t.back-.066,t.back+.061,-1,worksDeck(1.5)+worksRail,'折返平台护栏')
  box(t.mid-.055,t.mid+.055,t.end+.019,t.start-.02,-1,worksDeck(2)+.612,'楼梯扶手')
  // Closed skirting below the first flight keeps the legs of the player
  // and the orbiting camera out of the narrow wedge under the stair.
  box(t.outside,0,t.back,t.end,-1,worksDeck(.5)-2*worksRiser,'折返平台')
  box(t.mid,0,t.end,t.start,-1,worksDeck(.5),'外楼梯底座')
  box(t.outside,0,g.edge-.058,g.edge+.042,-1,top,'楼梯护栏')
  box(t.outside,0,t.start,g.edge,-1,worksDeck(.5),'外楼梯请步行',.35)
  box(t.outside,t.mid,t.start-.054,t.start+.052,worksDeck(2)-t.slab,top,'楼梯护栏')
  for(const u of galleryPosts)box(u-.134,u+.134,g.edge-.302,g.edge-.03,-1,worksDeck(3),'廊柱')
  for(let i=1;i<=2;i++){
    const y=worksDeck(i)
    box(0,f.w,0,g.edge,y-t.slab,y,'科工楼外廊')
    box(0,f.w,g.edge-.148,g.edge,y,y+worksRail,'外廊栏杆')
    box(f.w-.113,f.w,0,g.edge,y,y+worksRail,'外廊栏杆')
  }
  box(0,f.w,0,g.edge,worksDeck(3)-t.slab,worksDeck(3),'檐廊')
}
