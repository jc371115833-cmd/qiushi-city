import {solidAt} from '../physics/levels.js'
import type {FlightPlayer} from './flightSuit'

type XZ={x:number,z:number}
type Position=XZ&{y:number}
type Box=XZ&{
  w:number,d:number,rot?:number,h?:number,y?:number,toppled?:boolean,vehicle?:boolean,
  b1?:boolean,roadside?:{kind:string,base:number,height:number}
}
type Entry=XZ&{rot:number,half:number,d:number,base:number,kind?:string}
type Ring=number[][]
type Footprint={points:Ring,floors?:number,name?:string,w?:number,d?:number}
type Volume={box:Box,base:number,top:number,points?:Ring,source?:Box}
type SpaceOptions={
  colliders:Box[]
  surfaceHeight:(x:number,z:number,altitude?:number)=>number
  permitted:(x:number,z:number)=>boolean
  // Some campuses include buildings and water in their pedestrian mask.
  // Their airspace is broader, but the original mask still governs landing.
  airspace?:(x:number,z:number)=>boolean
  overhangs?:(Box&{base:number,top:number})[]
  entries?:Entry[]
  data?:{boundary?:Ring,water?:Footprint[],buildings?:Footprint[]}
}

const radius=.38,head=1.77,clearance=.005
const cell=(v:number)=>Math.floor(v/16)
const key=(x:number,z:number)=>x*65536+z

// Same local axes and rounded corners as the pedestrian controller.
function overlaps(b:Box,x:number,z:number,r:number){
  const dx=x-b.x,dz=z-b.z,reach=(b.w+b.d)/2+r
  if(Math.abs(dx)>reach||Math.abs(dz)>reach)return false
  const c=Math.cos(b.rot||0),s=Math.sin(b.rot||0)
  const u=Math.max(0,Math.abs(dx*c-dz*s)-b.w/2)
  const v=Math.max(0,Math.abs(dz*c+dx*s)-b.d/2)
  return u*u+v*v<=r*r
}

function bounds(points:Ring){
  const xs=points.map(p=>p[0]),zs=points.map(p=>p[1])
  const l=Math.min(...xs),r=Math.max(...xs),t=Math.min(...zs),b=Math.max(...zs)
  return {x:(l+r)/2,z:(t+b)/2,w:r-l,d:b-t}
}

function inside(points:Ring,x:number,z:number,r:number){
  let yes=false
  for(let i=0,j=points.length-1;i<points.length;j=i++){
    const [a,b]=points[j],[c,d]=points[i]
    if((b>z)!==(d>z)&&x<a+(z-b)*(c-a)/(d-b))yes=!yes
    if(!r)continue
    const u=c-a,v=d-b
    const t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v||1)))
    if((x-a-t*u)**2+(z-b-t*v)**2<=r*r)return true
  }
  return yes
}

export function createFlightSpace({colliders,surfaceHeight,permitted,airspace,overhangs=[],entries=[],data}:SpaceOptions){
  const lakes=(data?.water??[]).map(({points})=>({points,box:bounds(points)}))
  const wet=(x:number,z:number,r=0)=>lakes.some(l=>overlaps(l.box,x,z,r)&&inside(l.points,x,z,r))
  const allowed=airspace??((x:number,z:number)=>permitted(x,z)||wet(x,z)&&(!data?.boundary||inside(data.boundary,x,z,0)))
  const groundY=(x:number,z:number)=>surfaceHeight(x,z)
  const grid=new Map<number,Volume[]>()
  const vehicles:Box[]=[]
  function add(v:Volume){
    const b=v.box,c=Math.abs(Math.cos(b.rot||0)),s=Math.abs(Math.sin(b.rot||0))
    // Each cell includes a margin for both the walker and the thinner shot ray.
    const w=(b.w*c+b.d*s)/2+1,d=(b.d*c+b.w*s)/2+1
    for(let i=cell(b.x-w);i<=cell(b.x+w);i++)for(let j=cell(b.z-d);j<=cell(b.z+d);j++){
      const k=key(i,j)
      if(!grid.has(k))grid.set(k,[])
      grid.get(k)!.push(v)
    }
  }
  for(const box of overhangs)add({box,base:box.base,top:box.top})
  for(const b of colliders){
    if(b.vehicle){vehicles.push(b);continue}
    const top=b.h??2
    add({box:b,base:-Infinity,top,source:b})
    if(b.roadside?.kind==='tree'){
      const {height,base}=b.roadside,w=height*.38
      add({box:{x:b.x,z:b.z,w,d:w},base:base+Math.min(4.35,height*.42),top,source:b})
    }
  }
  // Surveyed district buildings are hollow wall rings. Use the same storey
  // heights as district.js, keeping the actual concave outline. Campuses
  // without storey data use individual solid wings and open courtyards.
  for(const b of data?.buildings??[]){
    if(!b.floors)continue
    const name=b.name??'',box=bounds(b.points),floors=Math.max(1,Math.min(16,b.floors))
    const storey=/图书馆(?!裙)/.test(name)?4.08:!name||/宿舍|名苑|宾馆/.test(name)?3.22:3.63
    const roof=Math.max(2.1,Math.min(b.w??box.w,b.d??box.d)*.12)
    add({box,points:b.points,base:3.6,top:4.2+(floors-1)*storey+roof})
  }
  for(const e of entries){
    const s=Math.sin(e.rot),c=Math.cos(e.rot)
    const box={x:e.x-s*e.d/2,z:e.z-c*e.d/2,w:e.half*2,d:e.d,rot:e.rot}
    // A doorway opens onto a ground-floor room, never an open shaft from above.
    let top=e.base+(e.kind==='tower'?30:4.2)
    for(const b of colliders){
      if(b.vehicle||b.roadside||b.b1||!b.h||b.h<=top)continue
      if(overlaps(b,box.x,box.z,e.half+.6))top=b.h
    }
    add({box,base:e.base+3.56,top})
    if(e.half>=10){
      add({box:{x:e.x+s*1.8,z:e.z+c*1.8,w:11,d:3.6,rot:e.rot},base:e.base+3.86,top:e.base+4.55})
    }
  }

  // A high ray and a low ray at the same XZ may be on different garage levels.
  // The registered collision array must retain its identity for solidAt().
  const empty:Volume[]=[]
  function column(x:number,z:number,r:number,y:number,from=-Infinity,to=Infinity,ceiling=false){
    const solid=solidAt(colliders,{x,y,z})
    let result=ceiling?Infinity:-Infinity
    for(const v of grid.get(key(cell(x),cell(z)))??empty){
      if(v.base>to||v.top<from||v.source&&!solid(v.source)||!overlaps(v.box,x,z,r))continue
      if(v.points&&!inside(v.points,x,z,r))continue
      const top=v.source?.b1?surfaceHeight(x,z,y)+v.top:v.top
      if(top>=from)result=ceiling?Math.min(result,Math.max(from,v.base)):Math.max(result,top)
    }
    for(const b of vehicles){
      if(!overlaps(b,x,z,r)||!solid(b))continue
      const base=b.y??groundY(b.x,b.z),top=base+(b.h??2)
      if(top>=from&&base<=to)result=ceiling?Math.min(result,Math.max(from,base)):Math.max(result,top)
    }
    return result
  }
  function hit(x:number,z:number,r:number,y:number,height=head){
    return column(x,z,r,y,y,y+height)>-Infinity
  }
  function ceiling(x:number,z:number,from:number,to:number){
    // A basement has an independent floor beneath the street. A sunken
    // outdoor pitch has only one surface, even when that surface is below zero.
    if(surfaceHeight(x,z,from-1.6)<groundY(x,z)-.5)return from
    return column(x,z,radius,from,from,to,true)
  }
  function floor(x:number,z:number){
    const y=groundY(x,z)
    return Math.max(y,column(x,z,radius,y))
  }
  function safe(x:number,z:number){
    if(!permitted(x,z)||wet(x,z,radius))return false
    const y=groundY(x,z)
    return Number.isFinite(y)&&column(x,z,radius+.04,y)===-Infinity
  }
  let last:XZ|undefined
  let guide:Position|undefined
  function remember(p:Position){
    guide=undefined
    if(safe(p.x,p.z))last={x:p.x,z:p.z}
  }
  // Search outward from the requested landing point, then fly over the
  // intervening obstacles before descending. Never teleport to a spawn.
  function approach(p:Position,x:number,z:number){
    if(!safe(x,z))return
    const n=Math.max(1,Math.ceil(Math.hypot(x-p.x,z-p.z)/.25))
    let y=p.y,entered=false
    for(let i=0;i<=n;i++){
      const a=p.x+(x-p.x)*i/n,b=p.z+(z-p.z)*i/n
      // A restored position may be outside an updated campus boundary.
      // Permit a return path, but never cross back out after entering.
      if(allowed(a,b))entered=true
      else if(entered)return
      y=Math.max(y,floor(a,b)+.5)
    }
    return {x,y,z}
  }
  function redirect(p:Position){
    for(let d=.8;d<=160;d+=.8){
      for(let i=0;i<24;i++){
        const angle=i*Math.PI/12
        const target=approach(p,p.x+d*Math.sin(angle),p.z+d*Math.cos(angle))
        if(target)return target
      }
    }
    return last&&approach(p,last.x,last.z)
  }
  function guideVelocity(p:FlightPlayer,target:Position,dt:number){
    const dx=target.x-p.x,dz=target.z-p.z,d=Math.hypot(dx,dz)
    const climbing=p.y+.01<target.y&&d>.01
    const rate=climbing||d<=.01?0:Math.min(12/d,1/dt)
    p.vx=dx*rate;p.vz=dz*rate
    p.vy=climbing?Math.min(10,(target.y-p.y)/dt):d>.01?0:-Math.min(24,3.4+2*(p.y-groundY(p.x,p.z)))
    p.boosting=false
  }
  function move(p:FlightPlayer,dt:number,recovering=false){
    if(dt<=0)return
    // A recall cancels even an approach already started above water or a roof.
    if(recovering&&guide)guide=undefined
    if(!last&&!guide)remember(p)
    p.grounded=false
    // Cars and bicycles may have moved since the approach was selected.
    if(guide&&!safe(guide.x,guide.z))guide=redirect(p)
    if(guide)guideVelocity(p,guide,dt)
    const n=Math.max(1,Math.ceil(Math.hypot(p.vx,p.vy,p.vz)*dt/(radius*.5)))
    const step=dt/n
    const clear=(x:number,z:number)=>(allowed(x,z)||guide&&!allowed(p.x,p.z))&&floor(x,z)<=p.y
    for(let i=0;i<n;i++){
      const x=p.x+p.vx*step,z=p.z+p.vz*step
      if(clear(x,z)){p.x=x;p.z=z}
      else if(guide&&(p.vx||p.vz)){
        guide=redirect(p)
        p.vx=p.vy=p.vz=0
        break
      }
      else if(clear(p.x,z)){p.z=z;p.vx=0}
      else if(clear(x,p.z)){p.x=x;p.vz=0}
      else p.vx=p.vz=0
      const y=p.y+p.vy*step,below=floor(p.x,p.z)+clearance
      if(p.vy<=0&&y<=below){
        // Arrest a late recall just above the support without starting a
        // landing detour. Ignition must remain over the recall position.
        if(recovering){p.vy=0;break}
        if(!safe(p.x,p.z)){
          p.vx=p.vy=p.vz=0
          guide=redirect(p)
        }else{
          p.y=groundY(p.x,p.z)+clearance
          p.grounded=true;p.boosting=p.gliding=false
          p.vx=p.vy=p.vz=p.lean=p.steer=p.tilt=0
          remember(p)
        }
        break
      }
      p.y=y
    }
    p.speed=Math.hypot(p.vx,p.vz)
  }
  // A module may be switched off from a paused menu. Resolve a supported
  // landing synchronously without relying on another animation frame.
  function disarm(p:FlightPlayer){
    const point=safe(p.x,p.z)?p:redirect(p)??last
    if(!point)return false
    p.x=point.x;p.z=point.z
    p.y=groundY(p.x,p.z)+clearance
    p.grounded=true;p.gliding=p.boosting=false
    p.vx=p.vy=p.vz=p.speed=p.lean=p.steer=p.tilt=0
    guide=undefined
    remember(p)
    return true
  }
  return {groundY,hit,ceiling,move,remember,disarm,supportsSite:safe,get guiding(){return !!guide}}
}
