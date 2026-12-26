import * as T from 'three'
import {whiteRail} from './rails'
import {azaleas,medianBeds} from '../studentCourts'
import {avenue} from './avenue'
import {groundY} from '../relief'
import {Geo,Batch,type P3,textPlate,canvasMap,flatMat,tint,contactMap} from './mesh'
import type {Surfaces} from './surfaces'
import {sites,bank,openWater} from '../survey'
import {distance,line} from '../math'
import {cycleRows} from '../clinic'
import {campusEntrances} from './entries'
import {landmarks} from './landmarks'
import {memorials} from './memorials'
import {pumpjack} from './pump'
import {opticalGarden} from './optics'
import {libraryGarden} from './libraryGarden'
import {summerPavilion} from './summer'
import {promenade} from './promenade'
import {rearSeats} from '../hollow'
import {benchSites,type Campus} from '../campus'
import {abs,max,min,PI,TAU,cos,sin,sample,rng,move,hypot,clamp} from '../math'
import {createDistantVehicle,type RideKind} from './vehicles'

function landmarkMonuments(g:Geo,root:T.Group){
  const {x,z}=sites.monument
  g.box(x,5.253,z,5.27,6.05,4.94,'#cec9be')
  for(const d of [-1,1]){
    g.box(x+d*2.53,5.17,z,.7,5.91,4.3,'#bcb7ad')
    g.box(x,5.14,z+d*2.46,4.43,5.84,.23,'#d8d3c9')
  }
  for(const i of [-1,1]){
    for(let j=0;j<7;j++){
      const height=2.631+j*.811
      g.box(x, height,z+i*2.579,4.421,.012,.012,'#c5bfb6')
      g.box(x+i*2.884,height,z,.012,.012,4.292,'#aaa396')
    }
    for(const k of [-1,1]){
      g.box(x+i*2.184,5.193,z+2.586,.074,5.78,.051,'#e1ddd1')
      g.box(x+i*2.421,5.228,z+k*2.252,.255,5.71,.367,'#d4ccbc')
    }
  }
  for(const [y,w,h,c] of [[8.13,5.31,.28,'#dad5cb'],[8.44,4.68,.4,'#d5cfc3'],[8.766,3.84,.37,'#be9986']] as [number,number,number,string][])g.box(x,y,z,w,h,w*.96,c)
}
function benches(g:Geo){
  for(const b of benchSites){
    if(b.z< -700||rearSeats.includes(b))continue
    const pos=(u:number,y:number,d:number,w:number,h:number,l:number,c:string)=>{
      const p=move(b,b.yaw,d,u);g.box(p.x,y,p.z,w,h,l,c,-b.yaw)
    }
    for(const u of [-.73,.73]){
      pos(u,.28,0,.092,.49,.5,'#2e3a3e')
      pos(u,.589,-.281,.09,.815,.083,'#2e3a3e')
    }
    for(let i=0;i<5;i++)pos(0,.533,i*.113-.24,2.23,.08,.101,i%2?'#955834':'#ac7145')
    for(let i=0;i<3;i++)pos(0,.69+i*.14,-.259,2.23,.107,.073,'#a5693c')
  }
}
function streetSigns(g:Geo,root:T.Group){
  const signs:[number,number,string,string,number][]=[
    [18.4,-11.5,'浙江大学','YUQUAN CAMPUS',0],[17,-129,'求是北路','QIUSHI N. RD.',0],
    [-18,-126,'求是南路','QIUSHI S. RD.',0],[34,-368,'智泉路','ZHIQUAN RD.',-PI/2],
    [-16,-468,'图书馆','LIBRARY',0],[292,-126,'田径场','STADIUM',PI/2],[447,-214,'树人路','SHUREN RD.',0],
    [476,-109,'新桥门','XINQIAO GATE',PI],[289,-266,'永谦活动中心','YONGQIAN CENTER',0],
    [-241,-371,'南门','SOUTH GATE',PI/2],[19,-254,'体艺路','TIYI RD.',0],[766,-411,'北门','NORTH GATE',-PI/2]
  ]
  for(const [x,z,label,sub,rot] of signs){
    g.pole(x,0,z,.068,.046,3.69,'#455660')
    g.box(x,3.12,z,2.87,.83,.107,'#24465f',rot)
    for(const a of [rot,rot+PI]){
      const plate=textPlate(label,2.81,.791,{bg:'#195577',border:'#dce5d9',color:'#fffce6',sub,width:384})
      plate.position.set(x+.061*sin(a),3.12,z+.061*cos(a));plate.rotation.y=a;root.add(plate)
    }
  }
}
function bridges(g:Geo){
  for(const [a,b] of openWater)for(const side of [-1,1]){
    const [u,v]=bank(a,b,side*4.28),count=Math.ceil(distance(u,v)/3.47)
    for(let j=0;j<count;j++){
      const p=line(u,v,j/count),q=line(u,v,(j+1)/count)
      g.box(p[0],.61,p[1],.11,1.15,.11,'#525f5d')
      g.wall(p,q,.11,1.09,.1,'#716d62');g.wall(p,q,.058,.058+.59,.058,'#747870')
    }
  }

}
function greenwork(g:Geo,leaves:Geo){
  const r=rng(2978)
  function hedge(x:number,z:number,len:number,side:number,h=.86,color='#43743c'){
    const c=cos(side),s=sin(side)
    g.box(x,h*.39,z,len,h*.76,.7,'#284b2c',-side)
    for(let k=-len/2;k<len/2;k+=.65){
      const px=x+c*k,pz=z+s*k
      leaves.ellipsoid(px,h*.59,pz,.636,h*(.47+.14*r()),.58,tint(color,.77+r()*.54),7,5)
    }
  }
  for(const [a,b] of [...medianBeds,...azaleas]){
    const mid=line(a,b,.5),angle=Math.atan2(b[1]-a[1],b[0]-a[0]),len=distance(a,b)
    const center=mid[1]< -385
    g.box(mid[0],.111,mid[1],len+.198,.182,center?1.397:1.06,'#bcb8af',-angle)
    hedge(...mid,len-.647,angle,center?.739:.652,center?'#728a38':'#623c38')
    if(center&&mid[0]>470)whiteRail(g,a,b,1.09,.161)
    for(let j=2;j<len-1;j+=6.05){
      const [x,z]=line(a,b,j/len)
      leaves.ellipsoid(x,center?.83:.674,z,center?.632:1.11,center?.477:.667,center?.674:.816,'#466829',9,6)
    }
  }
  // Two layers behind the low red privet. The first-floor glazing of
  // dorm 3 is largely concealed in the June view across the avenue.
  const shrub=rng(381)
  for(const [x,z,n] of [[391.971,-367.75,10],[492.545,-370.35,4],[515.524,-370.769,2],[537.1,-369.83,6]]){
    for(let i=0;i<n;i++){
      const px=x+2.695*i,pz=z+1.871*shrub()-.576
      const h=1.629+2.25*shrub()
      for(let j=0;j<5;j++){
        const theta=j*2.387
        leaves.ellipsoid(px+.85*cos(theta),h*(j?.42:.589),pz+.801*sin(theta),1.27,h*(j?.39:.469),1.27,
          tint(j?'#597c38':'#73954a',.82+.367*shrub()),9,6)
      }
    }
  }
  const blooms=['#ffb346','#de393c','#ec655a','#f7e0be','#ffa1e6','#efdb69']
  for(const sign of [-1,1]){
    hedge(sign*15.61,-38.5,28,PI/2,.67)
    hedge(sign*18.87,-80,15,PI/2,.74)
    for(const z of [-277,-313,-410])hedge(sign*(z<-400?14.1:18.3),z,17,PI/2,.56,r()>.5?'#779548':'#608137')
    for(let j=0;j<8;j++){
      const tx=sign*(6.8+(j%2)*1.1),tz=-31-j*4.66
      leaves.ellipsoid(tx,.72,tz,1.04,.9,1.2,sample(r,['#648331','#558039','#638642']),9,5)
    }
    for(const z of [-32,-65,-238,-306,-356,-390,-464]){
      const center=sign*(z<-116?12:7.4)
      const color=sample(r,blooms)
      for(let k=0;k<58;k++){
        const px=center+6.01*(r()-.5),pz=z+1.55*(r()-.5)
        leaves.ellipsoid(px,.31,pz,.28,.24,.27,'#71963d',5,3)
        g.ellipsoid(px,.46+r()*.17,pz,.094,.086,.098,tint(color,.74+r()*.65),5,3)
      }
    }
    for(const x of [36,99,125,260,383])hedge(x,26+sign*1.2,21.2,0,1.12)
    for(let i=0;i<3;i++){
      const x=sign*(7.45+i*1.61)
      g.pole(x,.04,-76,.49,.67,.67,'#a04c32',8)
      leaves.ellipsoid(x,.87,-76,.703,.46,.69,'#568042',7,4)
      for(let j=0;j<12;j++){
        const a=r()*TAU,v=.46*r()
        g.ellipsoid(x+v*cos(a),1.134+r()*.2,-76+v*sin(a),.097,.087,.09,sample(r,blooms),5,3)
      }
    }
  }
}
function lampInstances(s:Surfaces,world:Campus){
  const root=new T.Group()
  const g=new Geo()
  g.pole(0,0,0,.163,.148,.53,'#4e5354',7)
  g.pole(0,.5,0,.095,.059,5.42,'#707876',7)
  g.pole(0,5.81,0,.08,.162,.23,'#424f50',7)
  g.pole(0,6.04,0,.154,.31,.44,'#ffefca',8)
  g.pole(0,6.47,0,.37,.17,.225,'#475052',8)
  g.pole(0,6.69,0,.081,.018,.14,'#545d5e',6)
  const lamp=new T.InstancedMesh(g.geometry(),s.plain,world.lamps.length)
  const glowMaterial=new T.MeshBasicMaterial({map:canvasMap(64,64,c=>{
    const a=c.createRadialGradient(32,32,0,32,32,32)
    a.addColorStop(0,'#fffadf');a.addColorStop(.13,'#ffcc84c0');a.addColorStop(.51,'#ffa94932');a.addColorStop(1,'#ffbd4b00')
    c.fillStyle=a;c.fillRect(0,0,64,64)
  }),transparent:true,depthWrite:false,blending:T.AdditiveBlending})

  const lit=new T.InstancedMesh(new T.PlaneGeometry(16,16).rotateX(-PI/2),glowMaterial,world.lamps.length)
  const glow=new T.MeshBasicMaterial({
    map:canvasMap(128,128,c=>{
      const a=c.createRadialGradient(64,64,0,64,64,64)
      a.addColorStop(0,'#fffdea');a.addColorStop(.104,'#ffe9bbef');a.addColorStop(.166,'#ffb65384')
      a.addColorStop(.35,'#ffb45e3b');a.addColorStop(1,'#ffaa4600')
      c.fillStyle=a;c.fillRect(0,0,128,128)
    }),blending:T.AdditiveBlending,transparent:true,depthWrite:false
  })
  glow.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',`
      vec4 mvPosition=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
      mvPosition.xyz+=transformed+vec3(0.,0.,.36);
      gl_Position=projectionMatrix*mvPosition;
    `)
  }
  const halo=new T.InstancedMesh(new T.PlaneGeometry(4.65,4.65),glow,world.lamps.length)
  const orb=new T.InstancedMesh(new T.SphereGeometry(.316,6,5),new T.MeshBasicMaterial({color:0xfff3dc}),world.lamps.length)
  const m=new T.Matrix4()
  const meshes=[lamp,lit,orb,halo]
  for(const item of meshes){item.frustumCulled=false;item.instanceMatrix.setUsage(T.DynamicDrawUsage);root.add(item)}
  let u=-1e5,v=-1e5
  return {root,update(cx:number,cz:number,night:number){
    lit.visible=orb.visible=halo.visible=night>.055
    glowMaterial.opacity=night*.44;glow.opacity=night*.87
    if((cx-u)**2+(cz-v)**2<100)return
    u=cx;v=cz
    let n=0
    for(const {x,z} of world.lamps){
      if((x-cx)**2+(z-cz)**2>264**2)continue
      const y=groundY(x,z)
      lamp.setMatrixAt(n,m.makeTranslation(x,y+.03,z))
      lit.setMatrixAt(n,m.makeTranslation(x,y+.13,z))
      m.makeTranslation(x,y+6.33,z)
      orb.setMatrixAt(n,m);halo.setMatrixAt(n++,m)
    }
    for(const mesh of meshes){mesh.count=n;mesh.instanceMatrix.needsUpdate=true}
  }}
}
function parking(s:Surfaces){
  const root=new T.Group(),rand=rng(432)
  const specs:[number,number,number,number][]=[
    [33,-203,0,12],[-35,-207,0,12],[-25,-54,0,7],[27,-33,0,11],[38,-133,PI/2,12],
    [41,-328,PI,14],[61,-487,PI/2,13],[-61,-490,PI/2,15],[130,-124,PI/2,9],
    [298,-173,0,11],[334,-265,PI/2,8],[401,-167,PI/2,13],[472,-239,0,12],
    [-248,-272,0,8],[82,-136,0,5],[56,-56,0,8],[34,31,PI/2,5],[439,-371,PI/2,13],...cycleRows,[619.78,-285.11,PI/2,9],[596.74,-284.495,PI/2,8],
    [395.8,-373.922,PI/2+.042,3],[534.3,-378.52,PI/2+.031,7],[423.47,-320.41,.032,9],
    [789.42,-386.612,PI/2+.106,13],[780.216,-385.636,PI/2+.11,6],
    [802.23,-415.779,PI/2+.041,10],[775.36,-410.757,PI/2+.057,9],
    [857.468,-423.448,.014,5],[862.787,-461.147,PI-.187,7],
    [637.52,-404.33,PI/2,6],[472.05,-43.43,.017,4],[460.496,-63.72,-.025,3],
    [44.14,52.33,PI/2,8],[89.425,52.1,PI/2-.019,7],[125.886,53.45,PI/2,11],
    [682.764,-351.917,PI/2+.067,14],[682.9,-354.52,PI/2+.067,15],[684.1,-357.14,PI/2+.067,9],
    [219.27,54.406,PI/2+.032,11],[257.21,54.38,PI/2+.017,7]
  ]
  const sites:{x:number,z:number,rot:number}[]=[]
  for(const [x,z,a,n] of specs){
    for(let i=0;i<n;i++){
      const d=(i-n/2)*.88
      sites.push({x:x+sin(a)*d,z:z+cos(a)*d,rot:a-PI/2+rand()*.3-.15})
    }
  }
  const rows:{inst:T.InstancedMesh,poses:T.Matrix4[]}[]=[]
  for(let i=0;i<3;i++){
    const model=createDistantVehicle(i===2?'scooter':'bike',['#2089c4','#e4ad25','#c5d6cc'][i])
    const mesh=model.children[0] as T.Mesh
    const items=sites.filter((_,k)=>k%3===i)
    const inst=new T.InstancedMesh(mesh.geometry,mesh.material,items.length)
    rows.push({inst,poses:items.map(p=>new T.Matrix4().makeRotationY(p.rot).setPosition(p.x,groundY(p.x,p.z)+.05,p.z))})
    inst.frustumCulled=false;inst.castShadow=inst.receiveShadow=true;root.add(inst)
  }
  let cx=-1e5,cz=-1e5
  return {root,update(x:number,z:number){
    if((x-cx)**2+(z-cz)**2<36)return
    cx=x;cz=z
    for(const {inst,poses} of rows){
      let count=0
      for(const m of poses){
        if((m.elements[12]-x)**2+(m.elements[14]-z)**2>106**2)continue
        inst.setMatrixAt(count++,m)
      }
      inst.count=count;inst.instanceMatrix.needsUpdate=true
    }
  }}
}
export function street(s:Surfaces,world:Campus){
  const root=new T.Group(),detail=new T.Group(),b=new Batch(),g=b.get(s.plain)
  const monuments=new Geo(),lighting=memorials(monuments,root)
  landmarkMonuments(monuments,root);root.add(monuments.mesh(s.plain))
  const court=libraryGarden(s);root.add(court.outer,court.fine)
  for(const build of [pumpjack,opticalGarden,summerPavilion])build(s,detail,b)
  benches(g);streetSigns(g,detail);bridges(g)
  const avenueView=avenue(b,s)
  root.add(avenueView.group)
  const sections=new T.Group()
  b.split(sections,126)
  const landscape=new Batch()
  greenwork(landscape.get(s.plain),landscape.get(s.bushes))
  landscape.split(sections,64)
  root.add(sections)
  const areas=sections.children.flatMap(o=>o.children as T.Mesh[])
  const lamps=lampInstances(s,world)
  const bikes=parking(s)
  const art=landmarks(s),entries=campusEntrances(s)
  root.add(art.group,entries.group)
  const gardens=promenade(s,world)
  root.add(detail,lamps.root,bikes.root,gardens.group)
  return {root,update(x:number,z:number,night:number,clock:number){
    lighting(night);court.update(x,z,night)
    avenueView.update(x,z,clock)
    art.update(x,z);entries.update(x,z);lamps.update(x,z,night);bikes.update(x,z);gardens.update(x,z)
    for(const mesh of areas){
      const {center,radius}=mesh.geometry.boundingSphere!
      const d=(center.x-x)**2+(center.z-z)**2
      mesh.visible=d<(233+radius)**2
      mesh.castShadow=d<(96+radius)**2
    }
    for(const p of detail.children)p.visible=(p.position.x-x)**2+(p.position.z-z)**2<85*85
  }}
}
