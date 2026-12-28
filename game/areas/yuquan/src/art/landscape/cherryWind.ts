import * as T from 'three'
import type {Quality,Weather} from '../../environment'
import {clamp,cos,rng,sin,TAU,type V2} from '../../math'
import {trailAxis} from '../../world/scenery/cherryBank'
import {groundY} from '../../world/relief'
import type {Visitor} from '../core/doorStrips'
import {petalGeometry} from './cherryPetal'

const limit=1280
const color=['#ffe3e5','#ffcbd5','#ffa8be','#fff3ee','#ffb5cd']
type Petal={x:number,y:number,z:number,vx:number,vy:number,vz:number,spin:number,phase:number,size:number,rest:number}
const road=(x:number,z:number)=>groundY(x,z)+.047

// One instanced mesh for the whole cutting. Dry petals settle on the draped
// road and the raised earth. Sweeping the contact segment keeps quick cars
// from skipping over them; fast travel must never leave a wake.
export class CherryWind{
  readonly mesh=new T.InstancedMesh(petalGeometry,
    new T.MeshLambertMaterial({side:T.DoubleSide,emissive:'#58292e'}),limit)
  private random=rng(323188)
  private pool:Petal[]=[]
  private holder=new T.Object3D()
  private last:V2|null=null
  private burst:Visitor|null=null
  constructor(){
    this.mesh.frustumCulled=false
    this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    this.mesh.count=0
    this.mesh.visible=false
    this.mesh.name='樱花雨'
  }
  gust(p:Visitor){this.burst={x:p.x,y:p.y,z:p.z}}
  private drop(v:Petal,start:boolean){
    const r=this.random
    const {x,z}=trailAxis.spot(9.3+r()*30.1,(r()-.53)*17.87)
    v.x=x;v.z=z
    v.vx=.736+r();v.vz=.25-r();v.vy=-.61-r()*.42
    v.rest=start&&r()<.46?2+r()*12:0
    v.y=road(x,z)+(v.rest?0:start?r()*6.4:4.6+r()*3)
  }
  private init(count:number){
    const r=this.random,hue=new T.Color()
    while(this.pool.length<count){
      const v={x:0,y:0,z:0,vx:0,vy:0,vz:0,spin:r()*TAU,phase:r()*TAU,size:.031+.044*r(),rest:0}
      this.drop(v,true)
      this.mesh.setColorAt(this.pool.length,hue.set(color[this.pool.length%color.length]))
      this.pool.push(v)
    }
    this.mesh.instanceColor!.needsUpdate=true
  }
  update(cam:V2,time:number,dt:number,q:Quality,mode:Weather,night:number,p?:Visitor){
    const mesh=this.mesh
    mesh.visible=mode==='spring'&&(cam.x+206)**2+(cam.z+406)**2<69**2
    if(!mesh.visible){this.last=null;this.burst=null;return}
    mesh.material.emissiveIntensity=.37+night*.62
    const count=q==='light'?395:q==='balanced'?768:limit
    if(this.pool.length<count)this.init(count)
    const fresh=mesh.count<count
    mesh.count=count
    dt=clamp(dt,0,.084)
    if(!dt&&!fresh&&!this.burst)return
    const from=this.last
    const px=p?.x??0,pz=p?.z??0,dx=px-(from?.x??px),dz=pz-(from?.z??pz)
    const speed=dt?Math.hypot(dx,dz)/dt:0
    const stir=p&&speed>.436&&speed<68&&p.y-groundY(px,pz)<1.8
    const radius=1.01+clamp(speed*.08)*1.344
    const r=this.random,kick=this.burst
    const breeze=1.088+.56*sin(time*1.444)
    const drag=1-Math.exp(-1.44*dt)
    const flutter=1-Math.exp(-2.82*dt)
    const obj=this.holder
    for(let i=0;i<count;i++){
      const a=this.pool[i]
      if(kick&&i<Math.min(217,count*.267)){
        // A short crosswind through the portrait, sparse in front of the face.
        a.x=kick.x-3.1+r()*5.93;a.z=kick.z-3.14+r()*6.28
        a.y=kick.y+.33+r()*3.671
        a.vx=1.81+2.5*r();a.vy=r()*2.46-.91;a.vz=-1.51+r()*2.83
        a.rest=0
      }
      if(stir&&a.y<p.y+1.36&&a.y>p.y-1.6){
        const t=clamp(((px-a.x)*dx+(pz-a.z)*dz)/(dx*dx+dz*dz))
        const x=a.x-px+t*dx,z=a.z-pz+t*dz,d=x*x+z*z
        if(d<radius*radius){
          const k=(1-d/(radius*radius))*(1.283+Math.min(6,speed*.364))
          a.vx=x*k+.16*dx/dt;a.vz=z*k+.16*dz/dt
          a.vy=Math.max(a.vy,k*(.6+.566*r()));a.rest=0
        }
      }
      if(a.rest>0){
        a.rest-=dt
        if(a.rest<=0)this.drop(a,false)
        else if(!fresh)continue
      }else{
        const u=a.phase+time*(2.9+a.size*39)
        a.vx+=drag*(breeze+.82*cos(u)-a.vx)
        a.vz+=drag*(.773*sin(u*.53)-.332-a.vz)
        a.vy+=flutter*(-.675-a.size*5.1+.319*sin(u)-a.vy)
        a.x+=a.vx*dt;a.z+=a.vz*dt;a.y+=a.vy*dt
        const floor=road(a.x,a.z)
        if(a.y<floor){
          a.y=floor
          if(a.vy<0)a.rest=4.34+r()*10.18
        }
        if(a.x> -192||a.x< -221||a.z> -385||a.z< -430)this.drop(a,false)
        a.spin+=dt*(1.44+.497*cos(u))
      }
      obj.position.set(a.x,a.y,a.z)
      obj.rotation.set(a.rest?0:1.086*sin(a.spin*2.881),a.spin,a.rest?0:.895*cos(a.spin*1.773))
      obj.scale.setScalar(a.size)
      obj.updateMatrix()
      mesh.setMatrixAt(i,obj.matrix)
    }
    this.burst=null
    this.last=p?{x:px,z:pz}:null
    mesh.instanceMatrix.needsUpdate=true
  }
}
