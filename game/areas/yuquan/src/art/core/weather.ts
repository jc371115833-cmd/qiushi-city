import {drape} from '../../world/relief'
import {sites} from '../../world/survey'
import {waterLevel} from '../../world/scenery/hollow'
import {pools as swimBasins,waterY} from '../../world/sports/swimming'
import type {pools} from '../sports/pools'
import {abovePad,padY} from '../../world/grades'
import * as T from 'three'
import {poolLine} from '../../world/buildings/libraryPools'
import {pond} from '../../world/scenery/jadePond'
import type {Surfaces} from './surfaces'
import type {Weather,Quality} from '../../environment'
import {indoors} from '../../world/shelter'
import type {Campus} from '../../world/campus'
import {rng} from '../../math'

const wetCommon=`
uniform float wet;
uniform float mirrorEnabled;
uniform mat4 mirrorVP;
uniform float rainTime;
uniform sampler2D mirrorSource;
varying vec3 rainPos;
float cloudHash(vec2 p){
  vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float rainNoise(vec2 p){
  vec2 v=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(cloudHash(v),cloudHash(v+vec2(1,0)),f.x),
             mix(cloudHash(v+vec2(0,1)),cloudHash(v+1.),f.x),f.y);
}
`
const wetMix=`
if(wet>.02){
  vec3 viewDir=normalize(cameraPosition-rainPos);
  vec2 u=rainPos.xz;
  vec4 proj=mirrorVP*vec4(rainPos,1.);
  vec2 uv=proj.xy/max(.01,proj.w)*.5+.5;
  float puddle=smoothstep(.33,.72,.38*rainNoise(u*1.6)+.62*rainNoise(u*.388));
  float angle=1.-smoothstep(0.,1.,viewDir.y);
  float glint=.042+puddle*.211+angle*.094+angle*angle*(.072+puddle*.132);
  float d=length(cameraPosition-rainPos);
  float detail=1.-smoothstep(12.,52.,d);
  vec2 drop=vec2(0.);
  if(detail>.02){
    vec2 cell=u*2.18;
    float k=cloudHash(floor(cell));
    float age=fract(rainTime*1.56+k*31.);
    vec2 center=fract(cell)-.5+.124*vec2(sin(k*13.),cos(k*23.));
    float r=length(center),delta=abs(r-age*.49);
    float r1=(1.-smoothstep(.008,.056,delta))*(1.-age)*step(.59,k)*puddle;
    drop=center*r1*.048*detail;
    outgoingLight+=r1*.026*detail;
  }
  if(mirrorEnabled>.5&&proj.w>0.){
    float rough=rainNoise(u*37.)-.5;
    uv+=drop+vec2(.00096,.0091)*rough*(1.8-puddle);
    uv+=vec2(.00034,.00125)*sin(u.xy*13.+rainTime*.9);
    vec3 bounce=texture2D(mirrorSource,clamp(uv,.002,.998)).rgb;
    float wide=1.-smoothstep(.43,.519,max(abs(uv.x-.5),abs(uv.y-.5)));
    outgoingLight=mix(outgoingLight*.696,bounce,wet*glint*wide);
  }else{
    outgoingLight=mix(outgoingLight*.733,fogColor,.25*glint);
  }
}
`

function drops(){
  const random=rng(86182)
  const count=2690,verts=[] as number[],weights=[] as number[]
  for(let i=0;i<count;i++){
    const u=random()*38,v=random()*24,w=random()*38,f=.186+random()*.74
    verts.push(u,v,w,u,v,w)
    weights.push(-f,f)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(verts,3))
  g.setAttribute('fallSpeed',new T.Float32BufferAttribute(weights,1))
  const m=new T.ShaderMaterial({
    uniforms:{rainClock:{value:0},light:{value:1}},transparent:true,depthWrite:false,
    vertexShader:`
      uniform float rainClock;
      uniform float light;
      attribute float fallSpeed;
      varying float alpha;
      void main(){
        vec3 span=vec3(38.,24.,38.);
        float speed=abs(fallSpeed);
        vec3 direction=vec3(1.7,-16.-speed*11.,1.1);
        vec3 start=position+direction*rainClock;
        vec3 point=cameraPosition+mod(start-cameraPosition+span*.5,span)-span*.5;
        float k=max(.0,fallSpeed);
        point+=k*direction*.021;
        float d=length(point-cameraPosition);
        alpha=light*(.32+.56*k)*smoothstep(1.,4.,d)*(1.-smoothstep(12.,21.,d))*step(.06,point.y);
        gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
      }`,
    fragmentShader:`
      varying float alpha;
      void main(){
        gl_FragColor=vec4(.76,.899,1.,alpha*.48);
      }`
  })
  const obj=new T.LineSegments(g,m)
  obj.frustumCulled=false;obj.renderOrder=36
  return obj
}

const reflectionRange=35
const basins=[
  {x:-7,z:-586,y:waterLevel,r:22},
  ...[sites.fountain,sites.libraryNorth,sites.librarySouth,sites.fei].map((p,i)=>({
    x:p.x,z:p.z,y:padY(p.x,p.z)+(i===0?pond.line:i<3?poolLine:.165),r:[10,18,18,12][i]
  })),
  ...swimBasins.map(p=>({x:p.x,z:p.z,y:padY(p.x,p.z)+waterY,r:p.length/2+4}))
]
export function nearWaterMirror(p:T.Vector3){
  for(const b of basins)if((b.x-p.x)**2+(b.z-p.z)**2<(reflectionRange+b.r)**2)return true
  return false
}

export class Rain {
  private mirror=new T.PerspectiveCamera()
  private target?:T.WebGLRenderTarget
  private vp={value:new T.Matrix4()}
  private tUniform={value:0}
  private enable={value:0}
  private wet={value:0}
  private tex={value:null as T.Texture|null}
  private streaks=drops()
  private flat:T.Material[]=[]
  private reflective:T.Material[]=[]
  private t=-20
  private gaze=new T.Vector3()
  private normal=new T.Vector3()
  private pavement=new T.Vector3()
  private prev=new T.Vector3()
  private basinHeight=-200
  private direction=new T.Vector3()
  private lastView=new T.Quaternion()
  constructor(s:Surfaces,private scene:T.Scene,private renderer:T.WebGLRenderer,private camera:T.PerspectiveCamera,private world:Campus,private lake:ReturnType<typeof pools>['mirror']){
    this.reflective=[s.asphalt,s.paving,s.court,s.gravel,s.water,...s.lawnStreets]
    this.flat=[...this.reflective,s.track,s.trackBase,s.trackPaint,s.lawn,s.floor,s.lines,lake.mat]
    for(const mat of this.reflective){
      mat.onBeforeCompile=shader=>{
        Object.assign(shader.uniforms,{
          wet:this.wet,mirrorVP:this.vp,mirrorEnabled:this.enable,
          mirrorSource:this.tex,rainTime:this.tUniform
        })
        shader.vertexShader='varying vec3 rainPos;\n'+shader.vertexShader.replace('#include <project_vertex>',`
          #include <project_vertex>
          rainPos=(modelMatrix*vec4(transformed,1.)).xyz;`)
        shader.fragmentShader=wetCommon+shader.fragmentShader.replace('#include <opaque_fragment>',wetMix+'\n#include <opaque_fragment>')
      }
      mat.customProgramCacheKey=()=> 'rain-1'
    }
    scene.add(this.streaks)
    this.streaks.visible=false
  }
  reset(){
    this.t=-20;this.enable.value=0;this.lake.level.value=-200;this.lake.map.value=null
    this.target?.dispose();this.target=undefined;this.tex.value=null
  }
  update(mode:Weather,q:Quality,time:number,night:number){
    const {camera,scene,renderer,streaks}=this
    const p=camera.position
    this.wet.value=mode==='rain'?1:0
    this.tUniform.value=time
    const rainy=mode==='rain',inside=indoors(p)
    const shelter=inside||this.world.ceiling(p.x,p.z,p.y,p.y+23)!==Infinity
    streaks.visible=rainy&&!shelter
    this.enable.value=0
    this.lake.level.value=-200
    let priority=reflectionRange,level=-200
    if(!inside&&abovePad(p)<29){
      const dir=camera.getWorldDirection(this.direction)
      for(const b of basins){
        const dx=b.x-p.x,dz=b.z-p.z,range=Math.hypot(dx,dz)
        if(p.y<=b.y+.13||range-b.r>=priority||dx*dir.x+dz*dir.z+dir.y*(b.y-p.y)<range*.59-b.r)continue
        priority=range-b.r;level=b.y
      }
    }
    const water=level>0
    if(!rainy&&!water)return
    streaks.material.uniforms.rainClock.value=time
    streaks.material.uniforms.light.value=.594-night*.185
    streaks.geometry.setDrawRange(0,q==='light'?2270:q==='high'?5380:3976)
    if(q==='light'&&!water||abovePad(p)>37||inside)return
    const width=q==='high'?906:q==='balanced'?416:q==='light'?288:548
    const height=Math.min(Math.round(width/camera.aspect),920)
    if(this.target&&(this.target.width!==width||this.target.height!==height))this.reset()
    if(!this.target){
      const target=this.target=new T.WebGLRenderTarget(width,height,{depthBuffer:true,stencilBuffer:false,generateMipmaps:false})
      target.texture.colorSpace=T.LinearSRGBColorSpace
      this.tex.value=target.texture
    }
    if(water){
      this.lake.level.value=level;this.lake.matrix.value=this.vp.value;this.lake.map.value=this.tex.value
    }else this.enable.value=1
    if(level!==this.basinHeight){this.basinHeight=level;this.t=-20}
    const interval=q==='high'?.044:q==='light'?.254:q==='balanced'?.157:.087
    if(this.t>=0&&time>=this.t&&time-this.t<interval&&this.prev.distanceToSquared(p)<1.15&&camera.quaternion.angleTo(this.lastView)<.14)return
    this.t=time;this.prev.copy(p);this.lastView.copy(camera.quaternion)
    const m=this.mirror
    const {x,z}=p,floor=water?level:drape(x,z)+.05
    const plane=water?this.pavement.set(0,1,0):this.pavement.set(drape(x-2,z)-drape(x+2,z),4,drape(x,z-2)-drape(x,z+2)).normalize()
    camera.getWorldDirection(this.gaze).reflect(plane)
    this.normal.set(0,1,0).applyQuaternion(camera.quaternion).reflect(plane)
    m.position.copy(p).addScaledVector(plane,-2*(p.y-floor)*plane.y)
    m.up.copy(this.normal)
    m.lookAt(this.gaze.add(m.position))
    m.fov=camera.fov;m.aspect=camera.aspect;m.zoom=camera.zoom;m.near=camera.near
    m.far=q==='high'?650:q==='balanced'?185:274
    m.updateProjectionMatrix()
    m.updateMatrixWorld(true)
    this.vp.value.multiplyMatrices(m.projectionMatrix,m.matrixWorldInverse)
    if(water){
      // Move the reflection camera's near clipping plane onto the lake.
      // Otherwise bridge piles, the bank and underground stairs fill the sky.
      const near=new T.Plane(plane,-level+.023).applyMatrix4(m.matrixWorldInverse)
      const c=new T.Vector4(near.normal.x,near.normal.y,near.normal.z,near.constant)
      const corner=new T.Vector4(Math.sign(c.x),Math.sign(c.y),1,1).applyMatrix4(m.projectionMatrixInverse)
      if(c.dot(corner)>.001){
        c.multiplyScalar(2/c.dot(corner))
        const v=m.projectionMatrix.elements
        v[2]=c.x;v[6]=c.y;v[10]=c.z+1;v[14]=c.w
        m.projectionMatrixInverse.copy(m.projectionMatrix).invert()
      }
    }
    const view=renderer.getRenderTarget(),auto=renderer.shadowMap.autoUpdate,drawRain=streaks.visible
    const flatState=this.flat.map(o=>o.visible)
    // Exclude the surfaces sampling this target. There is no recursion or feedback loop.
    this.flat.forEach(o=>o.visible=false)
    streaks.visible=false
    renderer.shadowMap.autoUpdate=false
    try{
      renderer.setRenderTarget(this.target);renderer.clear();renderer.render(scene,m)
    }finally{
      renderer.setRenderTarget(view)
      renderer.shadowMap.autoUpdate=auto
      streaks.visible=drawRain
      this.flat.forEach((o,i)=>o.visible=flatState[i])
    }
    return true
  }
}
