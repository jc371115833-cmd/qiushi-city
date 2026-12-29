import * as T from 'three'
import {Reflector} from 'three/addons/objects/Reflector.js'
import {Art,painted,pi} from './art'
import {random} from './campus'

// A reflection of this scene, projected onto the pond. No campus photo or
// environment capture is baked into the texture. The fallback uses the same
// irregular ripples, with a procedural canopy on devices without float targets.
const vertexShader=`
  uniform mat4 textureMatrix;
  varying vec4 reflection;
  varying vec3 point;
  void main(){
    reflection=textureMatrix*vec4(position,1.);
    point=(modelMatrix*vec4(position,1.)).xyz;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }
`
const fragmentShader=`
  uniform sampler2D tDiffuse;
  uniform float clock, dusk, night, useMirror;
  varying vec4 reflection;
  varying vec3 point;
  void main(){
    vec2 p=point.xz-vec2(316.,55.);
    vec3 eye=normalize(cameraPosition-point);
    float facing=clamp(eye.y,0.,1.);
    float fresnel=pow(1.-facing,2.);
    vec2 offset=p+vec2(sin(p.y*.6+clock*.5),cos(p.x*.9-clock*.4))*.4;
    vec2 ripple=vec2(
      sin(dot(offset,vec2(1.13,-.94))+clock*.98)+.63*cos(dot(offset,vec2(4.3,2.4))-clock*1.27),
      cos(dot(offset,vec2(.86,1.37))-clock*.92)+.5*sin(dot(offset,vec2(2.34,-5.2))+clock*1.6));
    float edge=smoothstep(.39,1.1,length((p+.45*ripple)/vec2(29.,50.)));
    float clouds=.5+.27*sin(offset.x*.52+offset.y*.42)+.23*cos(offset.y*.7-offset.x*.23);
    float shade=.78+.22*clouds;
    vec3 sky=vec3(.57,.76,.8)*(1.-dusk-night)+vec3(.95,.5,.31)*dusk+vec3(.048,.081,.15)*night;
    vec3 depths=vec3(.011,.293,.251)*shade*(1.-edge*.61);
    depths*=1.-.46*dusk-.895*night;
    vec3 trees=mix(vec3(.032,.083,.043),sky,clouds*.82);
    trees*=1.-.73*night;
    if(useMirror>.5){
      vec2 uv=reflection.xy/max(.001,reflection.w);
      vec2 wave=ripple*(.0031+.009*facing);
      trees=texture2D(tDiffuse,clamp(uv+wave,.003,.997)).rgb;
      trees=trees*.71+.29*texture2D(tDiffuse,clamp(uv-wave*.38,.003,.997)).rgb;
    }
    float across=smoothstep(0.,.5,abs(p.y)-2.1);
    depths*=.67+.33*across;
    vec3 water=mix(depths,trees*vec3(.71,.9,.94),.2+.56*fresnel+edge*.12);
    float high=smoothstep(1.42,1.55,ripple.x)*smoothstep(1.15,1.47,ripple.y);
    water+=sky*.36*high;
    gl_FragColor=vec4(water,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

export function pond(a:Art,mobile:boolean){
  const geometry=new T.PlaneGeometry(72,116)
  const shader={name:'Grove',vertexShader,fragmentShader,uniforms:{
    color:{value:null},textureMatrix:{value:new T.Matrix4()},tDiffuse:{value:null},
    clock:{value:0},dusk:{value:0},night:{value:0},useMirror:{value:0}
  }}
  const pool=new Reflector(geometry,{shader,textureWidth:mobile?320:640,textureHeight:mobile?256:448,
    clipBias:.002,multisample:0})
  pool.rotation.x=-pi/2
  pool.position.set(316,11.92,55)
  const {uniforms}=pool.material as T.ShaderMaterial
  const render=pool.onBeforeRender.bind(pool)
  let then=-1,lastPeriod=-1
  const lastEye=new T.Vector3(),lastDir=new T.Quaternion()
  pool.onBeforeRender=(renderer,scene,camera,...rest)=>{
    const at=camera.position
    const mirrored=renderer.shadowMap.enabled&&renderer.extensions.has('EXT_color_buffer_float')&&
      at.y>12&&Math.hypot(at.x-316,at.z-55)<135
    uniforms.useMirror.value=mirrored?1:0
    if(!mirrored){then=-1;return}
    const now=uniforms.clock.value,period=uniforms.dusk.value+2*uniforms.night.value
    // The projection stays attached to the surface between updates. Avoid a
    // second render pass for every ripple when standing on the bridge.
    const changed=at.distanceToSquared(lastEye)>.025||camera.quaternion.angleTo(lastDir)>.009
    if(then>=0&&now>=then&&Math.abs(lastPeriod-period)<.02&&now-then<(changed?(mobile?.097:.05):.45))return
    then=now;lastPeriod=period
    lastEye.copy(at);lastDir.copy(camera.quaternion)
    render(renderer,scene,camera,...rest)
  }
  a.scene.add(pool)
  return (time:number,dusk:number,night:number)=>{
    uniforms.clock.value=time
    uniforms.dusk.value=dusk
    uniforms.night.value=night
  }
}

export function boardwalk(a:Art){
  const rand=random(413)
  const grain=painted(768,512,c=>{
    c.fillStyle='#dbb698';c.fillRect(0,0,768,512)
    for(let i=0;i<2200;i++){
      const x=rand()*768,y=rand()*512
      c.strokeStyle=rand()<.56?'#74371638':'#fff8cc42'
      c.lineWidth=.4+rand()*1.6
      c.beginPath();c.moveTo(x,y)
      c.quadraticCurveTo(x+140,y+rand()*8-4,x+rand()*590,y+rand()*5-2);c.stroke()
    }
    for(let j=0;j<12;j++){
      const x=rand()*768,y=rand()*512
      for(let k=1;k<8;k++){
        c.strokeStyle='#68361a3d'
        c.beginPath();c.ellipse(x,y,5*k,1.24*k,.002*k,0,2*pi);c.stroke()
      }
    }
  })
  const wood=new T.MeshLambertMaterial({map:grain})
  for(let i=0;i<272;i++){
    const x=282.125+i*.25
    a.box(x,16,55,4.38,.2,.246,['#b98569','#ba886b','#bc8f73','#c49379'][Math.floor(rand()*4)],wood,pi/2)
    if(i%2)for(const s of [-1,1])a.part('post',x,16.101,55+1.86*s,.033,.004,.033,'#514437')
  }
  for(const s of [-1,1]){
    const z=55+2.12*s
    for(let i=0;i<34;i++){
      const x=283+i*2
      a.box(x,17.28,z,2,.12,.21,'#b0876e',wood)
      a.box(x,16.97,z,2,.135,.117,'#a5836e',wood)
      a.box(x,16.24,z,2,.112,.142,'#896c59',wood)
      for(let j=-3;j<=3;j++)a.box(x+j*.239,16.6,z,.074,.71,.082,'#a48266',wood)
    }
    for(let i=0;i<=34;i++){
      const x=282+i*2
      a.box(x,16.72,z,.2,1.52,.22,'#a27b61',wood)
      a.box(x,17.48,z,.31,.093,.31,'#bd987c',wood)
      a.box(x,17.54,z,.25,.033,.26,'#ad8e78',wood)
      a.box(x,16.25,z,.245,.28,.25,'#74533a')
    }
    a.box(316,15.75,z,68,.6,.31,'#684735')
    for(let i=0;i<5;i++)a.box(290+i*13,12.65,z,.55,6,.56,'#736c61')
  }
  for(let i=0;i<570;i++){
    const x=282+rand()*68,s=rand()>.5?1:-1
    const z=55+s*2*(1-rand()**2),size=.045+rand()*.085
    a.part('rock',x,16.113,z,size,.009,size*.53,
      ['#c29436','#eaac4a','#d9c061','#935544','#9e9447'][i%5],a.solid,rand()*pi)
  }
}
