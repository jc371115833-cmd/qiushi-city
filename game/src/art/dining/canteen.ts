import * as T from 'three'
import {Batch,Geo,canvasMap} from '../core/mesh'
import type {Visitor} from '../core/doorStrips'
import {Front} from '../core/front'
import {canteenFront} from './canteenFront'
import {dinerFinish} from './dinerFinish'
import {bistroSeats,bistroCeiling,bistroLine} from './bistro'
import {upperHall,hallTables} from './canteenHall'
import type {Surfaces} from '../core/surfaces'
import {dinePoint,tables,LEVEL,HALL,DEPTH,stair,inDiner} from '../../world/dining/dining'
import {lerp} from '../../math'

const slate='#3b4044',oak='#b17b4f',dark='#533633'
export function canteen(s:Surfaces){
  const root=new T.Group(),inside=new T.Group(),tiny=new T.Group()
  root.name='二食堂 · 麦思威与自选餐厅'
  const f=new Front(dinePoint(0,0),dinePoint(HALL,0))
  const shell=canteenFront(root,s,f),m=dinerFinish()
  const decor=new Batch(),small=new Batch()
  const inner=decor.get(m.room),wood=decor.get(m.wood),tile=decor.get(m.stone)
  const diffuse=canvasMap(128,128,c=>{
    const grad=c.createRadialGradient(64,64,0,64,64,64)
    grad.addColorStop(0,'rgba(24,8,2,.92)');grad.addColorStop(.48,'rgba(32,10,6,.52)');grad.addColorStop(1,'rgba(41,30,14,0)')
    c.fillStyle=grad;c.fillRect(0,0,128,128)
  })
  const darken=small.get(new T.MeshBasicMaterial({map:diffuse,transparent:true,depthWrite:false,opacity:.81}))
  const shadowSpot=(g:Geo,u:number,y:number,d:number,width:number,depth:number)=>{
    const [x,z]=dinePoint(u,d)
    g.flat(x,y,z,width,depth,'#ffffff',f.yaw)
  }
  const length=HALL,mid=DEPTH*.5,a=stair
  f.box(tile,length*.5,.012,-mid,length-.24,.115,DEPTH-.24,'#cfc8bb',1.212)
  for(const [u,v,d,e] of [[0,length,0,a.edge],[0,a.start,a.edge,DEPTH],[a.lip,length,a.edge,DEPTH],[a.start,a.lip,a.wall,DEPTH]]){
    f.box(wood,(u+v)/2,LEVEL-.146,-(d+e)/2,v-u,.39,e-d,'#906344',2.764)
    f.box(inner,(u+v)/2,LEVEL-.376,-(d+e)/2,v-u,.079,e-d,'#ece4d7')
  }
  for(let i=0;i<28;i++){
    const u=lerp(a.start,a.end,(i+.5)/28),h=(i+1)*LEVEL/28
    f.box(inner,u,h*.5,-15.53,.379,h,3.38,'#ae8b67')
    f.box(inner,u,h+.026,-15.53,.395,.053,3.39,'#e0c4a0')
  }
  f.box(inner,(a.end+a.lip)*.5,LEVEL/2,-15.53,a.lip-a.end,LEVEL,3.38,oak)
  for(const d of [13.83,17.22]){
    f.line(inner,[32,1,-d],[a.end,LEVEL+1,-d],.071,dark)
    f.line(inner,[32,LEVEL+1,-d],[a.lip,LEVEL+1,-d],.069,dark)
    for(let i=0;i<=14;i++){
      const u=lerp(a.start,a.lip,i/14)
      f.box(inner,u,2.926,-d,.066,5.761,.071,slate)
    }
  }
  f.box(inner,a.start,LEVEL+.61,-15.53,.13,1.141,3.45,dark)
  f.panel(inside,29.764,2.91,-11.66,2.004,.671,'二楼自选餐厅 →',{bg:'#3d574d',color:'#fff7e3',width:384})
  for(const {u,d,y} of tables)shadowSpot(darken,u,y+(y?.067:.08),d,4.099,3.023)
  bistroSeats(f,decor,small,m)
  bistroCeiling(f,decor,small,m)
  bistroLine(inside,f,decor,small,m)
  upperHall(inside,f,decor,small,m)
  hallTables(f,decor,small,m)
  decor.finish(inside,false,false)
  small.finish(tiny,false,false)
  root.add(inside,tiny)
  return {root,update(x:number,z:number,night:number,dt:number,visitor?:Visitor){
    m.night.value=night
    shell.details.visible=(x-505)**2+(z+244)**2<158**2
    if(shell.details.visible)shell.swing(dt,visitor)
    inside.visible=(x-505)**2+(z+244)**2<118**2
    tiny.visible=inside.visible&&inDiner(x,z,35)
  }}
}
