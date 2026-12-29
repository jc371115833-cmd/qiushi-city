import * as T from 'three'
import {Art,pi} from './art'
import {random,type Building} from './campus'

export const cream='#eedfc2',sand='#d4c4a4',wood='#562d21',slate='#424850'

// Local facade coordinates: u runs along a wall, depth points towards its viewer.
export function facade(a:Art,x:number,y:number,z:number,angle:number){
  const rand=random(Math.floor(x*997+z*13+angle*33))
  const c=Math.cos(angle),s=Math.sin(angle)
  function box(u:number,v:number,p:number,w:number,h:number,d:number,color:string,m?:T.Material){
    a.box(x+u*c+p*s,y+v,z-u*s+p*c,w,h,d,color,m,angle)
  }
  function arch(u:number,v:number,r:number,rise:number,tint:string,thickness=.24){
    for(let j=0;j<18;j++){
      const theta=(j+.5)*pi/18,dx=u+r*Math.cos(theta)
      const q=new T.Quaternion().setFromEuler(new T.Euler(0,angle,
        Math.atan2(r*Math.sin(theta),rise*Math.cos(theta)),'YXZ'))
      a.box(x+dx*c+.24*s,y+v+rise*Math.sin(theta),z-dx*s+.24*c,
        thickness,Math.hypot(rise*Math.cos(theta),r*Math.sin(theta))*.18,.29,
        j===8||j===9?cream:tint,undefined,q)
    }
  }
  function window(u:number,v:number,w:number,h:number,detail:boolean,trim=wood){
    box(u,v,.055,w+.16,h+.19,.16,trim)
    box(u,v,.15,w-.12,h-.16,.05,rand()>.5?'#324655':'#495c60',rand()<.46?a.lit:a.glass)
    box(u,v-h*.5-.09,.15,w+.35,.14,.36,sand,a.stone)
    box(u,v,.2,.068,h,.1,trim)
    box(u,v+h*.18,.205,w,.075,.09,trim)
    if(!detail)return
    box(u,v-h*.17,.205,w,.055,.08,trim)
    box(u,v+h*.5+.18,.09,w+.34,.22,.26,'#deae89',a.brick)
  }
  return {box,window,arch}
}

export function roof(a:Art,b:Building,y:number,rise:number,tint:string){
  const {x,z}=b
  const turn=b.d>b.w
  const w=Math.max(b.w,b.d)/2+.78,d=Math.min(b.w,b.d)/2+.78
  const g=new T.BufferGeometry()
  const v=[-w,0,d,w,0,d,w,0,-d,-w,0,-d,-w*.72,rise,0,w*.72,rise,0]
  g.setAttribute('position',new T.Float32BufferAttribute(v,3))
  g.setIndex([0,1,5,0,5,4,1,2,5,2,3,4,2,4,5,3,0,4])
  const mesh=new T.Mesh(g.toNonIndexed(),new T.MeshLambertMaterial({color:tint,side:T.DoubleSide}))
  mesh.geometry.computeVertexNormals();mesh.position.set(x,y,z);mesh.receiveShadow=mesh.castShadow=true
  if(turn)mesh.rotation.y=pi/2
  a.scene.add(mesh)
  a.box(x,y,z,w*2,.33,d*2,'#543425',undefined,mesh.rotation.y)
  a.box(x,y+rise,z,w*1.46,.24,.26,'#663d2d',undefined,mesh.rotation.y)
}
