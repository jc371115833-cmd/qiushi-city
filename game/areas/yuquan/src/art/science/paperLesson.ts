import * as T from 'three'
import {Geo,basicMat,type P3} from '../core/mesh'
import {launch,type PaperDefense,type Aim} from '../../activities/study/defense'
import {padY} from '../../world/grades'
import {clamp,cos,lerp,PI,sin,smooth} from '../../math'
import {SX,SZ} from '../../world/buildings/scienceHall'

export function defenseShot(c:T.PerspectiveCamera,r:PaperDefense){
  const p=r.plane,phone=c.aspect<.9,turn=clamp((r.target.x-launch.x)/(launch.d-r.target.d),-.57,.57)
  const k=smooth(clamp(r.progress*5.6)),side=phone?.246:.529
  const length=1.896+k*1.137
  const travel=lerp(turn,clamp((r.target.x-p.x)/Math.max(3.1,p.d-r.target.d),-.66,.66),k*.466)
  const x=SX-p.x+travel*length-(1-k)*side,y=padY(SX,SZ)+Math.max(2.794,p.y)+lerp(.791,1.181,k)
  const z=SZ-p.d-length
  c.position.set(x,y,z)
  c.lookAt(x-travel*4.658+(1-k)*side*.59,y-lerp(.616,.757,k)+clamp((r.target.y-p.y)*.114,-.171,.184),z+4.658)
  c.rotateZ(p.bank*.074)
  c.fov=phone?72:54.6
  if(r.phase==='land'&&r.last?.hit){
    const a=smooth(r.elapsed/.433),t=r.target
    const initial=c.quaternion.clone()
    c.position.lerp(new T.Vector3(SX-t.x+.29,padY(SX,SZ)+t.y+.535,SZ-t.d-2.352),a)
    c.lookAt(SX-t.x,padY(SX,SZ)+t.y-.191,SZ-t.d)
    c.quaternion.copy(initial.slerp(c.quaternion,a))
    c.fov=lerp(c.fov,phone?51:39.79,a)
  }
  c.updateProjectionMatrix();c.updateMatrixWorld(true)
}

function folded(){
  const g=new Geo(),nose:P3=[0,0,.449],tail:P3=[0,-.086,-.231]
  for(const sign of [-1,1]){
    const tip:P3=[sign*.398,.083,-.321],fold:P3=[sign*.082,.016,-.187],b:P3=[sign*.073,-.029,-.219]
    g.tri(tip,nose,fold,sign<0?'#f8faf9':'#c7e0f3')
    g.tri(fold,nose,tail,sign<0?'#4fa3df':'#1665b4')
    g.tri(nose,tail,b,'#103d85')
    g.tri(nose,b,fold,'#1e4890')
    g.tri([sign*.369,.078,-.26],[sign*.416,.166,-.297],tip,'#ffc12e')
    g.tri([sign*.389,.085,-.316],[sign*.325,.073,-.191],[sign*.177,.04,-.217],'#fab03d')
    g.tri([sign*.305,.069,-.162],[sign*.26,.06,-.081],[sign*.151,.034,-.193],'#3389cf')
    g.rod(nose,tip,.003,.004,'#fffcf0',4)
    g.rod(nose,fold,.002,.003,'#e9f5ff',4)
  }
  return g.mesh(basicMat({side:T.DoubleSide}),false,false)
}
function gate(goal:boolean){
  const root=new T.Group()
  const bright=new T.MeshBasicMaterial({color:goal?0x73ffe3:0xffd452,transparent:true,opacity:.95,depthWrite:false})
  const ray=new T.MeshBasicMaterial({color:goal?0x17a286:0xfe9e19,transparent:true,opacity:.212,depthWrite:false})
  root.add(new T.Mesh(new T.TorusGeometry(1,.027,7,69),bright))
  root.add(new T.Mesh(new T.TorusGeometry(1,.074,7,66),ray))
  const g=new Geo()
  for(let i=0;i<20;i++){
    const a=i*PI/10,at=(r:number,b:number):P3=>[r*cos(a+b),r*sin(a+b),.019]
    if(i%5===0)g.tri(at(1.16,-.069),at(1.16,.069),at(1.052,0),goal?'#71ffe4':'#fff3ad')
    else g.rod(at(1.101,0),at(1.147,0),.008,.008,'#fffae6',4)
  }
  root.add(g.mesh(basicMat({side:T.DoubleSide}),false,false))
  return {root,bright,ray}
}

export function paperLesson(){
  const root=new T.Group(),plane=folded(),rings=[gate(false),gate(false),gate(true)]
  root.position.set(SX,padY(SX,SZ),SZ)
  root.add(plane,...rings.map(v=>v.root))
  const stream=new T.InstancedMesh(new T.SphereGeometry(1,6,4),new T.MeshBasicMaterial({color:0x97e9ff,opacity:.659,transparent:true,depthWrite:false}),48)
  const tmp=new T.Object3D(),trail:Aim[]=[]
  root.add(stream);stream.frustumCulled=false
  let last=-1
  const grip=new T.Vector3()
  function update(r:PaperDefense|null,time:number,hero:T.Object3D,hand:T.Object3D|null){
    root.visible=!!r&&!r.end
    if(!r||r.end)return
    const {phase,plane:p}=r,land=phase==='land',hold=phase==='ready'
    const arm=phase==='cast'?1-clamp(r.elapsed/.209):hold?1:0
    plane.visible=!land||!r.last?.hit||!!hand
    plane.position.set(-p.x,p.y-.291*arm-(land?clamp(r.elapsed)*.217:0),-p.d-arm*.38)
    plane.rotation.set(-p.pitch-arm*.51+(land?.13:0),-Math.atan2(p.vx,p.speed||1),-p.bank,'YXZ')
    plane.scale.setScalar(.679-.307*arm)
    if((land&&hand&&r.last?.hit)||arm>0){
      const palm=land?hand!:hero
      grip.set(0,-.08,0)
      palm.localToWorld(grip)
      root.worldToLocal(grip)
      const k=land?smooth(r.elapsed/.26):hold?1:smooth(arm*2)
      plane.position.lerp(grip,k)
      plane.rotation.set(lerp(plane.rotation.x,land?-.34:-.051,k),lerp(plane.rotation.y,land?-.428:0,k),lerp(plane.rotation.z,.103,k),'YXZ')
      plane.scale.setScalar(lerp(plane.scale.x,land?.383:.468,k))
    }
    stream.count=0
    if(!r.flying){trail.length=0;last=-1}
    else if(r.flight!==last){
      last=r.flight;trail.unshift({x:p.x,y:p.y,d:p.d})
      if(trail.length>24)trail.pop()
    }
    for(let j=1;j<trail.length;j++)for(const sign of [-1,1]){
      const v=trail[j]
      tmp.position.set(-v.x+sign*.248,v.y+.04-sign*p.bank*.154,-v.d-.226)
      tmp.scale.set(.017*(1-j/24),.017*(1-j/24),.056)
      tmp.updateMatrix();stream.setMatrixAt(stream.count++,tmp.matrix)
    }
    stream.instanceMatrix.needsUpdate=true
    for(let i=0;i<3;i++){
      const mesh=rings[i],q=r.rings[i],a=q??r.target
      mesh.root.visible=!land&&(!q||!q.passed)
      if(!mesh.root.visible)continue
      mesh.root.position.set(-a.x,a.y,-a.d)
      mesh.root.scale.setScalar(q?q.r:r.radius*.782)
      mesh.root.rotation.z=time*(i===2?.292:.617)
      mesh.bright.opacity=i===2||q===r.next?.97:.42
      mesh.ray.opacity=.142+.07*cos(4.23*time)
    }
  }
  return {root,update}
}
