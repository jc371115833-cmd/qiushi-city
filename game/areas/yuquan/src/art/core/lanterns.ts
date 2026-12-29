import * as T from 'three'
import {gardenLamps,lanternY} from '../../world/scenery/cherryBank'
import {countdown,relayLights} from '../../world/scenery/anniversary'
import {gardenLights} from '../../world/scenery/jadePond'
import {DEPTH,dxy,pineLights,westLights} from '../../world/dining/dining'
import {groundY} from '../../world/relief'
import {flow,polymer,westLabs,works,foundry} from '../../world/buildings/westLabs'
import {entryU,medical} from '../../world/buildings/clinic'
import {market,post,store} from '../../world/streets/service'
import type {Campus} from '../../world/campus'
import type {Patrol} from '../../state'
import type {V2} from '../../math'

// Each 4 m square indexes its two closest luminaires. Positions are offsets
// within 16 metres of the cell centre. A third distant lamp contributes
// very little. One 2.26 MiB texture covers all street lamps and the
// selected covered entrances, independent of traffic or camera position.
export const lampCoverage={width:480,height:616,unit:4,left:-864,top:-1872} as const
const {width,height,unit,left,top}=lampCoverage
const range=10.6
export function lampData(world:Pick<Campus,'lamps'>){
  const count=width*height,data=new Uint8Array(count*8)
  const distances=new Float32Array(count*2).fill(Infinity)
  function point({x,z}:V2,h:number,energy:number,white=false){
    const u=(x-left)/unit,v=(z-top)/unit,y=groundY(x,z)+h
    const s=Math.floor(u),t=Math.floor(v)
    for(let j=Math.max(0,t-4);j<=Math.min(t+4,height-1);j++)for(let i=Math.max(0,s-4);i<=Math.min(s+4,width-1);i++){
      const dx=(u-i-.5)*unit,dz=(v-j-.5)*unit
      const distance=dx*dx+dz*dz
      if(distance>(range+unit*Math.SQRT1_2)**2)continue
      let k=j*width+i
      if(distance>=distances[k+count])continue
      if(distance<distances[k]){
        distances[k+count]=distances[k]
        data.copyWithin(4*(k+count),4*k,4*k+4)
      }else k+=count
      distances[k]=distance
      const a=k*4
      data[a]=Math.round(128+dx*8)
      data[a+1]=Math.min(255,Math.max(0,Math.round(16+y*2)))
      data[a+2]=Math.round(128+dz*8)
      data[a+3]=Math.min(127,Math.round(energy*96))+(white?128:0)
    }
  }
  for(const lamp of world.lamps)point(lamp,6.33,1)
  for(const p of gardenLights)point(p,.774,.267)
  for(const lamp of gardenLamps)point(lamp,lanternY,.537)
  // Existing lamps at the gate and under shop canopies. Group neighbouring
  // ceiling bulbs to approximate their footprint without adding point lights.
  for(const {u,d} of pineLights)point(dxy(u,d),4.351,.753)
  // Each three-lantern row shares a light. Keeping the two facing rows
  // together in the grid prevents bright seams across the entry paving.
  for(const side of [-1,1])point(dxy(-westLights[1],DEPTH*.5+side*3.18),1.154,.382)
  for(const u of [21.57,25.346,29.326,34.194,41.893,48.921])point(dxy(u,-1.953),3.8,.492)
  for(const p of relayLights)point(p,3.238,.613)
  point(countdown,1.116,.127)
  for(const x of [-3.37,3.37])point({x,z:0},5.986,.96)
  for(const u of [2.41,8.827])point(store.spot(u,.72),3.04,.456)
  for(const u of [15.7,23.5])point(post.spot(u,1.33),3.536,.583,true)
  for(const u of [19.26,26.816,34.32])point(market.spot(u,1.06),3.42,.573,true)
  for(const offset of [-2,2])point(medical.spot(entryU+offset,2.02),3.765,.506,true)
  for(const b of westLabs){
    const y=b===flow?4.05:b===polymer?4.34:3
    point(b.pos(0,(b.depth-.25)*.624),y,.622,true)
  }
  for(const d of [-1.33,-6.644,-11.619])point(flow.pos(0,d),3.984,.459,true)
  for(const u of [6.548,10.864])point(works.spot(u,24.475),3.458,.396,true)
  for(const u of [13.894,19.926])point(foundry.frame.spot(u,24.37),4.125,.768,true)
  return data
}
const shader=`
uniform sampler2D lampGrid;
uniform vec2 lampPower;
uniform int cartCount;
uniform vec4 cartPose[3];
uniform vec4 cartLight[3];
void rollingLight(int i,vec3 point,vec3 n,inout vec3 light,inout vec3 shine){
  vec3 d=point-cartPose[i].xyz;
  float d2=dot(d,d);
  if(d2>248.)return;
  vec4 data=cartLight[i];
  float along=dot(d.xz,data.xy);
  float lateral=dot(d.xz,vec2(-data.y,data.x));
  vec3 toRoof=-d+vec3(.0,2.23,.0);
  vec3 amber=vec3(1.,.306,.016)*data.z*(1.-smoothstep(4.,46.,d2))*
    (.41+.59*max(0.,dot(n,normalize(toRoof))))/(4.+dot(toRoof,toRoof));
  float spread=abs(lateral)/(.764+max(.0,along)*.327);
  float lamp=smoothstep(1.46,2.42,along)*(1.-smoothstep(.49,1.19,spread));
  lamp*=1.-smoothstep(1.12,2.28,d.y+along*.034);
  lamp*=1.-smoothstep(data.w*.698,data.w,along);
  vec3 beam=-d+vec3(data.x*1.52,.84,data.y*1.52);
  vec3 white=vec3(.926,.968,1.)*lamp*(.192+.808*max(0.,dot(n,normalize(beam))))*28./(6.5+d2);
  light+=amber+white;
  #ifdef LAMP_PAVEMENT
    if(lampPower.y>.5&&n.y>.6){
      vec3 eye=normalize(cameraPosition-point);
      float glint=max(0.,dot(n,normalize(normalize(toRoof)+eye)));
      float glare=max(0.,dot(n,normalize(normalize(beam)+eye)));
      shine+=amber*pow(glint,19.)*.864+white*pow(glare,15.)*.952;
    }
  #endif
}
vec3 lantern(vec4 data,vec3 p,vec2 center,vec3 n,vec3 eye,inout vec3 gloss){
  if(data.w<.5)return vec3(0.);
  vec3 delta=vec3(center.x+(data.r-128.)*.125,(data.g-16.)*.5,center.y+(data.b-128.)*.125)-p;
  float d2=dot(delta,delta);
  float cover=1.-smoothstep(27.,${range*range},dot(delta.xz,delta.xz));
  // Pendant shades throw most light downwards, with a narrow glow above.
  cover*=smoothstep(-1.74,.643,delta.y);
  vec3 L=delta*inversesqrt(max(.0001,d2));
  float facing=max(.0,dot(n,L));
  float bulb=step(128.,data.w);
  vec3 tint=mix(vec3(1.,.622,.326),vec3(.827,.971,1.),bulb);
  float falloff=cover*(data.w-128.*bulb)*.508/(d2+9.);
  float energy=(facing*.853+.147)*falloff;
  #ifdef LAMP_PAVEMENT
    if(lampPower.y>.5&&n.y>.623){
      vec3 halfVector=normalize(L+normalize(eye));
      float shine=max(.0,dot(n,halfVector));
      gloss+=tint*falloff*(.424*pow(shine,89.)+.139*pow(shine,19.));
    }
  #endif
  return tint*energy;
}
`
const apply=`
if(lampPower.x>.004){
  vec3 point=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
  if(cartCount>0){
    vec3 bounce=vec3(0.),wet=vec3(0.);
    vec3 norm=(vec4(normal,0.)*viewMatrix).xyz;
    for(int i=0;i<3;i++){
      if(i>=cartCount)break;
      rollingLight(i,point,norm,bounce,wet);
    }
    reflectedLight.directDiffuse+=bounce*lampPower.x*diffuseColor.rgb;
    totalEmissiveRadiance+=wet*lampPower.x;
  }
  vec2 tile=floor((point.xz-vec2(${left}.,${top}.))/${unit}.);
  vec2 uv=(tile+.5)/vec2(${width}.,${height*2}.);
  if(all(greaterThan(uv,vec2(.0)))&&all(lessThan(uv,vec2(1.,.5)))){
    vec4 first=textureLod(lampGrid,uv,0.)*255.;
    if(first.a>.5){
      vec2 center=(tile+.5)*${unit}.+vec2(${left}.,${top}.);
      vec3 n=(vec4(normal,0.)*viewMatrix).xyz;
      vec3 eye=cameraPosition-point;
      vec4 other=textureLod(lampGrid,uv+vec2(0.,.5),0.)*255.;
      vec3 shine=vec3(.0);
      vec3 warm=lantern(first,point,center,n,eye,shine);
      warm+=lantern(other,point,center,n,eye,shine);
      #ifdef LAMP_PAVEMENT
        if(lampPower.y>.5){
          float ripple=rainNoise(point.xz*vec2(32.,56.));
          float puddle=smoothstep(.248,.743,rainNoise(point.xz*1.6)*.346+rainNoise(point.xz*.394)*.654);
          totalEmissiveRadiance+=shine*lampPower.x*(.14+puddle)*(.42+ripple);
        }
      #endif
      reflectedLight.directDiffuse+=warm*lampPower.x*diffuseColor.rgb;
    }
  }
}
`
export class Lanterns{
  // Recolouring skin or hair clones the material and copies its compile
  // callback. The clone must inherit the program key, not a second light pass.
  private compiled=new WeakMap<T.Material['onBeforeCompile'],T.Material['customProgramCacheKey']>()
  private texture:T.DataTexture
  private power=new T.Vector2()
  private count={value:0}
  private poses=Array.from({length:3},()=>new T.Vector4())
  private colors=Array.from({length:3},()=>new T.Vector4())
  patrol(cars:Patrol[],time:number){
    this.count.value=Math.min(3,cars.length)
    for(let i=0;i<this.count.value;i++){
      const t=cars[i],q=t.fan[9]
      const beam=q?Math.min(15.7,Math.hypot(q.x-t.x,q.z-t.z)+.43):12
      const pulse=4.18+4.35*Math.pow(Math.sin((time+i*.153)*5*Math.PI),2)
      this.poses[i].set(t.x,groundY(t.x,t.z),t.z,0)
      this.colors[i].set(Math.sin(t.yaw),-Math.cos(t.yaw),pulse,Math.max(.163,beam))
    }
  }
  constructor(world:Pick<Campus,'lamps'>){
    const lamp=new T.DataTexture(lampData(world),width,height*2,T.RGBAFormat,T.UnsignedByteType)
    lamp.magFilter=lamp.minFilter=T.NearestFilter;lamp.needsUpdate=true
    this.texture=lamp
  }
  update(night:number,raining:boolean){this.power.set(night,raining?1:0)}
  attach(root:T.Object3D){
    root.traverse(obj=>{
      if(!(obj instanceof T.Mesh))return
      if(Array.isArray(obj.material))obj.material.forEach(m=>this.paint(m))
      else this.paint(obj.material)
    })
  }
  private paint(mat:T.Material){
    if(mat.transparent||!(mat instanceof T.MeshLambertMaterial||mat instanceof T.MeshStandardMaterial||mat instanceof T.MeshPhongMaterial))return
    const program=this.compiled.get(mat.onBeforeCompile)
    if(program){
      mat.customProgramCacheKey=program
      return
    }
    const prepare=mat.onBeforeCompile.bind(mat),key=mat.customProgramCacheKey()
    mat.customProgramCacheKey=()=>key+'|lanterns'
    mat.onBeforeCompile=(source,renderer)=>{
      prepare(source,renderer)
      source.uniforms.cartCount=this.count
      source.uniforms.cartPose={value:this.poses}
      source.uniforms.cartLight={value:this.colors}
      source.uniforms.lampGrid={value:this.texture}
      source.uniforms.lampPower={value:this.power}
      source.fragmentShader=(key==='rain-1'?'#define LAMP_PAVEMENT\n':'')+shader+source.fragmentShader.replace('#include <aomap_fragment>','#include <aomap_fragment>\n'+apply)
    }
    this.compiled.set(mat.onBeforeCompile,mat.customProgramCacheKey)
  }
}
