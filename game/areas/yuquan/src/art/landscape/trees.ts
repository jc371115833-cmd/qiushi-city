import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {treeModel as sharedTree} from '../../../../../engine/scene/landscape.js'
import {addLeafWind} from '../../../../../engine/scene/vegetation'
import {groundY} from '../../world/relief'
import {Geo,flatMat,canvasMap,type P3,tint} from '../core/mesh'
import {type Surfaces} from '../core/surfaces'
import type {Campus,Tree} from '../../world/campus'
import {TAU,PI,rng,cos,sin,hypot,abs} from '../../math'
import {highPine,camphorProfile} from '../../world/scenery/gardens'
import {canteenCamphor} from './canteenCamphor'
import {camphor,fitAncient} from './camphor'
import {planeTree,planeBark} from './plane'
import {CanopyMask} from '../core/occlusion'
import type {Quality} from '../../environment'

import {spray} from './foliage'

// Normalised shared species, fitted to the original metre-scale planting.
// Keep one bark and one foliage draw per species, including its nearest twigs.
export function streetTree(kind:number,lod:number){
  const pine=kind===2
  const {wood,crown,twigs,fine}=sharedTree(pine?'pine':kind===1?'autumn':'broadleaf')
  const trunk=wood.build(),leaves=crown.build()
  const bark=!lod&&twigs.indices.length?mergeGeometries([trunk,twigs.build()]):trunk
  const top=!lod&&fine.indices.length?mergeGeometries([leaves,fine.build()]):leaves
  const leaf=new T.Color(['#83a456','#a7ae58','#437555'][kind])
  const woodTone=new T.Color(pine?'#ac9078':'#dfd2b9'),whitewash=new T.Color('#fffbe7')
  const tile=pine?3:kind
  for(const geometry of [bark,top]){
    const {position,uv,color}=geometry.attributes
    for(let i=0;i<position.count;i++){
      const y=position.getY(i)
      // Narrow the lower bole to the existing collision radius, keeping forks
      // and leaves in the same frame. Leave headroom above the verges.
      const width=pine?15.8:T.MathUtils.lerp(9.4,kind===1?20:18.7,T.MathUtils.smoothstep(y,.05,.34))
      const height=pine?15.76*y+.53*Math.min(1,y/.08)*(1-y):14.8*y+1.86*Math.min(1,y/.28)*(1-y)
      position.setXYZ(i,position.getX(i)*width,height,position.getZ(i)*width)
      if(geometry===top){
        uv.setXY(i,(tile%2)*.5+.003+.494*uv.getX(i),(tile>>1)*.5+.003+.494*uv.getY(i))
        const light=color.getX(i)
        color.setXYZ(i,light*leaf.r,light*leaf.g,light*leaf.b)
      }else{
        const tone=kind===0&&height>=0&&height<=1.02?whitewash:woodTone
        color.setXYZ(i,tone.r,tone.g,tone.b)
      }
    }
  }
  bark.computeVertexNormals()
  // Use the same outward canopy lighting as the other two-sided atlas sprays.
  const {position,normal}=top.attributes
  const n=new T.Vector3(),radius=pine?5.2:8
  for(let i=0;i<position.count;i++){
    n.set(position.getX(i)/radius,.29+.5*position.getY(i)/16,position.getZ(i)/radius).normalize()
    normal.setXYZ(i,n.x,n.y,n.z)
  }
  return {trunk:bark,leaves:top}
}

export function treeModel(kind:number,lod:number,eastFork=false){
  const random=rng(621+kind*862)
  const trunk=new Geo(),crown=new Geo()
  const lane=kind===highPine,pine=kind===2||lane,low=kind===3
  const record=camphorProfile(kind),veteran=!!record
  const old=kind===5||kind===7||veteran,redwood=kind===6
  const H=redwood?21.07:pine?16:low?8.7:old?11.76:14.8,W=redwood?2.764:pine?3.66:low?4.5:old?9.354:7.47
  const bark=lane?'#847167':pine?'#ac9078':low?'#c0a686':'#dfd2b9'
  const base=lane?'#3b6d53':kind===7?'#49743f':redwood?'#609659':old?'#64994c':['#83a456','#a7ae58','#437555','#6a9b4d'][kind]
  const anchors:{p:P3,r:number}[]=[]
  if(redwood){
    // Whorled branches and a long leader above a clear, whitewashed bole.
    for(let j=0;j<6;j++){
      const height=(u:number)=>H*(u/6),r=(u:number)=>.304*(1-u*.152)
      trunk.rod([0,height(j),0],[0,height(j+1),0],r(j),r(j+1),'#dac3ab',lod?5:10,false,1.72)
    }
    for(let i=0;i<34;i++){
      const a=i*2.4+.29,t=(i+random()*.48)/34
      const r=W*(1.08-.86*t)*(.83+random()*.33),x=r*cos(a),z=r*sin(a)
      const h=H*(.21+t*.763),lift=r*(.12+random()*.363)
      const q:P3=[x*.56,h+lift*.16,z*.56],v:P3=[x,h+lift,z]
      if(lod<2){
        trunk.rod([0,h,0],q,.071*(1-t*.79),.032,bark,lod?3:5,false)
        trunk.rod(q,v,.031,.006,bark,3,false)
      }
      anchors.push({p:q,r:r*.51+.541},{p:v,r:r*.359+.25})
      if(!(i%2))anchors.push({p:[x*.63+z*.328,h+.49,z*.63-x*.328],r:r*.47+.394})
    }
    anchors.push({p:[0,H-.142,0],r:.863})
  }else if(kind===7)anchors.push(...canteenCamphor(trunk,lod,eastFork))
  else if(old)anchors.push(...camphor(trunk,lod,veteran))
  else {
    const trunkH=H*(pine?.94:.67),crook=random()*.72-.36
    function center(t:number):P3{
      const bend=lane?2.884*t*t+.392*t:0
      return [t*t*crook+bend,trunkH*t,.41*sin(t*5)*t]
    }
    const trunkW=low?.23:pine?.255:.35
    if(lod<2){
      for(let i=0;i<6;i++){
        const r1=trunkW*(1.1-i*.152),r2=trunkW*(1.1-(i+1)*.152)
        trunk.rod(center(i/6),center((i+1)/6),r1,r2,bark,lod?6:10,false,1.5)
      }
      if(!lod)for(let j=0;j<7;j++){
        const a=j*TAU/7
        const extent=trunkW*(1.37+.55*sin(a*3.3))
        trunk.rod([0,.39+.1*sin(a*2),0],[cos(a)*extent,-.043,sin(a)*extent],trunkW*.563,.042,bark,6,false,2.6)
      }
      if(kind===0)trunk.pole(0,.045,0,trunkW*1.137,trunkW*1.013,.96,'#fffbe7',9,1.8)
    }else trunk.rod([0,0,0],[0,H*.62,0],trunkW*1.1,.14,bark,4,false,2)
    const count=pine?16:9
    for(let j=0;j<count;j++){
      const t=(j+random()*.66)/count,th=j*2.4+random()*.27
      const a=center(lane?.492+t*.485:(pine?.234:.36)+t*(pine?.733:.57))
      const len=pine?(1.1-t*.92)*W*.83:W*(.68+random()*.17)*(1-.56*t)
      const dy=pine?.35:H*(.227+random()*.134)
      const b:P3=[a[0]+cos(th+.16)*len*.49,a[1]+dy*.42,a[2]+sin(th+.16)*len*.49]
      const c:P3=[a[0]+cos(th)*len,a[1]+dy,a[2]+sin(th)*len]
      const r=pine?.058:.153*(1-t*.6)
      if(lod<2){
        trunk.rod(a,b,r,r*.64,bark,lod?3:7,false,1.91)
        trunk.rod(b,c,r*.68,.024,bark,lod?3:6,false,1.91)
      }
      anchors.push({p:c,r:pine?len*.59+.74:W*(.39+random()*.1)})
      for(const sign of [-1,1]){
        const d:P3=[b[0]+cos(th+sign*.78)*len*.58,b[1]+dy*.6+random()*1.16,b[2]+sin(th+sign*.78)*len*.58]
        if(!lod)trunk.rod(b,d,r*.44,.016,bark,5,false,1.4)
        anchors.push({p:d,r:pine?len*.65+.4:W*(.29+random()*.12)})
      }
    }
    anchors.push({p:[0,H*.87,0],r:pine?1.75:W*.49})
  }
  function clump(center:P3,size:number,angle:number,tilt:number,brightness:number,fold:boolean){
    const [x,y,z]=center
    const n=new T.Vector3(x/W*.89,.29+.5*(y/H),z/W*.89).normalize()
    const u=cos(angle),v=sin(angle),r=size*.5,m=sin(tilt)*r
    const t=random(),tile=pine||redwood?3:old?+(t>.731):+(t>.423)
    spray(crown,{center,right:[r*u,0,r*v],up:[-m*v,cos(tilt)*r,m*u],normal:[n.x,n.y,n.z],
      base,brightness,tile,bend:fold?(t>.5?.531:-.477):0})
  }
  const rand=rng(kind*132+829)
  for(let i=0;i<anchors.length;i++){
    const {p,r}=anchors[i]
    const n=lod===0?(redwood?3:pine?4:6):lod===1?(pine||redwood?2:3):1
    for(let j=0;j<(pine?5:10);j++){
      // The first sprig is rooted at the end of the actual twig. Keep
      // further cards within half a sprig of it, even in a gust.
      const a=2.4*j+rand()*1.8,t=j?rand()*(pine?.51:.647):0
      const size=(1.01+rand()*.45)*r*(lod===0?.985:lod===1?1.32:veteran?1.647:1.89)
      const pos:P3=[p[0]+r*t*cos(a),p[1]+r*(rand()-.48)*(j?.71:0),p[2]+r*t*sin(a)]
      const bright=(.64+.59*rand())*(.63+.7*pos[1]/H)
      // Sample in the same order at each LOD to prevent shifting canopies.
      const tilt=rand()*2.6-1.3
      if(j<n&&(lod<2||veteran||i%3===0||i===anchors.length-1))clump(pos,size,a+1.57,tilt,bright,!lod&&j<4)
      else random()
    }
  }
  if(record)fitAncient(trunk,crown,record)
  if(kind===7){
    // The two camphors at the third canteen were pruned against the
    // canopy. Let them spread over the street and up above the glass,
    // leave clear headroom along the entire upper walkway.
    for(const {pos} of [trunk,crown])for(let i=0;i<pos.length;i+=3){
      const y=pos[i+1],z=pos[i+2]
      if(z<-.41){
        const depth=.54+Math.max(0,y-8.9)*.844
        pos[i+2]=-.41+depth*Math.tanh((z+.41)/depth)
      }
    }
  }
  return {trunk:trunk.geometry(),leaves:crown.geometry()}
}

// Silhouettes for the last few hundred metres. An overhead card keeps crowns visible
// when looking down from the glider; their positions still come from the same trees.
function groveTexture(){
  const r=rng(287)
  return canvasMap(256,256,c=>{
    for(let i=0;i<3700;i++){
      const a=r()*TAU,rad=Math.sqrt(r())*(101+6*cos(7*a)+5*sin(5*a))
      const x=128+cos(a)*rad,y=128+sin(a)*rad
      const k=Math.floor((134+102*r())*(1.05-y*.001))
      c.fillStyle=`rgb(${k},${k},${k})`;c.beginPath()
      c.arc(x,y,1.4+r()*9,0,TAU);c.fill()
    }
  })
}
function distantTree(kind:number){
  const trunk=new Geo(),top=new Geo()
  const pine=kind===2||kind===6,low=kind===3
  const veteran=!!camphorProfile(kind)
  const h=veteran?20:kind===6?21:pine?16:low?9.1:kind===5?12.31:15.1
  const r=veteran?9.6:kind===6?2.973:pine?3.9:low?4.65:kind===5?9.71:8.37
  const tintBase=['#779646','#a0ac4c','#537456','#66904d','#849e53','#5b9049','#5e9054'][veteran?5:kind]
  trunk.rod([0,0,0],[0,h*.53,0],.31,.124,'#bcb39c',3,false,2)
  for(let i=0;i<3;i++){
    const a=i*PI/3,b=i===2?PI*.5:i===1?-.28:.18,base=top.pos.length/3
    for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      const x=u*r*(pine&&v>0&&i!==2?.38:1),y=v*(i===2?r:h*(pine?.53:.339))
      const z=y*sin(b)
      top.vert([x*cos(a)-z*sin(a),h*(pine?.59:.68)+y*cos(b),z*cos(a)+x*sin(a)],[0,1,0],tint(tintBase,i===2?1.05:v>0?1.28:.63),(u+1)*.5,(v+1)*.5)
    }
    top.idx.push(base,base+1,base+2,base,base+2,base+3)
  }
  return {trunk:trunk.geometry(),leaves:top.geometry()}
}

const eastDining=highPine+1,street=eastDining+1
// Keep surveyed specimens, the main gate axis and the forest belt on their
// original models. At range, all plantings reuse the same low-poly batches.
export function treeBucket(tree:Tree,lod:number){
  if(tree.eastFork)return eastDining
  if(lod<2&&tree.kind<=2&&tree.height===undefined&&tree.z>=-582&&
     (abs(tree.x)>=38||tree.z<=-450||tree.z>=45))return street+tree.kind
  return tree.kind
}

type Pair={wood:T.InstancedMesh,leaves:T.InstancedMesh,count:number}
export class Forest{
  root=new T.Group()
  private buckets:Pair[][]=[]
  private wind={value:0}
  private lastX=-1e4
  private lastZ=1e4
  private lastY=-100
  private cover:CanopyMask
  private oldQuality=''
  private seasonal=new T.Color()
  private eye=new T.Vector3()
  private previousDir=new T.Vector3()
  private lastFov=0
  private entries:{tree:Tree,mat:T.Matrix4,color:T.Color}[]=[]
  constructor(s:Surfaces,world:Campus){
    this.cover=new CanopyMask(world.blocks)
    const leaves=flatMat({map:s.sprigs.map,side:T.DoubleSide,alphaTest:.302})
    leaves.forceSinglePass=true
    leaves.onBeforeCompile=shader=>{
      addLeafWind(shader,this.wind,'sprig')
      shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',`
        #include <normal_fragment_begin>
        normal*=faceDirection;`)
    }
    const far=flatMat({map:groveTexture(),side:T.DoubleSide,alphaTest:.38})
    far.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal*=faceDirection;')
    }
    const planes=planeBark()
    const near=new Uint32Array(street+3),distant=new Uint32Array(street)
    for(const tree of world.trees){near[treeBucket(tree,0)]++;distant[treeBucket(tree,2)]++}
    for(let index=0;index<near.length;index++){
      const kind=index===eastDining?7:index
      const row:Pair[]=[]
      for(let lod=0;lod<(index>=street?2:4);lod++){
        const capacity=lod<2?near[index]:distant[index]
        const mdl=index>=street?streetTree(index-street,lod):
          lod===3?distantTree(kind===7?5:kind===highPine?2:kind):kind===4?planeTree(lod):treeModel(kind,lod,index===eastDining)
        const pair={wood:new T.InstancedMesh(mdl.trunk,kind===4?planes:s.bark,capacity),leaves:new T.InstancedMesh(mdl.leaves,lod===3?far:leaves,capacity),count:0}
        for(const mesh of [pair.wood,pair.leaves]){
          mesh.castShadow=lod===0
          mesh.receiveShadow=lod<2
          mesh.frustumCulled=false;mesh.count=0
          mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
          this.root.add(mesh)
        }
        row.push(pair)
      }
      this.buckets.push(row)
    }
    const tmp=new T.Object3D()
    for(const tree of world.trees){
      // A removed sapling must not recolour or rescale the next forest.
      const random=rng(Math.imul(Math.round(tree.x*100),73856093)^Math.imul(Math.round(tree.z*100),19349663))
      const hills=tree.z< -674
      tmp.position.set(tree.x,groundY(tree.x,tree.z)-(hills?.196:0),tree.z)
      tmp.rotation.y=tree.rot;tmp.scale.set(tree.scale,tree.scale*(.85+.3*random()),tree.scale)
      if(tree.height!==undefined)tmp.scale.y=tree.height/(tree.kind===3?10.7:20)
      if(tree.kind===7)tmp.scale.y=1
      tmp.updateMatrix()
      const color=new T.Color().setRGB(.76+random()*.58,.86+random()*.46,.63+random()*.49)
      if(hills)color.multiply(new T.Color(.49,.742,.68))
      this.entries.push({tree,mat:tmp.matrix.clone(),color})
    }
  }
  update(camera:T.PerspectiveCamera,time:number,quality:Quality,autumn=false){
    const {x,z}=camera.position
    const dir=camera.getWorldDirection(this.eye)
    const fov=Math.atan(camera.aspect*Math.tan(camera.fov*PI/360)/camera.zoom)
    const key=quality+(autumn?'-seasons':'')
    this.wind.value=time
    if(this.oldQuality===key&&abs(this.lastY-camera.position.y)<.66&&hypot(this.lastX-x,this.lastZ-z)<1.939&&dir.distanceToSquared(this.previousDir)<.012&&abs(fov-this.lastFov)<.046)return
    this.lastY=camera.position.y;this.cover.reset(x,this.lastY,z)
    this.previousDir.copy(dir);this.lastFov=fov
    const wide=Math.min(PI,fov+.31+abs(dir.y)*1.46)
    const reject=cos(wide)*hypot(dir.x,dir.z)
    this.lastX=x;this.lastZ=z;this.oldQuality=key
    const d0=quality==='light'?20:quality==='high'?64:quality==='balanced'?31:39
    const d1=quality==='light'?50:quality==='high'?161:quality==='balanced'?83:91
    const d2=quality==='light'?127:quality==='high'?342:quality==='balanced'?218:239
    const d3=quality==='light'?421:quality==='high'?1350:quality==='balanced'?720:963
    for(const row of this.buckets)for(const a of row)a.count=0
    for(const {tree,mat,color} of this.entries){
      const dx=tree.x-x,dz=tree.z-z,dist=dx*dx+dz*dz
      const hills=tree.z< -665
      if(dist>(hills?Math.max(1170*1170,d3*d3):d3*d3))continue
      // Near crowns still cast shadows into frame when the trunk is behind us.
      if(dist>Math.max(41*41,d0*d0)&&wide<PI&&dx*dir.x+dz*dir.z<Math.sqrt(dist)*reject-12)continue
      if(dist>59*59&&tree.z> -553){
        const r=(tree.kind===2?6:tree.kind===3?7:11.5)*tree.scale
        const top=mat.elements[13]+(tree.kind===3?13:21)*mat.elements[5]
        if(this.cover.behind(dx,dz,Math.sqrt(dist),r,top))continue
      }
      const lod=hills?
        (dist<Math.min(32*32,d0*d0)?0:dist<Math.min(73*73,d1*d1)?1:dist<Math.min(147*147,d2*d2)?2:3):
        dist<d0*d0?0:dist<d1*d1?1:dist<d2*d2?2:3
      const a=this.buckets[treeBucket(tree,lod)][lod]
      a.wood.setMatrixAt(a.count,mat);a.leaves.setMatrixAt(a.count,mat);if(autumn&&tree.kind!==2&&tree.kind!==highPine&&tree.kind!==5&&tree.kind!==7&&!tree.height){
        const t=.5+.5*sin(tree.x*.62+tree.z*.89),red=tree.kind===1||t>.72
        this.seasonal.copy(color)
        this.seasonal.r*=red?2.31:3.11
        this.seasonal.g*=red?.42+.23*t:.82+.35*t
        this.seasonal.b*=red?.37:.48
        a.leaves.setColorAt(a.count,this.seasonal)
      }else a.leaves.setColorAt(a.count,color)
      a.count++
    }
    for(const row of this.buckets)for(const a of row){
      for(const mesh of [a.wood,a.leaves]){
        mesh.count=a.count
        if(!a.count)continue
        const attr=mesh.instanceMatrix
        attr.clearUpdateRanges();attr.addUpdateRange(0,a.count*16);attr.needsUpdate=true
        if(mesh.instanceColor){const c=mesh.instanceColor;c.clearUpdateRanges();c.addUpdateRange(0,a.count*3);c.needsUpdate=true}
      }
    }
  }
}
