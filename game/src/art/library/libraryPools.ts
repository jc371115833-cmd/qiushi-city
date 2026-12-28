import * as T from 'three'
import {TAU,cos,sin,line} from '../../math'
import {works,cage,helix,towerPoles,poolLine,nozzles,poolEdges,poolPosts} from '../../world/buildings/libraryPools'
import type {Geo,P3} from '../core/mesh'

const silver='#d1d4d3',chrome='#adb2b1'
type Materials={steel:Geo,stone:Geo,base:Geo}

function unity({steel,stone,base}:Materials){
  const {x,z}=works[0],{span,r}=cage
  stone.box(x,.24,z,span-.128,.356,span-.128,'#393a3c',0,1.33)
  base.box(x,.409,z,span,.044,span,'#25272b')
  stone.box(x,cage.base-.039,z,span,.078,span,'#514e4e',0,2)

  // Truncate all 30 edges of the icosahedron. Stand one pentagon flat
  // on the five welded feet, using the same radius as the landing tests.
  const phi=(1+Math.sqrt(5))/2,centre=new T.Vector3(x,cage.y,z)
  const corners:T.Vector3[]=[],joints:T.Vector3[]=[]
  const up=new T.Vector3(0,1,0),normal=new T.Vector3(0,0,1)
  for(const a of [-1,1])for(const b of [-phi,phi]){
    corners.push(new T.Vector3(0,a,b),new T.Vector3(a,b,0),new T.Vector3(b,0,a))
  }
  for(const u of corners)for(const v of corners){
    if(Math.abs(u.distanceTo(v)-2)>.001)continue
    const pt=u.clone().lerp(v,1/3).normalize().applyAxisAngle(normal,Math.atan(1/phi))
      .applyAxisAngle(up,.41).multiplyScalar(r).add(centre)
    for(const other of joints)if(other.distanceTo(pt)<r*.44)
      steel.rod(pt.toArray(),other.toArray(),.032,.032,silver,8,false)
    joints.push(pt)
    steel.ellipsoid(pt.x,pt.y,pt.z,.078,.078,.078,'#dadfde',9,6)
    if(pt.y<cage.base+.246){
      steel.pole(pt.x,cage.base,pt.z,.058,.039,pt.y-cage.base,silver,9)
      steel.box(pt.x,cage.base+.017,pt.z,.272,.034,.282,chrome,.41)
    }
  }
}

function ascent({steel,stone,base}:Materials){
  const {x,z}=works[1],{bottom}=helix
  stone.pole(x,.077,z,helix.base,helix.base,.36,'#444549',32,1.31)
  base.pole(x,.432,z,helix.base+.032,helix.base+.032,.088,'#565358',32)
  for(const p of towerPoles){
    steel.pole(p.x,bottom,p.z,.075,.066,p.h-bottom,silver,10)
    steel.pole(p.x,bottom,p.z,.123,.112,.195,chrome,10)
    steel.pole(p.x,p.h-.036,p.z,.071,.071,.036,'#7c8384',10)
  }
  for(const i of [0,2]){
    const a=towerPoles[i],b=towerPoles[i+1]
    for(let h=bottom+.291;h<Math.min(a.h,b.h)-.32;h+=.373)
      steel.rod([a.x,h,a.z],[b.x,h,b.z],.026,.026,chrome,7,false)
  }
  // Paired rails with open space between them. Ease inwards as they climb,
  // finishing below the two tall verticals.
  function at(t:number,side:number):P3{
    const r=(1.399+Math.min(1,t*14)*.841)*(1-.586*t)
    const a=1.883-t*TAU*1.239-side*.958
    return [x+r*sin(a),bottom+11.061*t,z+r*cos(a)]
  }
  const n=96
  for(let i=0;i<=n;i++){
    for(const side of [0,1]){
      if(i<n)steel.rod(at(i/n,side),at((i+1)/n,side),.042,.042,silver,7,false)
    }
    if(i%8===0)steel.rod(at(i/n,0),at(i/n,1),.025,.025,chrome,7,false)
  }
  for(const [t,i] of [[.125,2],[.25,3],[.5,0],[.625,1],[.875,0],[1,1]]){
    const a=at(t,0),b=at(t,1),p=towerPoles[i]
    steel.rod([(a[0]+b[0])*.5,a[1],(a[2]+b[2])*.5],[p.x,a[1],p.z],.033,.033,chrome,7)
  }
}

export function libraryArt(p:Materials){
  unity(p);ascent(p)
  const {n,r}=nozzles
  for(const {x,z} of works){
    const point=(t:number):P3=>[x+r*cos(t),poolLine+.023,z+r*sin(t)]
    for(let j=0;j<n;j++){
      const a=j*TAU/n,[u,,v]=point(a)
      for(let q=0;q<3;q++){
        const step=TAU/(3*n)
        p.base.rod(point(a+q*step),point(a+(q+1)*step),.028,.028,'#444744',6,false)
      }
      p.steel.pole(u,poolLine+.03,v,.047,.029,.043,'#97876b',8)
    }
  }
}

export function libraryBanks(stone:Geo,base:Geo){
  for(const {a,b,w,h} of poolEdges){
    const length=Math.hypot(a[0]-b[0],a[1]-b[1]),n=Math.round(length/1.376)
    stone.wall(a,b,w-.087,h*.5-.09,h-.143,'#938f83',1.34)
    base.wall(a,b,w-.052,poolLine+.072,.163,'#554d45')
    base.wall(a,b,w-.032,h-.105,.046,'#716b62')
    for(let i=0;i<n;i++){
      const start=line(a,b,(i+.008)/n),end=line(a,b,(i+.992)/n)
      stone.wall(start,end,w,h-.05,.10,i%4===2?'#bab6ab':'#c1bcae',1.764)
    }
  }
  for(const {x,z,w,h} of poolPosts){
    stone.box(x,h/2-.071,z,w-.08,h-.101,w-.08,'#9b978c',0,1.56)
    base.box(x,h-.184,z,w-.043,.052,w-.043,'#635e55')
    stone.box(x,h-.082,z,w,.164,w,'#c2bfb3',0,1.314)
  }
}
