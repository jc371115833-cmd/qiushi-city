import * as T from 'three'
import {canvasMap} from '../core/mesh'
import {type Zone} from '../retail/shopfront'
import {Front} from '../core/front'
import {tenth} from '../../world/buildings/researchCourt'
import {TAU} from '../../math'

// A playable interpretation of the class of 1943 clock. Both hands read
// simulated campus time, including accelerated travel and weather changes.
export function dialAngles(hour:number){
  return {short:-hour*TAU/12,long:-(hour%1)*TAU}
}
export function campusClock(f:Front,k:Zone){
  const hub=new T.Group(),u=tenth.m,y=20.706,d=.484
  hub.position.set(...f.at(u,y,d));hub.rotation.y=f.yaw;hub.userData.reach=162
  k.signs.add(hub)
  for(const [r,z,c] of [[1.932,.379,'#756551'],[1.849,.438,'#c6ad77'],[1.779,.464,'#494c4a']] as const)
    k.g.rod(f.at(u,y,z-.071),f.at(u,y,z),r,r,c,48)
  const map=canvasMap(512,512,c=>{
    const gr=c.createRadialGradient(243,261,0,256,256,260)
    gr.addColorStop(0,'#fffced');gr.addColorStop(.83,'#f3edd6');gr.addColorStop(1,'#b6af98')
    c.fillStyle=gr;c.fillRect(0,0,512,512);c.translate(256,256)
    c.fillStyle='#504737';c.textAlign='center';c.textBaseline='middle'
    for(let i=1;i<=60;i++){
      c.save();c.rotate(i*TAU/60)
      const mark=i%5===0
      c.fillRect(mark?-4.6:-1.7,-249,mark?9.2:3.4,mark?22:10)
      c.restore()
      if(mark){
        c.font='bold 49px Georgia, serif'
        c.fillText(String(i/5),Math.sin(i*TAU/60)*197,-Math.cos(i*TAU/60)*197+1)
      }
    }
    c.font='bold 26px Georgia, serif';c.fillText('1943  ·  1993',0,104)
  })
  const mat=new T.MeshLambertMaterial({map,emissive:0xffffff,emissiveMap:map,emissiveIntensity:.21})
  hub.add(new T.Mesh(new T.CircleGeometry(1.733,64),mat))
  function hand(length:number,width:number,d:number,color:number){
    const p=new T.Group()
    const bar=new T.Mesh(new T.BoxGeometry(width,length+.218,.038),new T.MeshLambertMaterial({color}))
    bar.position.set(0,(length-.218)*.5,d)
    p.add(bar);hub.add(p)
    return p
  }
  const short=hand(1.097,.119,.067,0x2a3032),long=hand(1.501,.074,.122,0x63372b)
  k.steel.rod(f.at(u,y,d+.083),f.at(u,y,d+.199),.129,.132,'#af8d59',18)
  return (hour:number,night:number)=>{
    const angles=dialAngles(hour)
    short.rotation.z=angles.short;long.rotation.z=angles.long
    mat.emissiveIntensity=.187+night*.886
  }
}
