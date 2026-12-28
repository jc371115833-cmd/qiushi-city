import * as T from 'three'
import {TAU,cos,sin,rng,type V2} from '../../math'
import {padY} from '../../world/grades'
import {works,nozzles,poolLine,poolShow} from '../../world/buildings/libraryPools'

// A bench-operated water show. Both rings share one draw call and the same
// clock. Droplets remember the pressure at emission for their entire flight.
export function doubleFountain(){
  const {n,r}=nozzles,random=rng(782),origin:number[]=[],seed:number[]=[]
  for(const [i,p] of works.entries()){
    const y=padY(p.x,p.z)+poolLine+.073
    for(let j=0;j<n;j++){
      const a=j*TAU/n
      for(let k=0;k<246;k++){
        origin.push(p.x+r*cos(a),y,p.z+r*sin(a))
        seed.push(a,i,(k+.67*random())/246,random())
      }
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(origin,3))
  geo.setAttribute('seed',new T.Float32BufferAttribute(seed,4))
  const pump={value:new T.Vector2(0,4)},night={value:0},scale={value:1}
  const spray=new T.Points(geo,new T.ShaderMaterial({
    uniforms:{pump,night,scale},transparent:true,depthWrite:false,
    vertexShader:`
      uniform vec2 pump;
      uniform float scale;
      uniform float night;
      attribute vec4 seed;
      varying vec4 tint;
      void main(){
        float a=seed.x,basin=seed.y;
        float age=fract(pump.x/2.14+seed.z)*2.14;
        float birth=pump.x-age;
        float wave=sin(2.*a+(2.*basin-1.)*2.19*birth);
        float peak=smoothstep(.12,1.,cos(.86*birth-1.7*basin));
        float v=mix(2.33,5.28+2.19*basin,.5+.5*wave)+peak*1.13;
        float spread=(seed.w-.5)*(.032+.161*age);
        float up=v+spread;
        float end=(up+sqrt(up*up+1.43226))/9.81;
        float u=min(age,end),bounce=age-u;
        vec3 pos=position;
        pos.xz-=u*(1.06+spread)*vec2(cos(a+spread),sin(a+spread));
        pos.xz+=bounce*vec2(sin(62.*seed.z),cos(62.*seed.z));
        pos.y+=up*u-4.905*u*u+bounce*(.58+seed.w*.79-4.905*bounce);
        vec4 mv=modelViewMatrix*vec4(pos,1.);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp(scale*(35.+age*14.)/max(.11,-mv.z),1.,6.);
        float on=step(0.,birth)*step(pump.y,age)*step(position.y-.074,pos.y);
        vec3 cold=vec3(.41,.811,1.);
        vec3 lamp=mix(cold,vec3(1.,.788,.498),smoothstep(-.65,.85,sin(2.*a+1.3*birth+basin)));
        vec3 light=mix(vec3(.789,.943,1.),lamp,night)*(.82+seed.w*.26);
        tint=vec4(light,on*(.521-.099*age)*min(1.,scale*1.6));
      }`,
    fragmentShader:`
      varying vec4 tint;
      void main(){
        float falloff=1.-smoothstep(.103,.51,length(gl_PointCoord-.5));
        gl_FragColor=vec4(tint.rgb,tint.a*falloff);
      }`
  }))
  const viewport=new T.Vector4()
  spray.onBeforeRender=renderer=>{
    scale.value=Math.min(1.5,renderer.getCurrentViewport(viewport).w/778)
  }
  spray.visible=false
  let active=false
  return {spray,update(dt:number,dusk:number,hour:number,camera:V2,p?:V2&{action?:string}){
    const running=poolShow(hour,p)&&(camera.z+490)**2+camera.x**2<147**2
    const clock=pump.value
    if(!running&&!spray.visible)return
    clock.x=running&&!active?dt:clock.x+dt
    clock.y=running?0:clock.y+dt
    night.value=dusk
    spray.visible=clock.y<2.14
    active=running
  }}
}
