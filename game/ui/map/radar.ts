import {bg,label,miniNorth,paper} from './render'
import type {Position} from './projection'

// The 190-unit circular radar is independent of the pixel ratio. Open up
// gradually at speed, so crossing a threshold never jumps the map.
export function radarScale(speed:number,aerial=false,pursuit=false){
  if(aerial)return .48
  const v=Math.abs(speed)
  if(pursuit)return Math.max(1.312,Math.min(2.26,2.36-v*.039))
  return 1.07-.354*Math.max(0,Math.min(1,(v-8)/10))
}

type Name=Position&{name:string}
type Point=[number,number]
export function radarView(c:CanvasRenderingContext2D,center:Position,yaw:number,north:number,k:number){
  c.setTransform(c.canvas.width/190,0,0,c.canvas.height/190,0,0)
  c.fillStyle=bg;c.fillRect(0,0,190,190)
  c.save();c.translate(95,95);c.rotate(-yaw)
  const pt=(v:Position):Point=>[(v.x-center.x)*k,(v.z-center.z)*k]
  return {
    pt,
    finish(){
      c.restore()
      miniNorth(c,north-yaw)
    }
  }
}

// Names stay upright as the terrain rotates. Avoid the centre arrow, the
// route destination, the compass and clipping long text on the round rim.
export function radarNames(c:CanvasRenderingContext2D,pt:(v:Position)=>Point,yaw:number,names:Name[],target?:Position){
  const used=[{x:0,y:0,w:14}]
  if(target){
    const [x,y]=pt(target)
    if(Math.hypot(x,y)<87)used.push({x:x*Math.cos(yaw)+y*Math.sin(yaw),y:y*Math.cos(yaw)-x*Math.sin(yaw),w:10})
  }
  const cos=Math.cos(yaw),sin=Math.sin(yaw)
  for(const b of names){
    const [u,v]=pt(b)
    if(Math.abs(u)>73||Math.abs(v)>73)continue
    const x=u*cos+v*sin,y=v*cos-u*sin
    const w=Math.min(b.name.length,7)*4.65
    if(Math.hypot(Math.abs(x)+w,Math.abs(y)+5)>76)continue
    if(used.some(t=>Math.abs(x-t.x)<w+t.w+2&&Math.abs(y-t.y)<14))continue
    used.push({x,y,w})
    c.save();c.translate(u,v);c.rotate(yaw)
    label(c,b.name.length>7?b.name.slice(0,6)+'…':b.name,0,0,paper,9)
    c.restore()
  }
}
