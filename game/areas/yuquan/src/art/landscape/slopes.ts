import {planted} from '../../world/scenery/tea'
import {teaBeds} from './tea'
import {woodland} from './woodland'
import * as T from 'three'
import {benchSeam} from '../../world/grades'
import {Geo,tint,type P3,type Color} from '../core/mesh'
import type {Surfaces} from '../core/surfaces'
import {gridAltitude,finePatch,hillPatches,bankPatch,drape,interval,alongWalk,treadCount,riserHeight} from '../../world/relief'
import {strip} from '../../world/survey'
import {type Point,TAU,cos,sin,lerp,min,max,rng,clamp,boxOf} from '../../math'

function soil(x0:number,x1:number,z0:number,z1:number,step:number){
  const g=new Geo()
  const width=Math.round((x1-x0)/step)+1
  for(let z=z0;z<=z1;z+=step)for(let x=x0;x<=x1;x+=step){
    const h=gridAltitude(x,z)
    const sx=gridAltitude(x-step,z)-gridAltitude(x+step,z)
    const sz=gridAltitude(x,z-step)-gridAltitude(x,z+step)
    const len=Math.hypot(sx,2*step,sz)
    const exposure=clamp((-z-600)*.006)*clamp(h*.12)
    const hue=planted(x,z)?'#bead77':exposure>.1?'#b2e1ae':'#d8ffcc'
    const shade=1+exposure*(-.37+.087*sin(z*.16+x*.043)+.054*sin(x*.35-z*.124))
    const i=g.vert([x,h-.027,z],[sx/len,2*step/len,sz/len],tint(hue,shade),x/3.5,-z/3.5)
    if(x===x0||z===z0||(step>=3&&finePatch(x-step,z-step))||(step===3&&bankPatch(x-step,z-step)))continue
    const a=i-width-1,b=i-width,c=i,d=i-1
    g.idx.push(a,d,c,a,c,b)
  }
  return g
}
type Distance=(p:Point)=>number
function trim(poly:Point[],side:Distance){
  const result:Point[]=[]
  if(!poly.length)return result
  let a=poly[poly.length-1],u=side(a)
  for(const b of poly){
    const v=side(b)
    // Points exactly on an edge are emitted by the inside branch. A
    // second crossing at t=0 or 1 was duplicating both diagonal endpoints.
    if((u< -1e-9&&v>1e-9)||(u>1e-9&&v< -1e-9)){
      const t=u/(u-v)
      result.push([lerp(a[0],b[0],t),lerp(a[1],b[1],t)])
    }
    if(v>= -1e-9)result.push(b)
    a=b;u=v
  }
  return result
}
// Intersect convex road pieces with the ground triangles. Large flat strips
// cut through the steeper hairpins, even if both endpoints lie on the ground.
export function imprint(g:Geo,poly:Point[],y:number,color:Color,tile:number){
  const box=boxOf(poly)
  const emit=(p:Point[])=>{
    if(p.length<3)return
    let winding=0
    for(let j=0,k=p.length-1;j<p.length;k=j++)winding+=p[k][0]*p[j][1]-p[k][1]*p[j][0]
    if(Math.abs(winding)<.000002)return
    const base=g.pos.length/3
    let up:P3=[0,1,0]
    const mid=p.reduce((s,v)=>[s[0]+v[0]/p.length,s[1]+v[1]/p.length] as Point,[0,0] as Point)
    const x=mid[0],z=mid[1]
    const u=drape(x-.18,z)-drape(x+.18,z),v=drape(x,z-.18)-drape(x,z+.18)
    const d=Math.hypot(u,.36,v)
    up=[u/d,.36/d,v/d]
    for(const [a,b] of p)g.vert([a,drape(a,b)+y,b],up,color,a/tile,-b/tile)
    for(let i=1;i<p.length-1;i++){
      const a=p[0],b=p[i],c=p[i+1]
      if(Math.abs((b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]))<1e-8)continue
      if(winding>0)g.idx.push(base,base+i+1,base+i)
      else g.idx.push(base,base+i,base+i+1)
    }
  }
  function cut(p:Point[],x:number,z:number,w:number){
    if(p.length<3)return
    const strip=trim(trim(trim(trim(p,q=>q[0]-x),q=>x+w-q[0]),q=>q[1]-z),q=>z+w-q[1])
    if(strip.length<3)return
    if(w===6&&z>=benchSeam){
      for(let u=0;u<2;u++)for(let v=0;v<2;v++)cut(strip,x+u*3,z+v*3,3)
    }else if(w===3&&bankPatch(x,z)){
      for(let u=0;u<4;u++)for(let v=0;v<4;v++)cut(strip,x+u*.75,z+v*.75,.75)
    }else if(w>=3&&finePatch(x,z)){
      for(let u=0;u<w/1.5;u++)for(let v=0;v<w/1.5;v++)cut(strip,x+u*1.5,z+v*1.5,1.5)
    }else{
      emit(trim(strip,q=>q[0]-x-(q[1]-z)))
      emit(trim(strip,q=>q[1]-z-(q[0]-x)))
    }
  }
  // Small paint strokes often fit inside a single triangle. A blanket
  // slab test also leaves level tennis courts as a few large, coplanar faces.
  if(box.w<124&&box.d<124&&box.z1>=-552){
    const h=drape(box.x1,box.z1)
    if(h===drape(box.x2,box.z2)&&h===drape(box.x1,box.z2)&&h===drape(box.x2,box.z1)){
      let flat=true
      for(let x=3*Math.floor(box.x1/3);flat&&x<=box.x2+3;x+=3)
        for(let z=3*Math.floor(box.z1/3);z<=box.z2+3;z+=3)if(gridAltitude(x,z)!==h){flat=false;break}
      if(flat){emit(poly);return}
    }
  }
  for(let x=max(-558,6*Math.floor(box.x1/6));x<min(box.x2,978);x+=6){
    const column=trim(trim(poly,q=>q[0]-x),q=>x+6-q[0])
    if(column.length<3)continue
    let lo=Infinity,hi=-Infinity
    for(const [_,z] of column){lo=min(lo,z);hi=max(hi,z)}
    for(let z=max(-1152,6*Math.floor(lo/6));z<min(hi,228);z+=6)cut(column,x,z,6)
  }
}
// Pavement, kerbs, zebra crossings, lane paint and footpaths must use
// the exact same cut. A long quad drawn between endpoints disappears
// inside a convex crest, or spans empty space above a hollow.
export class Paving extends Geo {
  override floor(p:Point[],y:number,c:Color,tile=1){
    if(p.length<3)return
    const pts=p.map(([x,z])=>new T.Vector2(x,z))
    for(const [i,j,k] of T.ShapeUtils.triangulateShape(pts,[]))
      imprint(this,[p[i],p[j],p[k]],y,c,tile)
  }
  override flat(x:number,y:number,z:number,w:number,d:number,c:Color,rot=0,tile=0){
    const a=cos(rot),b=sin(rot)
    const p=(i:number,j:number):Point=>[x+i*w*a/2+j*d*b/2,z-i*w*b/2+j*d*a/2]
    imprint(this,[p(-1,1),p(1,1),p(1,-1),p(-1,-1)],y,c,tile||1)
  }
  override disk(x:number,y:number,z:number,r:number,c:Color,n=16,tile=1,r2=r){
    const p:Point[]=[]
    for(let k=0;k<n;k++)p.push([x+r*cos(k*TAU/n),z-r2*sin(k*TAU/n)])
    imprint(this,p,y,c,tile)
  }
  override stripe(a:Point,b:Point,w:number,y:number,c:Color,tile=2,extend=0){
    const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)
    if(l<.0001)return
    imprint(this,strip([a[0]-dx*extend/l,a[1]-dz*extend/l],[b[0]+dx*extend/l,b[1]+dz*extend/l],w),y,c,tile)
  }
  override quad(a:P3,b:P3,c:P3,d:P3,color:Color){
    if(a[1]===b[1]&&b[1]===c[1]&&c[1]===d[1])
      imprint(this,[a,b,c,d].map(v=>[v[0],v[2]]),a[1],color,1)
    else super.quad(...[a,b,c,d].map(([x,y,z])=>[x,y+drape(x,z),z]) as [P3,P3,P3,P3],color)
  }
  override tri(a:P3,b:P3,c:P3,color:Color){
    imprint(this,[a,b,c].map(v=>[v[0],v[2]]),a[1],color,1)
  }
}

export function groundStrip(g:Geo,a:Point,b:Point,w:number,y:number,color:string,tile:number){
  // Segments outside the walkable area are only visible from a distance.
  if(max(a[1],b[1])< -1152||min(a[0],b[0])>969)return
  imprint(g,strip(a,b,w),y,color,tile)
}
export function groundDisk(g:Geo,x:number,z:number,r:number,y:number,color:string,tile:number){
  if(z< -1152||x>969)return
  const outline:Point[]=[]
  for(let i=0;i<14;i++)outline.push([x+r*cos(i*TAU/14),z+r*sin(i*TAU/14)])
  imprint(g,outline,y,color,tile)
}
// Adjacent strips overlap over most of the join. Fill only the exterior
// wedge swept between their normals. End caps still use the full disc.
export function groundJoin(g:Geo,a:Point,b:Point,c:Point,r:number,y:number,color:string,tile:number){
  const dx=b[0]-a[0],dz=b[1]-a[1],ex=c[0]-b[0],ez=c[1]-b[1]
  if(dx*dx+dz*dz<1e-7||ex*ex+ez*ez<1e-7)return groundDisk(g,...b,r,y,color,tile)
  const turn=Math.atan2(dx*ez-dz*ex,dx*ex+dz*ez)
  if(Math.abs(turn)<1e-6)return
  const start=Math.atan2(dz,dx)-Math.sign(turn)*Math.PI*.5
  const segments=Math.ceil(Math.abs(turn)*2.3)
  const points:Point[]=[b]
  for(let i=0;i<=segments;i++){
    const t=start+i*turn/segments
    points.push([b[0]+r*cos(t),b[1]+r*sin(t)])
  }
  if(b[1]>=-1152&&b[0]<=969)imprint(g,points,y,color,tile)
}
function staircase(group:T.Group,s:Surfaces){
  const stone=new Geo(),joints=new Geo(),rand=rng(15013)
  const rim=(i:number):[Point,Point]=>{
    const a=alongWalk((i-.67)*interval),b=alongWalk((i+.67)*interval),p=alongWalk(i*interval)
    const dx=b[0]-a[0],dz=b[1]-a[1],n=1.234/Math.hypot(dx,dz)
    return [[p[0]+dz*n,p[1]-dx*n],[p[0]-dz*n,p[1]+dx*n]]
  }
  const at=(p:Point,y:number):P3=>[p[0],y,p[1]]
  let start=rim(0)
  for(let i=0;i<treadCount;i++){
    const next=rim(i+1),a=start[0],b=start[1],c=next[1],d=next[0]
    const h=riserHeight(i)+.092,low=riserHeight(i-1)+.066
    const shade=tint(i%21<5?'#948c7f':'#aaa192',.81+rand()*.31)
    const f=i*.218
    const uv:[number,number,number,number]=[a[0]/1.89,f,a[0]/1.89+1.267,f+.217]
    stone.quad(at(a,h),at(b,h),at(c,h),at(d,h),shade,uv,[0,1,0])
    stone.quad(at(b,h),at(a,h),at(a,low),at(b,low),'#746757',[0,0,1.28,.15])
    stone.quad(at(a,h),at(d,h),at(d,h-.61),at(a,h-.61),'#776f62')
    stone.quad(at(c,h),at(b,h),at(b,h-.61),at(c,h-.61),'#776f62')
    const q=(a:Point,b:Point,t:number):P3=>[lerp(a[0],b[0],t),h+.003,lerp(a[1],b[1],t)]
    const k=i%3===1?.58:.41
    joints.quad(q(a,b,k),q(a,b,k+.006),q(d,c,k+.006),q(d,c,k),'#605749')
    joints.quad(at(a,h+.003),at(b,h+.003),q(b,c,.082),q(a,d,.082),'#bdb29d')
    start=next
  }
  const material=s.stone.clone()
  material.color.multiplyScalar(1.564)
  material.side=T.DoubleSide
  const grout=joints.sectors(s.lines,118,false,true)
  group.add(stone.sectors(material,118,true,true),grout)
  return grout
}
export function landscape(s:Surfaces){
  const group=new T.Group()
  const shell=soil(-552,960,-1152,benchSeam,6)
  const campus=soil(-552,960,benchSeam,216,3)
  const garden=soil(-42,24,-612,-567,.75)
  const soilMat=woodland(s)
  group.add(teaBeds(s),garden.mesh(s.lawn,false,true,true),campus.sectors(s.lawn,188,false,true),shell.sectors(soilMat,384,false,true))
  for(const patch of hillPatches)
    group.add(soil(...patch,1.5).sectors(patch[2]>=benchSeam?s.lawn:soilMat,148,false,true))
  group.traverse(o=>{
    if(o instanceof T.Mesh&&!o.castShadow)o.userData.pavement=true
  })
  group.userData.surveyed=true
  const grout=staircase(group,s)
  return {root:group,grout}
}
