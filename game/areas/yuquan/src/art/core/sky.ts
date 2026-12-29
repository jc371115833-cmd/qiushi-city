import * as T from 'three'
import {groundY} from '../../world/relief'
import {type Surfaces} from './surfaces'
import {clamp,smooth,lerp,max,cos,PI} from '../../math'
import {horizon} from '../landscape/horizon'
import type {Weather,Quality} from '../../environment'
import {setHallNight} from '../teaching/halls'

const vert=`
varying vec3 vDir;
void main(){
    vDir=position;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    gl_Position.z=gl_Position.w;
}`
const frag=`
uniform sampler2D sky;
uniform vec3 sun;
uniform vec3 horizon;
uniform float time;
uniform float night;
uniform float sunset;
uniform float cloudsCover;
varying vec3 vDir;
float hash(vec2 p){
  vec3 p3=fract(vec3(p.xyx)*.1031);
  p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
}
void main(){
  vec3 dir=normalize(vDir);
  float height=max(.0,dir.y);
  vec2 uv=vec2(atan(dir.z,dir.x)*.15915494+.37+time*.0003, .5+asin(min(height*.96+.06,1.))*.31831);
  vec3 pic=texture2D(sky,uv).rgb;
  float sunDot=max(.0,dot(dir,sun));
  vec3 azure=mix(vec3(.22,.51,.88),vec3(.012,.19,.48),smoothstep(.01,.83,height));
  float clouds=smoothstep(.15,.64,pic.r*.78+pic.g*.22);
  vec3 chroma=mix(vec3(.88,.954,1.08),vec3(1.22,.59,.24),sunset);
  vec3 col=mix(azure,mix(vec3(.78,.885,.99),vec3(1.,.97,.922),clouds)*chroma,clouds);
  col*=1.-sunset*.23;
  col+=vec3(.53,.32,.085)*pow(sunDot,6.)*(.23+sunset);
  col+=vec3(1.,.841,.525)*(pow(sunDot,85.)*.74+pow(sunDot,700.)+smoothstep(.99974,.99985,sunDot));
  vec3 midnight=mix(vec3(.035,.072,.167),vec3(.0023,.005,.027),sqrt(height))+clouds*.013;
  vec2 starUV=uv*vec2(920.,460.);
  float star=step(.995,hash(floor(starUV)))*(1.-smoothstep(.0,.24,length(fract(starUV)-.5)));
  midnight+=vec3(.7,.81,1.)*star*max(0.,height-.06);
  float moon=max(.0,dot(normalize(vec3(-.66,.51,-.76)),dir));
  midnight+=vec3(.53,.71,1.)*(.23*pow(moon,240.)+smoothstep(.99976,.99979,moon));
  vec3 grey=vec3(.38,.47,.556)*(.76+clouds*.456+pic.g*.183);
  col=mix(col,grey,cloudsCover*.94);
  midnight=mix(midnight,vec3(.031,.045,.078),cloudsCover*.78);
  col=mix(col,midnight,night);
  col=mix(horizon,col,smoothstep(-.048,.247,dir.y));
  gl_FragColor=vec4(col,1.);
  #include <colorspace_fragment>
}`
const color=(hex:string)=>new T.Color(hex)
export class Sky {
  sun=new T.DirectionalLight(0xffefcf,2.05)
  hemi=new T.HemisphereLight(0xe0edff,0xd6c2ab,1.7)
  fog=new T.FogExp2('#bedaef',.00265)
  orb:T.Mesh<T.SphereGeometry,T.ShaderMaterial>
  night=0
  dusk=0
  hour=9
  private bright=new T.Vector3()
  private horizontal=new T.Vector3()
  private vertical=new T.Vector3()
  private oldHour=-99
  private oldWeather:Weather='sun'
  private oldQuality=''
  private hills:ReturnType<typeof horizon>
  constructor(public scene:T.Scene,public renderer:T.WebGLRenderer,private s:Surfaces){
    scene.fog=this.fog
    const material=new T.ShaderMaterial({
      side:T.BackSide,depthWrite:false,depthTest:true,fog:false,
      uniforms:{sky:{value:s.sky},time:{value:0},sun:{value:new T.Vector3()},horizon:{value:this.fog.color},night:{value:0},sunset:{value:0},cloudsCover:{value:0}},
      vertexShader:vert,fragmentShader:frag
    })
    this.orb=new T.Mesh(new T.SphereGeometry(1050,42,24),material)
    // Draw behind the opaque scene. Depth rejection avoids shading the sky beneath every wall.
    this.orb.renderOrder=2000;this.orb.frustumCulled=false
    this.sun.shadow.normalBias=.036;this.sun.shadow.bias=-.00019
    this.sun.shadow.radius=1.18
    this.sun.shadow.camera.near=2;this.sun.shadow.camera.far=230
    this.sun.shadow.camera.updateProjectionMatrix()
    this.sun.castShadow=true
    renderer.shadowMap.type=T.PCFShadowMap
    renderer.shadowMap.enabled=true
    renderer.outputColorSpace=T.SRGBColorSpace
    scene.add(this.orb,this.hemi,this.sun,this.sun.target)
    this.hills=horizon(scene,this.fog)
    this.configure('auto')
    this.update(new T.Vector3(),9,0)
  }
  configure(quality:Quality){
    if(quality===this.oldQuality)return
    this.oldQuality=quality
    this.oldHour=-99
    const res=quality==='high'?3072:quality==='balanced'?1408:quality==='light'?896:1792
    const range=quality==='high'?53:quality==='light'?25:38
    const shadow=this.sun.shadow
    const size=Math.min(this.renderer.capabilities.maxTextureSize,res)
    shadow.mapSize.set(size,size);shadow.map?.dispose();shadow.map=null
    shadow.radius=quality==='high'?1.7:1.18
    const cam=shadow.camera
    cam.left=cam.bottom=-range;cam.top=cam.right=range;cam.updateProjectionMatrix()
    shadow.bias=quality==='light'?-.00037:-.00019
    this.fog.density=quality==='light'?.0032:.001725
  }
  update(camera:T.Vector3,hour:number,time:number,weather:Weather='sun'){
    this.hour=hour
    this.fog.density=lerp(this.oldQuality==='light'?.00221:.00113,.000765,clamp((camera.y-6)/86))
    if(weather==='rain')this.fog.density*=2.15
    if(weather==='mist')this.fog.density=lerp(.0097,.0045,clamp(camera.y/95))
    const u=this.orb.material.uniforms
    this.orb.position.copy(camera)
    u.time.value=time
    if(Math.abs(hour-this.oldHour)>.018||weather!==this.oldWeather){
      this.oldWeather=weather
      this.oldHour=hour
      const alt=Math.sin((hour-6.05)*Math.PI/12)
      const night=this.night=1-smooth((alt+.24)/.41)
      const dusk=this.dusk=(1-smooth((alt-.04)/.53))*(1-night)
      const angle=(hour-6)*PI/12
      this.bright.set(-.89+.38*cos(angle),max(.18,alt*.95+.05),cos(angle)).normalize()
      u.sun.value.copy(this.bright)
      u.night.value=night;u.sunset.value=dusk
      this.sun.color.set('#fff4e2').lerp(color('#ffac66'),dusk).lerp(color('#92bdff'),night)
      this.sun.intensity=lerp(2.48-dusk*.24,.726,night)
      this.hemi.intensity=lerp(1.57-dusk*.41,.847,night)
      this.hemi.color.set('#e3f2ff').lerp(color('#c8d8f7'),dusk).lerp(color('#7294ef'),night)
      this.hemi.groundColor.set('#cdc5b9').lerp(color('#d9a084'),dusk).lerp(color('#7c79a3'),night)
      this.fog.color.set('#bdddf1').lerp(color('#ffcb9b'),dusk).lerp(color('#203454'),night)
      this.s.windowLight.color.set('#8c9da8').lerp(color('#ffdb88'),night)
      const cover=weather==='rain'?.98:weather==='mist'?.623:0
      if(this.oldQuality==='high'){
        const day=(1-night)*(1-cover)
        this.sun.intensity*=1+.092*day
        this.hemi.intensity*=1-.051*day
        this.hemi.groundColor.lerp(color('#d3ae81'),.21*day)
        this.sun.color.lerp(color('#ffdfa7'),.16*day)
      }
      u.cloudsCover.value=cover
      if(cover){
        this.fog.color.lerp(color(weather==='rain'?'#a8becb':'#e8eee8'),cover*(1-.96*night))
        this.sun.intensity*=1-.76*cover
        this.hemi.intensity*=1+.24*cover
        this.hemi.groundColor.lerp(color('#9eb6c1'),cover*(1-night))
      }
      if(weather==='fall'){
        this.sun.color.lerp(color('#ffc88c'),.37*(1-night))
        this.fog.color.lerp(color('#f8deba'),.36*(1-night))
      }
      this.s.lawn.color.setRGB(weather==='fall'?.972:.475,weather==='fall'?.85:.949,weather==='fall'?.375:.59)
      setHallNight(night);this.hills(night,dusk,cover)
    }
    const t=this.sun.target.position,shadow=this.sun.shadow
    const base=groundY(camera.x,camera.z)
    t.set(camera.x,base+clamp((camera.y-base)*.63,0,20),camera.z)
    // Snap the light's two image axes, not the axes of the street grid.
    // Walking, climbing and crossing cambered roads then translate a fixed
    // shadow edge by whole texels even when the sun is oblique.
    const pitch=shadow.camera.right*2/shadow.mapSize.x
    const across=this.horizontal.set(this.bright.z,0,-this.bright.x).normalize()
    const up=this.vertical.crossVectors(this.bright,across)
    const snap=(v:number)=>Math.round(v/pitch)*pitch-v
    t.addScaledVector(across,snap(t.dot(across)))
    t.addScaledVector(up,snap(t.dot(up)))
    this.sun.position.copy(this.bright).multiplyScalar(117).add(t)
  }
}
