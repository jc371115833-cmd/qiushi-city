import * as T from 'three'
import {groundY} from '../../world/relief'
import {Geo,flatMat,canvasMap,type P3,tint} from '../core/mesh'
import {type Surfaces} from '../core/surfaces'
import type {Campus,Tree} from '../../world/campus'
import {TAU,PI,rng,cos,sin,hypot,abs,lerp} from '../../math'
import {camphor} from './camphor'
import {planeTree,planeBark} from './plane'
import {CanopyMask} from '../core/occlusion'
import type {Quality} from '../../environment'

// Foliage cards are clusters of twigs, not photos facing the camera. Branching, crown
// position, bark and hue are deterministic so shadows and silhouettes stay stable.
function sprig(){
  const random=rng(817)
  const texture=canvasMap(1024,1024,c=>{
    for(let k=0;k<4;k++){
      const ox=(k%2)*512,oy=Math.floor(k/2)*512
      c.save();c.translate(ox,oy);c.beginPath();c.rect(3,3,506,506);c.clip()
      function leaf(x:number,y:number,a:number,s:number){
        c.save();c.translate(x,y);c.rotate(a);c.scale(s,s)
        const v=110+Math.floor(random()*146)
        c.fillStyle=`rgb(${Math.floor(v*.98)},${v},${Math.floor(v*.84)})`
        c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-8,-3,-8,-13,0,-19)
        c.bezierCurveTo(8,-11,7,-4,0,0);c.fill()
        c.fillStyle='rgba(23,40,17,.13)';c.beginPath();c.moveTo(0,-19);c.quadraticCurveTo(12,-4,0,0);c.fill()
        c.restore()
      }
      function twig(x:number,y:number,a:number,len:number,n:number){
        const ex=x+cos(a)*len,ey=y+sin(a)*len
        c.lineWidth=n*.62+.4;c.strokeStyle=n>2?'#544737':'#908968'
        c.beginPath();c.moveTo(x,y);c.lineTo(ex,ey);c.stroke()
        if(n<=2)for(let j=0;j<6;j++){
          const t=random()
          leaf(lerp(x,ex,t)+random()*16-8,lerp(y,ey,t)+random()*15-7,a+1.57+(random()-.5)*3.8,(.6+random()*.81)*(k===2?.73:1))
        }
        if(n===0)return
        for(let j=0;j<3;j++)twig(ex,ey,a+(j-1)*.8+(random()-.5)*.66,len*(.58+random()*.23),n-1)
      }
      for(let j=0;j<8;j++)twig(256+random()*34-17,256+random()*30-15,j*TAU/8+random()*.41,52+random()*36,3)
      for(let j=0;j<10;j++){
        const a=random()*TAU,r=random()*95
        twig(256+cos(a)*r,256+sin(a)*r,a,32+random()*20,2)
      }
      // Small twigs close the hollow centre where the branch meets a card.
      for(let j=0;j<9;j++)twig(256,256,j*TAU/9+.4,19+random()*17,2)
      c.restore()
    }
  })
  texture.anisotropy=2
  return texture
}
function treeModel(kind:number,lod:number){
  const random=rng(621+kind*862)
  const trunk=new Geo(),crown=new Geo()
  const pine=kind===2,low=kind===3
  const old=kind===5||kind===7,redwood=kind===6
  const H=redwood?21.07:pine?16:low?8.7:old?11.76:14.8,W=redwood?2.764:pine?3.66:low?4.5:old?9.354:7.47
  const bark=pine?'#ac9078':low?'#c0a686':'#dfd2b9'
  const base=redwood?'#609659':old?'#64994c':['#83a456','#a7ae58','#437555','#6a9b4d'][kind]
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
  }else if(old)anchors.push(...camphor(trunk,lod))
  else {
    const trunkH=H*(pine?.94:.67),crook=random()*.72-.36
    function center(t:number):P3{return [t*t*crook,trunkH*t,.41*sin(t*5)*t]}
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
      const a=center((pine?.234:.36)+t*(pine?.733:.57))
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
  function clump(center:P3,size:number,angle:number,tilt:number,brightness:number){
    const [x,y,z]=center
    const n=new T.Vector3(x/W*.89,.29+.5*(y/H),z/W*.89).normalize()
    const u=cos(angle),v=sin(angle),k=cos(tilt),m=sin(tilt),r=size/2
    const uv=Math.floor(random()*4),q=uv%2*.5,t=Math.floor(uv/2)*.5
    const i=crown.pos.length/3,vert=(a:number,b:number)=>{
      const color=tint(base,brightness*(b>0?1.15:.69))
      crown.vert([x+r*(a*u-b*v*m),y+b*r*k,z+r*(a*v+b*u*m)],[n.x,n.y,n.z],color,q+(a>0?.498:.002),t+(b>0?.498:.002))
    }
    vert(-1,-1);vert(1,-1);vert(1,1);vert(-1,1)
    crown.idx.push(i,i+1,i+2,i,i+2,i+3)
  }
  const rand=rng(kind*132+829)
  for(let i=0;i<anchors.length;i++){
    const {p,r}=anchors[i]
    const n=lod===0?(redwood?3:pine?5:9):lod===1?(pine||redwood?2:3):1
    for(let j=0;j<(pine?5:10);j++){
      // The first sprig is rooted at the end of the actual twig. Keep
      // further cards within half a sprig of it, even in a gust.
      const a=2.4*j+rand()*1.8,t=j?rand()*(pine?.51:.647):0
      const size=(1.01+rand()*.45)*r*(lod===0?.985:lod===1?1.32:1.89)
      const pos:P3=[p[0]+r*t*cos(a),p[1]+r*(rand()-.48)*(j?.71:0),p[2]+r*t*sin(a)]
      const bright=(.64+.59*rand())*(.63+.7*pos[1]/H)
      // Sample in the same order at each LOD to prevent shifting canopies.
      const tilt=rand()*2.6-1.3
      if(j<n&&(lod<2||i%3===0||i===anchors.length-1))clump(pos,size,a+1.57,tilt,bright)
      else random()
    }
  }
  if(kind===7){
    // The two camphors at the third canteen were pruned against the
    // canopy. Let them spread over the street and up above the glass,
    // leave clear headroom along the entire upper walkway.
    for(const {pos} of [trunk,crown])for(let i=0;i<pos.length;i+=3){
      const y=pos[i+1],z=pos[i+2]
      if(z<-.41){
        const depth=.49+Math.max(0,y-8.196)*.844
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
  const pine=kind===2||kind===6,low=kind===3,h=kind===6?21:pine?16:low?9.1:kind===5?12.31:15.1,r=kind===6?2.973:pine?3.9:low?4.65:kind===5?9.71:8.37
  const tintBase=['#779646','#a0ac4c','#537456','#66904d','#849e53','#5b9049','#5e9054'][kind]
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
    const random=rng(625)
    const leaves=flatMat({map:sprig(),side:T.DoubleSide,alphaTest:.355})
    leaves.forceSinglePass=true
    leaves.onBeforeCompile=shader=>{
      shader.uniforms.clock=this.wind
      shader.vertexShader='uniform float clock;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        float phase=clock*1.54+instanceMatrix[3].x+instanceMatrix[3].z+position.y*.6;
        transformed.x+=sin(phase)*.095+cos(3.0*phase+position.z)*.026;
        transformed.z+=cos(phase*.57)*.067;`)
      shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',`
        #include <normal_fragment_begin>
        normal*=faceDirection;`)
    }
    const far=flatMat({map:groveTexture(),side:T.DoubleSide,alphaTest:.38})
    far.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal*=faceDirection;')
    }
    const planes=planeBark()
    for(let kind=0;kind<8;kind++){
      const row:Pair[]=[]
      for(let lod=0;lod<4;lod++){
        const mdl=lod===3?distantTree(kind===7?5:kind):kind===4?planeTree(lod):treeModel(kind,lod),capacity=world.trees.filter(t=>t.kind===kind).length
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
      const hills=tree.z< -674
      tmp.position.set(tree.x,groundY(tree.x,tree.z)-(hills?.196:0),tree.z)
      tmp.rotation.y=tree.rot;tmp.scale.set(tree.scale,tree.scale*(.85+.3*random()),tree.scale)
      if(tree.kind===7)tmp.scale.y=tree.z< -177?1.293:1.227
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
      const a=this.buckets[tree.kind][hills?
        (dist<Math.min(32*32,d0*d0)?0:dist<Math.min(73*73,d1*d1)?1:dist<Math.min(147*147,d2*d2)?2:3):
        dist<d0*d0?0:dist<d1*d1?1:dist<d2*d2?2:3]
      a.wood.setMatrixAt(a.count,mat);a.leaves.setMatrixAt(a.count,mat);if(autumn&&tree.kind!==2&&tree.kind!==5&&tree.kind!==7){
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
