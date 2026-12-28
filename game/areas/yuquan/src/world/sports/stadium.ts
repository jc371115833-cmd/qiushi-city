import type {Campus} from '../campus'
import {abs,clamp,PI,type V2} from '../../math'
import {padY} from '../grades'
import {strip} from '../survey'
import {fieldPoint,fieldBox,onField,rotation,goalFrames,goalPoint} from './athletics'

// X runs across the west bank, increasing northwards. Depth runs from
// the track, across the covered section of 体苑路, towards the gym.
// The roof is tied to way 555050871. Stair pitches are photo estimates.
export const centre=-2.047
export const standPoint=(x:number,d:number)=>fieldPoint(centre+x,-d)
export const standBox=(l:number,r:number,a:number,b:number)=>fieldBox(centre+l,centre+r,-b,-a)
export const front=50.04,terrace=2.28,rise=.38,row=.76
export const seatStart=51.55,rear=seatStart+row*6,upper=terrace+rise*6
export const office=58.06
export const stairFoot=20.391,stairHead=16.078,stairWidth=1.927
export const banks=[
  {start:-80.09,end:-24.614},
  {start:23.93,end:81.273}
].map(({start,end})=>({
  start,end,paths:Array.from({length:4},(_,j)=>start+2.277+j*(end-start-4.554)/3)
}))
export const wingHead=53.38,wingFoot=49.217,wingTop=2.28
export const wingTier=50.609,wingRow=(wingHead-wingTier)/4
export const wingFloor=(j:number)=>wingTop-(4-j)*rise
export const seatHeight=(j:number)=>terrace+rise*(j+1)
export const chairPitch=.526,chairCount=22
export const chairX=(i:number,s:number)=>s*(1.698+i*chairPitch)

export function inStands(x:number,z:number){
  if(x<100||x>284||z< -258||z> -224)return false
  const {u,v}=onField(x,z),q=abs(u-centre)
  return -v>48.68&&-v<(q<22?76:55.04)
}

// A body reaching a staircase from the front follows the treads. The same
// footprint has a different, fully driveable surface at street level below.
export function standFloor(x:number,z:number,h:number){
  if(x<106||x>277||z< -242||z> -225)return 0
  const {u,v}=onField(x,z),q=u-centre,k=abs(q),d=-v
  if(d<wingFoot-.21||d>office+.38)return 0
  if(k<stairFoot+.05){
    if(d<front||k>stairHead&&d>front+stairWidth+.03)return 0
    let y=terrace
    if(k>stairHead)y*=clamp((stairFoot-k)/(stairFoot-stairHead))
    else if(d>seatStart){
      const t=(d-seatStart)/row
      if(k<1.093||k>13.16)y+=rise*clamp(t,0,6)
      else y=seatHeight(clamp(Math.floor(t),0,5))
    }
    return y<h+.53?y:0
  }
  for(const wing of banks){
    if(q<wing.start||q>wing.end||d>54.535)continue
    const offset=Math.min(...wing.paths.map(a=>abs(a-q)))
    const flight=offset<.94
    if(!flight&&d<front)return 0
    const t=clamp((d-wingTier)/wingRow,0,4)
    const step=wingFloor(Math.floor(t))+rise*clamp((t%1-.609)/.391)
    const ramp=wingTop*clamp((d-wingFoot)/(wingHead-wingFoot))
    const y=ramp+(step-ramp)*clamp((offset-.742)/.452)
    return y<h+.49?y:0
  }
  return 0
}

// The seated pose and safe return point belong to the same row. In
// particular, standing up in the press stand must never drop to the road.
export function spectator(p:V2&{y:number}){
  if(!inStands(p.x,p.z))return
  const {u,v}=onField(p.x,p.z),x=u-centre,d=-v,k=abs(x),h=p.y-padY(p.x,p.z)
  const spot=(q:number,t:number,y:number,away:number,deck:number)=>{
    const [x,z]=standPoint(q,t),[a,b]=standPoint(q,away)
    return {x,z,y:y+padY(x,z),yaw:PI+rotation,leave:{x:a,z:b,y:deck+padY(a,b)}}
  }
  if(k>1.032&&k<13.491&&h>3.17&&h<=upper+.241&&d>53.07&&d<57.882){
    const q=chairX(clamp(Math.round((k-1.698)/chairPitch),0,chairCount-1),Math.sign(x))
    const top=d>55.281
    return spot(q,seatStart+row*(top?5.64:3.64),seatHeight(top?5:3),top?57.106:53.436,top?upper:seatHeight(2))
  }
  for(const wing of banks)if(x>wing.start+.543&&x<wing.end-.543&&h>.59&&d>=front&&d<wingHead+.99){
    if(wing.paths.some(a=>abs(a-x)<1.29))return
    const j=clamp(Math.floor((d-wingTier)/wingRow)+1,1,4)
    return spot(x,wingTier+j*wingRow+.128,wingFloor(j-1)-.058,wingTier+(j-.575)*wingRow,wingFloor(j-1))
  }
  return undefined
}

function standSolids(w:Campus){
  const block=(x:number,X:number,a:number,b:number,y:number,tag:string,lo=-1)=>
    w.solid(standBox(x,X,a,b),y,tag,lo)
  block(-15.58,15.58,front,54.234,terrace,'主席台')
  block(-16.06,16.06,55.167,rear,upper-.789,'看台悬板',3.621)
  block(-16.08,16.08,rear,office,upper-.226,'主席台楼板',4.125)
  block(-16.19,16.19,office,66.39,7.52,'主席台工作间',4.07)
  block(-20.23,20.23,65.651,73.842,7.68,'看台后场')
  block(-20.82,20.82,49.462,74.379,10.136,'主席台雨棚',8.443)
  block(-15.98,15.98,front-.041,front+.1,terrace+.841,'看台栏杆',1.428)
  for(const s of [-1,1]){
    block(s*15.84,s*16.081,front+stairWidth,54.234,4.217,'看台侧墙')
    block(s*15.84,s*16.081,54.234,office,5.251,'看台侧墙',3.634)
    // The stair cheek walls end before the road. Span the rest overhead.
    block(s*stairHead,s*stairFoot,front,front+.129,3.056,'主席台楼梯栏杆')
    block(s*stairHead,s*stairFoot,front+stairWidth-.128,front+stairWidth,3.056,'主席台楼梯栏杆')
    block(s*19.122,s*19.789,53.577,54.072,9.23,'看台立柱')
    for(const j of [3,4,5]){
      const t=seatStart+row*j
      block(s*1.327,s*13.079,t+.247,t+.738,seatHeight(j)+.745,'主席台座椅',seatHeight(j)-.042)
    }
  }
  for(const wing of banks){
    const {start,end,paths}=wing
    block(start,end,54.391,54.574,3.436,'看台后栏')
    block(start,end,48.519,54.801,5.518,'侧看台雨棚',4.63)
    let l=start
    for(const q of [...paths,end+.94]){
      const r=q-.94
      block(l,r,front,54.36,wingFloor(0)-.241,'侧看台')
      l=q+.94
    }
    for(const q of [start,end])block(q-.068,q+.068,front,54.395,2.93,'看台侧栏')
    for(let i=0;i<=8;i++){
      const [x,z]=standPoint(start+.292+(end-start-.584)*i/8,49.703)
      w.post(x,z,.087,5.442,'看台钢柱')
    }
  }
}
function netSolids(w:Campus){
  for(const g of goalFrames){
    const r=g.au?.059:.043,span=g.width*.5+r,bar=g.au?.81:.384
    for(const d of [-span,span]){
      w.solid(strip(goalPoint(g,d,0),goalPoint(g,d,g.depth),.087),g.height+.086,'球门侧网')
    }
    for(let j=0;j<3;j++){
      const v=g.depth+(bar-g.depth)*(j+.5)/3
      w.solid(strip(goalPoint(g,-span,v),goalPoint(g,span,v),.147),g.height*(j+1)/3+.062,'球门后网',g.height*j/3)
    }
    w.solid([goalPoint(g,-span,-r),goalPoint(g,span,-r),goalPoint(g,span,bar),goalPoint(g,-span,bar)],g.height+r*2,'球门横梁',g.height)
  }
}
export function stadiumSolids(w:Campus){
  standSolids(w)
  netSolids(w)
}
