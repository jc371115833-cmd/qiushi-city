import * as T from 'three'
import {pi,type Art} from './art'
import {random} from './campus'
import {crossing,promenade} from './river-route'
import {waterY} from './river-surface'
import {berth,slip} from './voyage'

// The landing stages are already solid in the boat simulation. Keep the
// entire stair inside each landing's footprint, away from the open berth.
export const northSteps=slip.x-16,southSteps=berth.x+7
export function gangways(a:Art){
  for(const [x,z,side,top,run,n] of [
    [northSteps,crossing.north.z,-1,.37,4.2,9],
    [southSteps,crossing.south.z,1,promenade.y,5.35,19]
  ]){
    const low=waterY+.795,rise=(top-low)/n,tread=run/n
    for(let j=1;j<=n;j++){
      const height=j*rise
      a.box(x,low+height/2,z-side*(run-(j-.5)*tread),2,height,tread+.002,'#926644')
      a.box(x,low+height,z-side*(run-(j-.94)*tread),2.02,.021,.045,'#f1c578')
    }
    for(const u of [x-.97,x+.97]){
      for(let j=0;j<=4;j++){
        const zz=z-side*run*(1-j/4)
        a.box(u,low+(top-low)*j/4+.47,zz,.072,.96,.072,'#234949')
      }
      a.rod([u,low+.93,z-side*run],[u,top+.93,z],.095,'#d7bb80')
    }
  }
}

export function embankment(a:Art,canopy:T.MeshLambertMaterial){
  const rand=random(227)
  const {start,end,y,z}=promenade
  const bank=crossing.south.z
  const span=end-start+8,centre=(start+end)/2
  a.box(centre,y-.17,z,span,.28,5.23,'#ccb596',a.stone)
  for(const s of [-1,1]){
    a.box(centre,y-.024,z+s*.638,span,.048,1.27,s>0?'#699f7f':'#3e95ab')
    a.box(centre,y+.002,z+s*1.25,span,.012,.052,'#ffeab3')
  }
  // Handrails break at the staircase. The light posts and cherry trunks
  // leave the jogging lanes and both turns clear.
  for(let x=start;x<=end;x+=8){
    for(let j=-4;j<4;j+=2){
      const u=x+j
      if(u===southSteps)continue
      a.box(u,y+.49,bank+.29,.082,1.08,.094,'#355453')
    }
    for(const h of [.41,1.03]){
      const offset=h===1.03?.108:.066
      const rail=(u:number,w:number)=>a.box(u,y+h,bank+.29,w,offset,.107,h===1.03?'#d3a674':'#4d5a57')
      if(x===southSteps){
        for(const s of [-1,1]){
          rail(x+s*2.51,2.98)
          a.box(x+s*1.04,y+.51,bank+.29,.092,1.06,.1,'#355453')
        }
      }else rail(x,8)
    }
    if(x%24===0){
      a.box(x,y+2.2,z+1.97,.114,4.4,.114,'#254448')
      a.rod([x,y+4.19,z+1.97],[x,y+4.73,z+.76],.121,'#315253')
      a.box(x,y+4.68,z+.5,.45,.119,.86,'#ffe4b2',a.lantern)
      a.box(x,y+4.78,z+.5,.49,.098,.92,'#254448')
    }
    for(const s of [-1,1]){
      const u=x+2.03*s,v=bank+7.94+rand()*1.53
      a.part('rock',u,2.66,v,6.1,1.87,3.93,s>0?'#365e38':'#466536')
      for(let j=0;j<3;j++)a.part('leaf',u,3.25,v-1.6,6.2,2.1,1,
        j===2?'#acbe63':'#75a944',canopy,pi*j/3+rand()*.34)
    }
  }
  // Crossed leaf clusters share the campus canopy's texture. Change only
  // this material's tint when the player switches between spring and fall.
  const cherry=canopy.clone()
  for(let x=start;x<=end;x+=6.4){
    const u=x+rand()-.5,v=z+3.01+rand()*.71,h=2.18+rand()*.9
    a.part('stem',u,2.08+h/2,v,.39,h,.39,'#bd9a72',a.bark)
    for(let i=0;i<4;i++){
      const angle=x+pi*.5*i
      const dx=i===3?0:2.08*Math.cos(angle),dz=i===3?0:1.69*Math.sin(angle)
      const crown=2.13+h+(i===3?2.94:1.1+rand()),size=4.45+rand()
      a.rod([u,2.05+h*.69,v],[u+dx,crown,v+dz],.197,'#b79b78',a.bark,true)
      for(let j=0;j<4;j++){
        const rot=new T.Quaternion().setFromEuler(new T.Euler(rand()*.69-.39,angle+j*pi/4,rand()-.5,'YXZ'))
        a.part('leaf',u+dx,crown,v+dz,size*1.24,size,1,j===3?'#fffadf':'#fffcfa',cherry,rot)
      }
    }
  }
  let season=''
  return (climate:string)=>{
    const tint=climate==='spring'?'#ffb4c5':climate==='fall'?'#f79b36':'#84bc53'
    if(tint!==season){
      season=tint
      cherry.color.set(tint).multiplyScalar(climate==='spring'?2.69:2.02)
    }
  }
}
