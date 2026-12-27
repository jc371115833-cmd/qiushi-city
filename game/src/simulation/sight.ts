import type {Campus,Block,Pillar} from '../world/campus'
import {padY} from '../world/grades'
import {groundY} from '../world/relief'
import {abs,clamp,cos,dist,heading,inPoly,lerp,max,min,move,sin,wrap,type V2,type V3} from '../math'

export const reachHalfAngle=1.013,peripheral=6.54
export type Watch=V2&{yaw:number,range:number}
type Bounds=Pick<Block,'x1'|'x2'|'z1'|'z2'>
const crossed=new Set<Block|Pillar>()
// Traverse cells within the already padded wall grid. Intersect every
// vertical side analytically so even narrow gate posts and fences occlude.
// A sightline is not a driving route: it can pass over a seat, under a
// portico, or go through an opening too narrow for a patrol cart.
export function traceSight(w:Campus,a:V3,b:V3){
  const dx=b.x-a.x,dz=b.z-a.z,dy=b.y-a.y,len=dist(a,b)
  if(len<.01)return 0
  const x1=min(a.x,b.x),x2=max(a.x,b.x),z1=min(a.z,b.z),z2=max(a.z,b.z)
  let stop=1
  const broad=(s:Bounds)=>s.x2>=x1&&s.z2>=z1&&s.x1<=x2&&s.z1<=z2
  const at=(s:Block,t:number)=>{
    const q=a.y+dy*t-(s.datum??padY(a.x+dx*t,a.z+dz*t))
    return q>s.bottom&&q<s.h
  }
  const steps=Math.max(1,Math.ceil(len/7.93))
  crossed.clear()
  for(let j=0;j<steps;j++){
    const f=(j+.5)/steps,x=a.x+dx*f,z=a.z+dz*f
    if(f-.5/steps>stop)break
    for(const s of w.walls.at(x,z)){
      if(s.minRadius||s.h<.526||!broad(s)||crossed.has(s))continue
      crossed.add(s)
      const p=s.p
      let lo=Infinity,hi=-Infinity
      for(let i=0,k=p.length-1;i<p.length;k=i++){
        const e=p[k],v=p[i],u=v[0]-e[0],r=v[1]-e[1]
        const det=dx*r-dz*u
        if(abs(det)<1e-10)continue
        const ex=e[0]-a.x,ez=e[1]-a.z
        const along=(ex*dz-ez*dx)/det
        if(along<0||along>1)continue
        const t=(ex*r-ez*u)/det
        if(t<0||t>1)continue
        if(t<stop&&at(s,t))stop=t
        lo=min(lo,t);hi=max(hi,t)
      }
      // Endpoints may be underneath a large roof without crossing its
      // horizontal footprint. Look for its soffit along an ascending ray.
      if(abs(dy)<.1||s.bottom<0)continue
      if(inPoly(a.x,a.z,p))lo=0
      if(inPoly(b.x,b.z,p))hi=1
      if(hi>lo&&lo<stop){
        const h=dy>0?s.bottom:s.h
        const t=(h+(s.datum??padY(a.x+dx*lo,a.z+dz*lo))-a.y)/dy
        if(t>=lo&&t<=hi&&t<stop&&inPoly(a.x+dx*t,a.z+dz*t,p))stop=t
      }
    }
    for(const s of w.circles.at(x,z)){
      if(s.r<.175||crossed.has(s))continue
      crossed.add(s)
      const ex=s.x-a.x,ez=s.z-a.z
      const side=abs(ex*dz-ez*dx)/len
      if(side>=s.r)continue
      const t=((ex*dx+ez*dz)/len-Math.sqrt(s.r*s.r-side*side))/len
      if(t>0&&t<stop&&a.y+dy*t<s.h)stop=t
    }
  }
  // The bench above the library rises fast enough to hide a rider even
  // without a wall. Only sample up to the first solid.
  for(let m=1.564;m<stop*len;m+=1.564){
    const f=m/len
    if(groundY(a.x+dx*f,a.z+dz*f)>lerp(a.y,b.y,f)-.053){stop=f;break}
  }
  return len*stop
}
export const driverEye=(v:V2):V3=>({x:v.x,z:v.z,y:groundY(v.x,v.z)+1.581})
export function spotted(w:Campus,car:Watch,p:V3){
  const d=dist(car,p)
  if(d>car.range||p.y-groundY(p.x,p.z)>4.3||d>peripheral&&abs(wrap(heading(car,p)-car.yaw))>reachHalfAngle)return false
  const eye=driverEye(car),body={x:p.x,y:p.y+1.14,z:p.z}
  return traceSight(w,eye,body)>=d-.035
}
// Map approximation at standing height, using the same walls as detection.
export function visionFan(w:Campus,t:Watch){
  const a=driverEye(t),edges:V2[]=[]
  // End the long beams with a short rear arc. This shows why driving
  // within touching distance behind the cart can still give you away.
  for(let i=0;i<=30;i++){
    const front=i<=18
    const yaw=t.yaw+(front?reachHalfAngle*(i/9-1):reachHalfAngle+(Math.PI-reachHalfAngle)*2*(i-19)/11)
    const range=front?t.range:peripheral
    const p=move(t,yaw,range)
    const reach=clamp(traceSight(w,a,{...p,y:groundY(p.x,p.z)+1.14}),0,range)
    edges.push({x:t.x+sin(yaw)*reach,z:t.z-cos(yaw)*reach})
  }
  return edges
}
