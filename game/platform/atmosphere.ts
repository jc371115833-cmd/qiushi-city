import * as T from 'three'
import {readSky,graphics,type Climate} from './graphics'

// Shared renderer for the campuses with a fixed sun / dusk / night cycle.
// Rain lives in world space around the camera and is hidden inside buildings.
export function precipitation(scene:T.Scene,eye:T.Camera){
  if(readSky()!=='rain')return ()=>{}
  const fine=graphics()==='high'
  const count=fine?3100:1320
  const data=new Float32Array(count*6)
  const offsets=new Float32Array(count*2)
  const geometry=new T.BufferGeometry()
  let seed=65421
  const rand=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296)
  for(let i=0;i<count;i++){
    const x=rand()*30-15,y=rand()*21-6,z=rand()*30-15
    const length=.13+rand()*.29
    data.set([x,y,z,x,y,z],i*6)
    offsets[i*2+1]=length
  }
  geometry.setAttribute('position',new T.BufferAttribute(data,3))
  geometry.setAttribute('tail',new T.BufferAttribute(offsets,1))
  const clock={value:0}
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{clock},
    vertexShader:`uniform float clock;
      attribute float tail;
      varying float a;
      void main(){
        vec3 p=position;
        p.y=mod(position.y+6.-clock*12.6,21.)-6.;
        p.x=mod(position.x+15.-clock*1.1,30.)-15.;
        p.z=mod(position.z+15.+clock*.38,30.)-15.;
        p+=vec3(.086,1.,-.03)*tail;
        a=.39*(1.-smoothstep(4.,15.,length(p)));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`varying float a;
      void main(){gl_FragColor=vec4(.84,.91,1.,a);}`,
  })
  const drops=new T.LineSegments(geometry,material)
  drops.name='Campus rain'
  drops.frustumCulled=false
  scene.add(drops)
  return (seconds:number,inside:boolean)=>{
    drops.visible=!inside
    if(!inside){clock.value=seconds;drops.position.copy(eye.position)}
  }
}
export function skyLight(scene:T.Scene,sun:T.DirectionalLight,ambient:T.HemisphereLight,night:boolean){
  const weather=readSky()??'sun'
  const high=graphics()==='high'
  if(!night&&high){
    sun.intensity*=1.065
    ambient.intensity*=.97
    ambient.groundColor.lerp(new T.Color(0xc1b391),.26)
  }
  if(weather==='sun')return
  const fog=scene.fog
  if(fog instanceof T.FogExp2){
    fog.color.lerp(new T.Color(night?0x34465e:0xb8cbd3),.78)
  }
  scene.backgroundIntensity*=weather==='rain'?.57:.81
  sun.intensity*=weather==='rain'?.36:.52
  ambient.color.lerp(new T.Color(0xd0e2f2),.45)
}
// Day and night update the clear-sky density every frame. Apply weather
// last, retaining their height adjustment for the aerial camera.
export function weatherFog(fog:T.FogExp2,weather:Climate,height:number){
  if(weather==='sun')return
  fog.density=(weather==='rain'?.0031:.0074)*T.MathUtils.clamp(300/Math.max(1,height),.36,1)
}
export function finishMasonry(mat:T.MeshLambertMaterial){
  if(graphics()!=='high'||!mat.map)return
  mat.bumpMap=mat.map
  mat.bumpScale=.047
  mat.map.anisotropy=12
}
export function roadSurface<TMat extends T.MeshLambertMaterial>(mat:TMat){
  const rain=readSky()==='rain'
  const high=graphics()==='high'
  if(high&&mat.map){
    mat.bumpMap=mat.map;mat.bumpScale=.041
    mat.map.anisotropy=12
  }
  if(!rain)return mat
  mat.color.multiplyScalar(.69)
  mat.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float edge=pow(1.-max(0.,dot(normalize(vViewPosition),normal)),3.);
      float film=smoothstep(.19,.59,texture2D(map, vMapUv * .47).r);
      outgoingLight+=vec3(.18,.24,.29)*edge*(.41+.59*film);
      #include <opaque_fragment>`)
  }
  return mat
}
