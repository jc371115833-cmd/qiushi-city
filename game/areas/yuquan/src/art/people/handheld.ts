import * as T from 'three'
import {Geo,flatMat} from '../core/mesh'
import {trayItem,trayMesh} from '../dining/mealTray'
import {flavors} from '../../activities/delivery/errands'
import {guestRigOf} from '../../../../../engine/avatar/guests'

const cache=new Map<number,T.Mesh>()
const material=flatMat()
function accessory(id:number){
  if(id>=trayItem)return trayMesh(id-trayItem)
  const g=new Geo()
  if(id===12){
    g.box(0,0,0,.237,.068,.126,'#253645')
    g.box(0,.036,0,.222,.018,.112,'#4b6066')
    for(const s of [-1,1]){
      g.box(s*.096,-.028,-.024,.057,.088,.143,'#1b2d38')
      g.pole(s*.068,.045,.004,.027,.024,.011,'#191c21',10)
      g.pole(s*.068,.052,.004,.008,.007,.024,'#99acaa',8)
      g.pole(s*.068,.071,.004,.016,.017,.012,'#ee6e27',10)
      g.box(s*.077,.011,.065,.046,.017,.009,'#ffae25')
    }
    g.box(0,.052,.018,.065,.008,.046,'#77dbdd')
    g.rod([.012,.01,.046],[.015,.159,.145],.009,.006,'#1c2831',8)
  }else if(id>=9){
    const tint=['#1f7777','#ad5b34','#405790'][id-9]||'#26564d'
    g.box(0,0,.025,.243,.047,.299,tint)
    g.box(.008,0,.025,.237,.032,.283,'#f4e8cb')
    g.box(-.112,.003,.025,.025,.05,.302,tint)
    g.box(-.078,.024,.025,.006,.003,.298,'#e0bd79')
    g.box(.014,.026,.08,.141,.007,.075,'#f5ddae')
    g.box(.027,.032,.091,.09,.004,.009,tint)
    g.box(.027,.032,.069,.067,.004,.011,tint)
    g.box(.049,.011,-.13,.018,.006,.091,'#dc5938')
  }else if(id>=6){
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
function chopsticks(){
  const g=new Geo()
  for(const s of [-1,1]){
    g.rod([s*.01,0,-.079],[s*.002,0,.178],.0051,.0027,'#8c481f',6)
    g.rod([s*.009,0,-.074],[s*.009,0,-.051],.0057,.0054,'#df9e50',6)
  }
  g.ellipsoid(0,0,.171,.014,.013,.021,'#ffe1a1',7,4)
  return g.mesh(material,false,false)
}
function placeItem(position:T.Vector3,right:T.Vector3,left:T.Vector3,id:number){
  position.copy(right)
  if(id>=12||id>2&&id<6){
    position.lerp(left,.5)
    position.y+=id>=trayItem ? .021 : id===12 ? .003 : .039
    position.z+=.014
  }else{position.x+=.021;position.z+=.041}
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
  const tip=new T.Vector3(0,0,1)
  let mesh:T.Mesh|undefined,sticks:T.Mesh|undefined,last=-1
  return (id:number,bite=-1)=>{
    if(sticks)sticks.visible=bite>=0
    if(bite>=0){
      if(!sticks){sticks=chopsticks();sticks.name='筷子';actor.add(sticks)}
      grip(right,position)
      sticks.position.copy(position)
      along.set(-.044+.043*bite,1.138+.371*bite,.438-.205*bite)
      sticks.quaternion.setFromUnitVectors(tip,along.sub(position).normalize())
    }
    if(id!==last){
      mesh?.removeFromParent();mesh=undefined;last=id
      if(id<0)return
      if(!cache.has(id))cache.set(id,accessory(id))
      mesh=cache.get(id)!.clone()
      mesh.name=id>=trayItem?'餐盘':'手持物'
      actor.add(mesh)
    }
    if(!mesh)return
    grip(right,position)
    if(id>=12||id>2&&id<6)grip(left,along)
    placeItem(mesh.position,position,along,id)
  }
}

// A short guest's hands can be half a metre below the hidden driver. Read
// the final pose after retargeting, retaining the original prop containers.
export function guestHandheld(body:T.SkinnedMesh,host:T.Object3D){
  const right=new T.Vector3(),left=new T.Vector3(),mouth=new T.Vector3(),tip=new T.Vector3(0,0,1)
  return (id:number)=>{
    const rig=guestRigOf(host)
    if(!rig?.illustrated)return
    body.worldToLocal(rig.right.hand.localToWorld(right.copy(rig.right.palm!)))
    body.worldToLocal(rig.left.hand.localToWorld(left.copy(rig.left.palm!)))
    for(const obj of body.children){
      if(!obj.visible)continue
      if(obj.name==='雨伞')obj.position.copy(left)
      if(obj.name==='筷子'){
        body.worldToLocal(rig.faceCenter(mouth))
        mouth.y-=rig.mini ? .082 : .055
        obj.position.copy(right)
        obj.quaternion.setFromUnitVectors(tip,mouth.sub(right).normalize())
      }
      if(obj.name==='手持物'||obj.name==='餐盘')placeItem(obj.position,right,left,id)
    }
  }
}
