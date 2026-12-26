import * as T from 'three'
import {Geo,flatMat} from './mesh'
import {flavors} from '../errands'

const cache=new Map<number,T.Mesh>()
const material=flatMat()
function accessory(id:number){
  const g=new Geo()
  if(id>=6){
    const blue=['#113889','#265caa','#122977'][id-6]
    g.pole(0,-.095,0,.049,.064,.184,blue,22)
    g.pole(0,.087,0,.069,.067,.017,'#faf8f4',20)
    g.pole(0,.101,0,.064,.059,.012,'#e4e8ef',20)
    g.box(.042,.114,.007,.019,.004,.011,'#21203b')
    for(let j=0;j<3;j++){
      const a=j*2.0943,dx=Math.sin(a),dz=Math.cos(a)
      g.rod([dx*.056,.003,dz*.056],[dx*.061,.003,dz*.061],.023,.024,'#faf7e9',12)
      g.rod([dx*.061,.004,dz*.061],[dx*.063,.004,dz*.063],.014,.014,blue,12)
    }
  }else if(id<3){
    const liquid=flavors[id].tint
    g.pole(0,-.105,0,.046,.064,.199,liquid,18)
    for(let i=0;i<13;i++){
      const a=Math.PI*2*i/13
      g.ellipsoid(Math.cos(a)*.041,-.094+Math.abs(Math.sin(i*.31))*.022,Math.sin(a)*.041,.009,.009,.009,'#7b462d',6,4)
    }
    g.pole(0,-.031,0,.058,.062,.066,'#fff6e4',18)
    g.pole(0,.093,0,.067,.066,.013,'#f3eddb',18)
    g.pole(0,.104,0,.061,.057,.014,'#fdf7ea',18)
    g.rod([.009,.108,.004],[.032,.221,.007],.006,.006,'#354846',7)
    for(let j=0;j<3;j++){
      const t=2.0944*j,dx=Math.sin(t),dz=Math.cos(t)
      g.rod([dx*.057,.003,dz*.057],[dx*.064,.003,dz*.064],.019,.019,'#32645c',12)
      g.box(dx*.066,.003,dz*.066,.022,.003,.004,'#fbf8ed',t)
      g.box(dx*.066,.003,dz*.066,.003,.021,.004,'#fbf8ed',t)
    }
  }else{
    for(let j=0;j<id-2;j++){
      const a=(j-1)*.124,w=.389-j*.037,h=.116,d=.294-j*.019,y=.039+.122*j
      g.box(0,y,0,w,h,d,['#b39268','#cca77c','#c19c71'][j],a)
      g.box(0,y,0,.037,h+.002,d+.003,'#a78352',a)
      g.box(-.056,y+h/2+.002,.048,.08,.005,.091,'#f8f4ea',a)
      for(let i=0;i<4;i++)g.box(-.086+i*.009,y+h/2+.006,.034,.005,.003,.032,'#4b5053',a)
    }
  }
  return g.mesh(material)
}
export function holdItem(actor:T.SkinnedMesh,right:T.Bone,left:T.Bone){
  const position=new T.Vector3(),along=new T.Vector3()
  const grip=(bone:T.Bone,at:T.Vector3)=>{
    at.set(0,-.074,.012)
    let parent:T.Object3D|null=bone
    while(parent&&parent!==actor){
      parent.updateMatrix()
      at.applyMatrix4(parent.matrix);parent=parent.parent
    }
  }
  let mesh:T.Mesh|undefined,last=-1
  return (id:number)=>{
    if(id!==last){
      mesh?.removeFromParent();mesh=undefined;last=id
      if(id<0)return
      if(!cache.has(id))cache.set(id,accessory(id))
      mesh=cache.get(id)!.clone()
      actor.add(mesh)
    }
    if(!mesh)return
    grip(right,position)
    if(id>2&&id<6){
      grip(left,along)
      position.lerp(along,.5);position.y+=.039;position.z+=.014
    }else{position.x+=.021;position.z+=.041}
    mesh.position.copy(position)
  }
}
