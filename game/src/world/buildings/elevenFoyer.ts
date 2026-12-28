import {boxOf,heading,type Point,type V3} from '../../math'
import type {Campus} from '../campus'
import type {GateEntry} from './gateHalls'

// Photo-guided public foyer only. The glass bays, aisle, screen and planter
// footprints are shared by the indoor map, actor collision and the renderer.
export function elevenFoyer(entry:GateEntry){
  const {f,m,top,datum,half}=entry
  const l=m-6.32,r=m+6.32,back=-9.32,ceiling=top+3.25
  const span=(half-.92)*2/3,glass=1.5*span,gap=span/2-.048,lintel=top+2.277
  const room=f.box(l,r,back,0),bounds=boxOf(room)
  const screen={a:m+2.368,b:r,start:-3.647,end:-7.74,h:2.57}
  const piers=[m-2.763,m+2.763].map(u=>({u,d:-2.941,r:.257}))
  const plants=[
    {u:m-2.854,d:-3.706,size:1.05},{u:m-3.748,d:-3.773,size:.69},
    {u:m+2.887,d:-2.121,size:.917},{u:m+1.758,d:-6.915,size:.982}
  ]
  const bench={u:l+.454,d:-4.641,w:.719,length:2.705}
  const exhibit={u:m-.354,d:back+.086}
  const display=f.spot(exhibit.u,exhibit.d)
  const arrival=f.spot(m,10.36),exit={...arrival,yaw:heading(entry.door,arrival)}
  function contains(x:number,z:number,margin=0){
    if(x<bounds.x1-margin||x>bounds.x2+margin||z<bounds.z1-margin||z>bounds.z2+margin)return false
    const {u,d}=f.toLocal(x,z)
    return d<=margin&&d>=back-margin&&u>=l-margin&&u<=r+margin
  }
  const inside=(p:V3,margin=0)=>p.y<datum+ceiling&&contains(p.x,p.z,margin)
  function seat(p:V3){
    if(!inside(p)||Math.abs(p.y-datum-top)>.373)return
    const {u,d}=f.toLocal(p.x,p.z)
    const pitch=bench.length/3,index=Math.round((d-bench.d)/pitch)
    if(Math.abs(index)>1||Math.abs(u-bench.u)>1.751)return
    const z=bench.d+index*pitch,y=datum+top
    const chair=f.spot(bench.u+.071,z),leave={...f.spot(bench.u+1.19,z),y}
    return {...chair,y,yaw:heading(chair,leave),leave}
  }
  function solids(w:Campus,p:Point[],h:number){
    // Walk the spine in its original winding. Only the courtyard wall gets
    // an inward notch at ground level. The floors above keep the whole roof.
    const shell=p.flatMap(pt=>pt===f.b?[pt,f.pt(r,0),f.pt(r,back),f.pt(l,back),f.pt(l,0)]:[pt])
    w.solid(shell,h,'楼宇')
    w.solid(room,h,'门厅楼板',ceiling,0,datum)
    const box=(a:number,b:number,d:number,e:number,y:number,tag:string,bottom=-1,minRadius=0)=>
      w.solid(f.box(a,b,d,e),y,tag,bottom,minRadius,datum)
    box(l,m-gap,-.175,.224,ceiling,'门厅玻璃')
    box(m+gap,r,-.175,.224,ceiling,'门厅玻璃')
    box(m-gap,m+gap,-.14,.313,ceiling,'门楣',lintel)
    box(m-gap,m+gap,-.14,.313,lintel,'教十一内请步行',-1,.367)
    box(screen.a,screen.b,screen.end,screen.start,top+screen.h,'门厅隔断')
    box(bench.u-bench.w/2,bench.u+bench.w/2,bench.d-bench.length/2,bench.d+bench.length/2,top+.926,'等候椅')
    for(const {u,d,r} of piers)box(u-r,u+r,d-r,d+r,ceiling,'大厅立柱')
    for(const {u,d,size} of plants){
      const radius=size*.271
      box(u-radius,u+radius,d-radius,d+radius,top+.726*size,'门厅花盆')
    }
  }
  return {f,m,l,r,back,ceiling,span,glass,gap,lintel,screen,piers,plants,bench,exhibit,display,exit,top,datum,contains,inside,seat,solids}
}
