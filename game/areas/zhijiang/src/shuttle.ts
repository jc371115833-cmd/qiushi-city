import * as T from 'three'
import {Art,pi,painted,type Maps} from './art'
import {ground} from './campus'
import type {Tour} from './tour'

export function shuttle(scene:T.Scene,maps:Maps){
  const cart=new T.Group()
  const a=new Art(cart,maps)
  const green='#045b49',cream='#fff1ce',brown='#854223',dark='#182726',gold='#ecb445'
  const wheels:T.Group[]=[]
  const rubber=new T.MeshLambertMaterial({color:'#232726'})
  const steel=new T.MeshLambertMaterial({color:'#bbbdb8'})
  const tire=new T.TorusGeometry(.241,.081,9,24)
  const hub=new T.CylinderGeometry(.18,.18,.165,13).rotateX(pi/2)
  const spoke=new T.BoxGeometry(.29,.037,.193)
  const charcoal=new T.MeshLambertMaterial({color:'#434b4c'})
  a.box(0,.341,0,1.62,.17,3.52,dark)
  a.box(0,.47,-.02,1.64,.16,3.42,green)
  a.box(0,.55,0,1.58,.05,3.02,'#584d3a')
  a.box(0,.69,-1.38,1.6,.56,.69,green)
  a.box(0,.69,1.36,1.64,.62,.78,green)
  a.box(0,.98,1.34,1.65,.17,.82,cream)
  a.box(0,1.08,1.18,1.56,.21,.33,dark)
  a.box(0,.46,1.79,1.76,.15,.24,dark)
  a.box(0,.46,-1.79,1.76,.15,.24,dark)
  for(const side of [-1,1]){
    a.box(0,.69,1.746*side,1.6,.067,.08,gold)
    a.label(0,.775,side*1.801,.92,.21,'月轮山  01',side===1?0:pi,true)
    for(const s of [-1,1]){
      const hubGroup=new T.Group()
      hubGroup.position.set(side*.756,.32,s*1.11);hubGroup.rotation.y=side*pi/2
      const wheel=new T.Group()
      wheel.add(new T.Mesh(tire,rubber),new T.Mesh(hub,steel))
      for(let j=0;j<3;j++){
        const part=new T.Mesh(spoke,charcoal)
        part.rotation.z=j*pi/3;wheel.add(part)
      }
      wheel.children.forEach(m=>m.castShadow=true)
      wheels.push(hubGroup);hubGroup.add(wheel);cart.add(hubGroup)
      a.part('orb',s*.61,.849,side*1.754,.27,.19,.12,side===1?cream:'#c43b1a',a.lantern)
      a.box(s*.742,1.69,side*1.32,.057,1.15,.055,dark)
    }
  }
  for(const z of [.24,-.78]){
    a.box(0,.69,z,1.4,.32,.43,green)
    a.box(0,.865,z,1.45,.113,.46,brown)
    a.box(0,1.128,z-.251,1.43,.48,.111,brown)
    for(let j=-4;j<=4;j++)a.box(.15*j,1.117,z-.182,.02,.39,.03,'#b56b40')
    for(const s of [-1,1]){
      const u=s*.735
      a.rod([u,.737,z+.19],[u,1.07,z+.19],.046,dark)
      a.rod([u,1.07,z+.19],[u,1.07,z-.22],.046,dark)
    }
  }
  for(const s of [-1,1]){
    for(const z of [-1.3,-.18,1.3])a.box(s*.746,1.39,z,.063,1.67,.073,dark)
    a.box(s*.814,.26,0,.251,.08,1.44,dark)
    a.box(s*.814,.31,0,.251,.03,1.44,cream)
    a.box(s*.85,1.52,1.26,.286,.14,.11,green)
    a.box(s*.85,1.52,1.19,.226,.099,.04,'#6c97ac')
  }
  a.box(0,2.21,0,1.81,.129,3.48,cream)
  a.box(0,2.141,0,1.82,.073,3.49,green)
  a.box(0,2.29,0,1.61,.06,3.19,cream)
  const plaque=painted(512,96,c=>{
    c.fillStyle=green;c.fillRect(0,0,512,96)
    c.fillStyle=cream;c.textAlign='center';c.font='bold 53px KaiTi,serif'
    c.fillText('之 江  ·  山 路 观 光',256,65)
    c.fillStyle=gold;c.fillRect(2,85,508,4)
  })
  for(const s of [-1,1]){
    a.box(0,2,s*1.33,1.51,.3,.062,green)
    a.panel(0,2,s*1.37,1.48,.28,plaque,s===1?0:pi)
  }
  const glass=new T.Mesh(new T.PlaneGeometry(1.42,.87),
    new T.MeshLambertMaterial({color:'#d2fff9',side:T.DoubleSide,transparent:true,opacity:.1,depthWrite:false}))
  glass.position.set(0,1.542,1.318);cart.add(glass)
  a.rod([.32,.816,1.03],[.32,1.18,.79],.055,dark)
  const wheel=new T.Mesh(new T.TorusGeometry(.186,.019,8,22),rubber)
  wheel.position.set(.32,1.18,.79);wheel.rotation.x=.58
  cart.add(wheel)
  a.rod([.135,1.18,.79],[.505,1.18,.79],.021,dark)
  a.flush()
  scene.add(cart)
  let rotation=0
  return (ride:Tour|undefined,dt:number)=>{
    cart.visible=!!ride
    if(!ride)return
    const {x,z,yaw,speed}=ride,s=Math.sin(yaw),c=Math.cos(yaw)
    const front=ground(x+s*1.11,z-c*1.11),back=ground(x-s*1.11,z+c*1.11)
    const left=ground(x-c*.76,z-s*.76),right=ground(x+c*.76,z+s*.76)
    cart.position.set(x,(front+back+left+right)/4,z)
    cart.rotation.set(-Math.atan2(front-back,2.22),pi-yaw,Math.atan2(left-right,1.52),'YXZ')
    rotation+=dt*speed/.32
    for(const axle of wheels){
      const side=Math.sign(axle.position.x)
      axle.rotation.y=side*pi/2-(axle.position.z>0?ride.steering:0)
      axle.children[0].rotation.z=side*rotation
    }
    return cart
  }
}
