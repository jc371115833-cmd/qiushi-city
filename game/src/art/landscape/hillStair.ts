import {outerSteps as s,lift,stepHeight,towerTop} from '../../world/buildings/hillHalls'
import {type Zone,ledStrip} from '../retail/shopfront'
import type {Front} from '../core/front'
import {lerp} from '../../math'

const concrete='#b09e93',caps='#d2cac1',side='#876c63',rail='#544f4b'
// Successive landings are at half-storey offsets. Keep the underside a
// continuous concrete slab and the top divided into individual nosings.
export function fireStairs(f:Front,k:Zone){
  const {a,b,c,d,back,mid,front,count,levels}=s
  const out=(mid+front)*.5,inside=(back+mid)*.5
  f.box(k.wall,(a+d)/2,towerTop*.5,.052,d-a,towerTop,.452,'#b79d93',3.03)
  for(let j=0;j<=levels;j++){
    const y=j*lift
    const pad=(l:number,r:number,h:number)=>{
      f.box(k.g,(l+r)/2,h-.108,(front+back)/2,r-l,.211,front-back+.142,concrete)
      f.box(k.finish,(l+r)/2,h-.027,(front+back)/2,r-l,.048,front-back,caps)
      if(h>.1){
        f.box(k.wall,(l+r)/2,h+.335,front,r-l,.997,.16,side,3.196)
        f.box(k.finish,(l+r)/2,h+.851,front,r-l,.049,.193,'#b2917b')
        f.box(k.steel,(l+r)/2,h+.987,front,r-l,.054,.062,rail)
        for(const x of [l+.06,r-.06])f.box(k.metal,x,h+.901,front,.037,.176,.04,rail)
      }
    }
    pad(c,d,y)
    if(j===levels)break
    pad(a,b,y+lift/2)
    for(const [u,t] of [[a,y+lift/2],[d,y]]){
      f.box(k.wall,u,t+.452,(front+back)/2,.126,1.081,front-back,side,3.41)
      f.box(k.finish,u,t+1.023,(front+back)/2,.164,.057,front-back,caps)
    }
    // Fire doors and the inset landing number are also visible at night.
    const right=(c+d)/2
    f.face(k.g,right,y+1.214,back+.041,1.314,2.433,'#403d3e')
    f.box(k.finish,right,y+1.183,back+.074,1.223,2.339,.051,'#74625b')
    f.box(k.finish,right,y+1.675,back+.103,.574,.531,.018,'#293938')
    f.box(k.metal,right+.427,y+1.174,back+.167,.183,.041,.065,'#c5c7bf')
    ledStrip(f,k,right,y+2.847,back+.218,.78,.186)
    const sign=f.panel(k.signs,right,y+1.709,back+.121,.502,.447,(j+1)+'F',{width:112,color:'#fff9eb'})
    sign.userData.reach=26
    for(let lane=0;lane<2;lane++){
      const h=y+lift*lane/2,z=lane?inside:out,q=lane?b:c,r=lane?c:b
      const y1=h+lift*.5
      const band=(z:number,hh:number,u:number)=>f.at(u,hh,z)
      const p=z-.934,v=z+.934
      const l1=band(p,h-.119,q),l2=band(v,h-.119,q),t1=band(p,y1-.119,r),t2=band(v,y1-.119,r)
      if(lane)k.g.quad(l1,t1,t2,l2,side)
      else k.g.quad(l2,t2,t1,l1,side)
      const parts=(z:number,h1:number,h2:number,u:number,t:number)=>k.g.quad(f.at(u,h1-.135,z),f.at(t,h2-.135,z),f.at(t,h2+.115,z),f.at(u,h1+.115,z),side)
      if(lane)parts(v,h,y1,q,r)
      else parts(v,y1,h,r,q)
      const face=lane?back+.13:front
      for(const depth of [face,mid-(lane?.043:-.043)]){
        f.line(k.g,[q,h+.983,depth],[r,y1+.983,depth],.044,rail)
        f.line(k.finish,[q,h+.813,depth],[r,y1+.813,depth],.027,'#776e65',5)
        f.line(k.g,[q,h+.208,depth],[r,y1+.208,depth],.034,rail,4)
        for(let i=0;i<=count;i++){
          const t=i/count,w=lerp(q,r,t),v=lerp(h,y1,t)
          f.box(k.finish,w,v+.539,depth,.035,.912,.038,rail)
        }
      }
      for(let i=0;i<count;i++){
        const u=lerp(q,r,(i+.5)/count),step=h+(i+1)*stepHeight,run=(c-b)/count
        f.box(k.g,u,step-.126,z,run+.003,.243,1.84,'#ae9d90')
        f.box(k.finish,u,step-.024,z,run+.024,.042,1.861,caps)
        f.box(k.little,u+(lane?-1:1)*(run*.5-.032),step-.001,z,.043,.006,1.818,'#695c53')
      }
    }
  }
  for(const x of [a+.077,d-.087]){
    for(const z of [front,back+.123]){
      f.box(k.wall,x,towerTop/2,z,.251,towerTop,.243,'#b8a191',3.215)
    }
  }
  f.box(k.wall,a,towerTop-lift*.239,(front+back)/2,.239,lift*.516,front-back,'#a18477',3.373)
  f.box(k.g,d+1.925,towerTop-.105,.701,4.71,.207,2.822,concrete)
  f.box(k.wall,d+2.14,towerTop+.415,mid+.027,4.28,.941,.18,'#ac9387',3.41)
  f.box(k.g,d+2.136,towerTop+.941,mid+.036,4.299,.121,.251,caps)
  f.box(k.finish,d,towerTop+.479,3.113,.13,.923,1.918,concrete)
  f.box(k.wall,(b+c)/2,.932,inside,c-b,1.864,1.839,'#a68776',3.16)
}
