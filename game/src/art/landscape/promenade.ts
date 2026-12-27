import {gatePlanter} from '../../world/streets/mainEntrance'
import * as T from 'three'
import {padY} from '../../world/grades'
import {Batch,Geo,tint,type P3} from '../core/mesh'
import type {Campus} from '../../world/campus'
import {cos,sin,TAU,rng,sample,abs} from '../../math'
import {type Surfaces} from '../core/surfaces'

/** Local planters and tree wells along the entrance axis. */
export function promenade(s:Surfaces,world:Campus){
  const group=new T.Group(),near=new T.Group()
  const batch=new Batch(),frame=batch.get(s.plain),soil=batch.get(s.trim),flower=batch.get(s.bushes)
  const r=rng(12912)
  for(const sign of [-1,1]){
    const {w,d,z}=gatePlanter,x=sign*gatePlanter.x
    frame.box(x,.181,z,w,.365,d,'#949792')
    frame.box(x,.375,z,w+.096,.121,d+.082,'#d9d3bf')
    soil.flat(x,.437,z,w-.33,d-.33,'#524837')
    for(const i of [-1,1]){
      for(let j=0;j<6;j++){
        const a=z-d*.5+(j+.5)*d/6
        frame.box(x+i*w*.5,.237,a,.083,.309,d/6-.023,j%2?'#adb1ab':'#bab9af')
      }
      frame.box(x,.251,z+i*d*.5,w,.31,.067,'#a7a9a1')
    }
    for(let i=0;i<11;i++)for(let j=0;j<29;j++){
      const u=(i-5)*.378,v=(j-14)*.396
      const px=x+u+(r()-.5)*.15,pz=z+v+(r()-.5)*.17
      const k=r()*.09
      const band=cos((v+.62)*.893)*1.17+u*sign
      const c=abs(band)<.64?'#edd18b':v*band>0?'#fb89ad':'#cb305d'
      flower.ellipsoid(px,.54,pz,.277,.19+k,.286,tint('#61853d',r()*.48+.79),4,3)
      for(let k=0;k<3;k++){
        const a=r()*TAU,b=.051+r()*.122
        const u=px+b*cos(a),v=pz+b*sin(a),y=.721+r()*.106,h=.049+r()*.065
        const color=tint(c,.77+r()*.61)
        const tip:P3=[u,y+h*.66,v]
        for(let n=0;n<5;n++){
          const petal=(n:number):P3=>[u+cos(a+TAU*n/5)*h,y-h*.196,v+sin(a+TAU*n/5)*h]
          soil.tri(tip,petal(n+1),petal(n),color)
        }
      }
    }
  }
  batch.finish(near)
  group.add(near)
  // Recessed tree pits. The concrete kerb is low enough for bikes and skateboards.
  const h=new Geo()
  h.disk(0,.042,0,.942,'#544938',14)
  for(let i=0;i<14;i++){
    const a=TAU*(i+.5)/14
    h.box(.966*sin(a),.039,.966*cos(a),.436,.115,.137,i%2?'#98958a':'#a7a29b',a)
    h.box(.947*sin(a),.101,.947*cos(a),.423,.016,.153,'#c7bfac',a)
  }
  for(let j=0;j<16;j++){
    const a=r()*TAU,b=.43+r()*.42
    h.flat(sin(a)*b,.055+.002*r(),cos(a)*b,.117,.082,sample(r,['#867265','#534333','#796140','#9f884f']),a)
  }
  const pits=world.trees.filter(t=>t.kind!==5&&t.kind!==7&&t.z> -590&&world.nearRoad(t.x,t.z,3.17)&&abs(t.x)<460)
  const wells=new T.InstancedMesh(h.geometry(),s.plain,pits.length)
  wells.receiveShadow=true;wells.frustumCulled=false
  wells.instanceMatrix.setUsage(T.DynamicDrawUsage)
  group.add(wells)
  const mat=new T.Matrix4()
  let u=-1300,v=-1400
  return {group,update(x:number,z:number){
    near.visible=x*x+(z+18)**2<243*243
    if((u-x)**2+(v-z)**2<64)return
    u=x;v=z
    let count=0
    for(const t of pits){
      if((t.x-x)**2+(t.z-z)**2>96*96)continue
      const f=.73+t.scale*.218
      wells.setMatrixAt(count++,mat.makeScale(f,1,f).setPosition(t.x,padY(t.x,t.z),t.z))
    }
    wells.count=count;wells.instanceMatrix.needsUpdate=true
  }}
}
