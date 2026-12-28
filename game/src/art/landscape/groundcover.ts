import * as T from 'three'
import {clearings} from '../../world/scenery/ridge'
import {groundY} from '../../world/relief'
import {type Campus,type Tree,plazas,greenIslands,water} from '../../world/campus'
import {type Quality} from '../../environment'
import {Geo,flatMat,UP} from '../core/mesh'
import {Grid,boxOf,clamp,inPoly,cos,sin,abs,rng,TAU,segmentDistance,type Point} from '../../math'
import {inDiner} from '../../world/dining/dining'
import {SPORTS} from '../../world/places'

const foliage=`
  attribute vec4 scatter;
  attribute vec3 pigment;
  uniform vec4 trail[7];
  uniform float coverClock;
  uniform float coverRange;
  uniform float season;
  mat2 turn(float a){
    float c=cos(a),s=sin(a);
    return mat2(c,s,-s,c);
  }
`
const common=`
  vec3 place=scatter.xyz;
  float shadeSeed=pigment.x;
  float spin=pigment.y*6.28318;
  vec3 bud=position;
  float d=length(place-cameraPosition);
  float visibleArea=1.-smoothstep(coverRange*.72,coverRange,d);
  float size=abs(scatter.w)*visibleArea;
`
const grassWind=common+`
  bud.xz=turn(spin)*bud.xz;
  float wind=sin(coverClock*2.64+place.x*.47+place.z*.86);
  bud.x+=wind*bud.y*bud.y*1.55;
  vec3 transformed=place+bud*size;
  vColor.rgb*=mix(vec3(.83,1.,.72),vec3(1.46,.92,.48),season)*(.73+.39*shadeSeed);
`
const leafWind=common+`
  float lift=0.;
  float scaleWind=0.;
  vec2 drift=vec2(0.);
  if(scatter.w<0.){
    float t=fract(coverClock*(.114+.069*pigment.z)+shadeSeed*17.);
    float theta=t*23.+spin;
    lift=(1.-t)*7.6;
    scaleWind=t*12.+spin;
    drift=vec2(t*2.9+sin(theta)*.52,cos(theta*.69)*.47);
    size*=smoothstep(0.,.09,t)*(1.-smoothstep(.93,1.,t));
  }else if(d<29.){
    for(int j=0;j<7;j++){
      vec4 sampleP=trail[j];
      float age=coverClock-sampleP.z;
      if(age<0.||age>1.13||sampleP.w<.014)continue;
      vec2 dir=place.xz-sampleP.xy;
      float radius=dot(dir,dir);
      float k=1.-smoothstep(.2,3.26+sampleP.w*2.68,radius);
      float bump=sampleP.w*k*(sin(age*2.76)*(.5+pigment.z))*(1.-age*.28);
      if(bump>lift){
        lift=bump;
        drift=bump*dir*.896;
        scaleWind=bump*7.;
      }
    }
  }
  bud.xy=turn(scaleWind)*bud.xy;
  bud.yz=turn(scaleWind*.61)*bud.yz;
  bud.xz=turn(spin+.31*scaleWind)*bud.xz;
  vec3 transformed=place+bud*size;
  transformed+=vec3(drift.x,lift,drift.y);
  vec3 amber=mix(vec3(1.,.58,.055),vec3(.69,.118,.021),pigment.z);
  vec3 green=mix(vec3(.255,.34,.074),vec3(.43,.23,.07),pigment.z);
  vColor.rgb*=mix(green,amber,season)*(.51+.66*shadeSeed);
`
const CAP=6500
function tuft(){
  const g=new Geo(),r=rng(45819)
  for(let i=0;i<11;i++){
    const a=TAU*r(),x=cos(a)*r()*.19,z=sin(a)*r()*.19
    const width=.006+r()*.01,h=.069+r()*.074
    const ux=width*sin(a),uz=width*cos(a)
    const k=g.pos.length/3
    g.vert([x+ux,0,z-uz],UP,'#48612c',0,0)
    g.vert([x-ux,0,z+uz],UP,'#374422',1,0)
    g.vert([x+.061*cos(a),h,z+.079*sin(a)],UP,i%2?'#9dad58':'#bccf68',.5,1)
    g.idx.push(k,k+1,k+2)
  }
  return g
}
function maple(){
  const g=new Geo()
  // Curled leaf margins and a small stalk to catch side-light.
  const shape=[[-.09,.94],[-.04,.47],[-.72,.42],[-.52,.1],[-.95,-.39],[-.32,-.3],[0,-1],[.32,-.3],[.95,-.39],[.52,.1],[.72,.42],[.04,.47],[.04,.94]]
  g.vert([0,.015,0],UP,'#cbc6ae',.5,.5)
  shape.forEach(([x,z],i)=>{
    g.vert([x,.11*abs(x)+.073*cos(i*.82)+.061,z],UP,i%2?'#f8faf6':'#f9e9d4',x*.5+.5,z*.5+.5)
    if(i)g.idx.push(0,i,i+1)
  })
  return g
}
type Chunk={row:Float32Array,trees:Float32Array}
const tile=8
// The ground mesh, plazas and water are static. Restrict each of the
// many scatter queries to polygons overlapping its 8 m cell.
function coverage(areas:Point[][]){
  const grid=new Grid<Point[]>(tile)
  for(const p of areas){
    const {x1,z1,x2,z2}=boxOf(p)
    grid.put(x1,z1,x2,z2,p)
  }
  return (x:number,z:number)=>{
    for(const p of grid.at(x,z))if(inPoly(x,z,p))return true
    return false
  }
}
const bare=coverage([...SPORTS,...water]),paved=coverage(plazas),lawn=coverage(greenIslands)
// Static distribution uses local seeds, so plants do not slide when crossing cells.
function bakeTile(world:Campus,cx:number,cz:number,local:Tree[]):Chunk{
  const r=rng(Math.imul(cx,259127)+Math.imul(cz,327889)+298)
  const row:number[]=[],trees:number[]=[]
  function groundAt(x:number,z:number){
    if(z< -830&&clearings.some(q=>(x-q.x)**2+(z-q.z)**2<36))return -1
    if(inDiner(x,z,1)||bare(x,z))return -1
    if(z>11&&z<24&&x>-55&&x<635&&abs(x)>26)return -1
    if(abs(x)<17&&z<24&&z>-13)return .04
    if(z< -122.64&&z> -240.82&&abs(x)>17.52&&abs(x)<34.51)return .057
    let height=paved(x,z)?.02:lawn(x,z)?.005:-.028
    for(const s of world.strips.at(x,z)){
      if(s.road.kind==='lawn')continue
      const path=s.road.w<4.5||s.road.kind==='plaza'||s.road.kind==='pedestrian'
      const margin=segmentDistance(x,z,s.a,s.b)-s.road.w*.5
      if(margin<.05)height=Math.max(height,path?.022:.034)
      else if(margin<(path?.31:s.road.w>=8?2.91:1.39))height=Math.max(height,-.006)
    }
    return height
  }
  // Tall scattered bunches where the lawn meets the trees. Keep paved shoulders clear.
  for(let i=0;i<151;i++){
    const x=(cx+r())*tile,z=(cz+r())*tile
    const y=groundAt(x,z)
    if(y!==-.028&&y!==.005)continue
    const exposed=abs(x)<17&&z<-120&&z>-472
    const height=(exposed?.31:.44)+r()*(exposed?.47:.61)
    const a=r(),b=r(),c=r(),soil=groundY(x,z)
    if(!world.hit(x,z,.04,soil,.14,false))row.push(x,soil+y-.008,z,height,a,b,c)
  }
  for(const tree of local){
    const random=rng(Math.round((tree.x+643)*662+(tree.z+850)*5863))
    const count=tree.scale>1?104:69
    for(let j=0;j<count;j++){
      const a=random()*TAU,rad=.68+random()*6.32*tree.scale
      const x=tree.x+cos(a)*rad,z=tree.z+sin(a)*rad
      let y=groundAt(x,z)
      if(y<-.2)continue
      const falling=j%20===0
      if(y<-.02||y===.052)y+=.009
      const soil=groundY(x,z),elevation=soil+y+.006+random()*.007
      const size=(falling?-1:1)*(.049+.063*random()),a0=random(),b=random(),c=random()
      if(!world.hit(x,z,.05,soil,.1,false))trees.push(x,elevation,z,size,a0,b,c)
    }
  }
  return {row:new Float32Array(row),trees:new Float32Array(trees)}
}
type Trail=T.Vector4[]
function drawCover(grass:boolean,trail:Trail,clock:{value:number},year:{value:number}){
  const shape=(grass?tuft():maple()).geometry(),geo=new T.InstancedBufferGeometry()
  for(const [key,attr] of Object.entries(shape.attributes))geo.setAttribute(key,attr)
  geo.setIndex(shape.index)
  const store=new T.InstancedInterleavedBuffer(new Float32Array(CAP*7),7)
  store.setUsage(T.DynamicDrawUsage)
  geo.setAttribute('scatter',new T.InterleavedBufferAttribute(store,4,0))
  geo.setAttribute('pigment',new T.InterleavedBufferAttribute(store,3,4))
  geo.instanceCount=0
  const mat=flatMat({side:T.DoubleSide})
  const range={value:18}
  mat.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{coverClock:clock,season:year,coverRange:range,trail:{value:trail}})
    shader.vertexShader=foliage+shader.vertexShader.replace('#include <begin_vertex>',grass?grassWind:leafWind)
    shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal*=faceDirection;')
  }
  mat.customProgramCacheKey=()=>grass?'grass-v1':'fallen-leaves-v1'
  const mesh=new T.Mesh(geo,mat)
  mesh.frustumCulled=false
  mesh.receiveShadow=true
  mesh.name=grass?'草丛':'悬铃木落叶'
  return {mesh,store,range,geo}
}
export class GroundCover {
  root=new T.Group()
  private trail=Array.from({length:7},()=>new T.Vector4(0,0,-180,0))
  private clock={value:0}
  private year={value:0}
  private grass=drawCover(true,this.trail,this.clock,this.year)
  private leaves=drawCover(false,this.trail,this.clock,this.year)
  private oldX=1e4
  private oldZ=1e4
  private climate=''
  private previous=-2
  private chunks=new Map<number,Chunk>()
  private cursor=0
  private trees=new Grid<Tree>(tile)
  constructor(private world:Campus){
    for(const t of world.trees)if(t.kind!==2)this.trees.put(t.x,t.z,t.x,t.z,t)
    this.root.add(this.grass.mesh,this.leaves.mesh)
  }
  disturb(x:number,y:number,z:number,speed:number){
    const t=this.clock.value
    if(t-this.previous<.105||speed<2.3||y-groundY(x,z)>.59)return
    this.previous=t
    this.trail[this.cursor++%7].set(x,z,t,clamp(speed/13,.25,1.56))
  }
  update(pos:T.Vector3,t:number,q:Quality,autumn:boolean){
    this.clock.value=t
    const light=q==='light'
    this.root.visible=pos.y-groundY(pos.x,pos.z)<20&&(!light||autumn)
    if(!this.root.visible)return
    const {x,z}=pos,key=q+(autumn?'-fall':'')
    if((x-this.oldX)**2+(z-this.oldZ)**2<3.75**2&&key===this.climate)return
    this.climate=key;this.oldX=x;this.oldZ=z
    this.year.value=autumn?1:0
    const high=q==='high',gs=this.grass,leaves=this.leaves
    gs.range.value=light?0:high?22:q==='balanced'?12:16
    leaves.range.value=light?13:high?32:23
    const cx=Math.floor(x/tile),cz=Math.floor(z/tile)
    const size=(leaves.range.value+12)**2
    const labels:{i:number,j:number,d:number}[]=[]
    for(let i=cx-5;i<=cx+5;i++)for(let j=cz-5;j<=cz+5;j++){
      const d=((i+.5)*tile-x)**2+((j+.5)*tile-z)**2
      if(d<size)labels.push({i,j,d})
    }
    labels.sort((a,b)=>a.d-b.d)
    let m=0,n=0
    const g=gs.store.array,l=leaves.store.array
    for(const {i,j,d} of labels){
      const key=i*8192+j
      let chunk=this.chunks.get(key)
      if(!chunk){
        chunk=bakeTile(this.world,i,j,this.trees.at(i*tile,j*tile))
        this.chunks.set(key,chunk)
      }
      if(!light&&d<(gs.range.value+8)**2&&m+chunk.row.length<=g.length){
        g.set(chunk.row,m);m+=chunk.row.length
      }
      const trees=chunk.trees
      if(autumn&&n+trees.length<=l.length){
        l.set(trees,n);n+=trees.length
      }else if(!autumn){
        for(let j=0;j<trees.length&&n<l.length;j+=7*11){
          if(trees[j+3]<0)continue
          l.set(trees.subarray(j,j+7),n);n+=7
        }
      }
    }
    while(this.chunks.size>195)this.chunks.delete(this.chunks.keys().next().value!)
    gs.geo.instanceCount=m/7;leaves.geo.instanceCount=n/7
    gs.mesh.visible=!!m;leaves.mesh.visible=!!n
    for(const [buf,count] of [[gs.store,m],[leaves.store,n]] as const)if(count){
      buf.clearUpdateRanges();buf.addUpdateRange(0,count);buf.needsUpdate=true
    }
  }
}
