import * as T from 'three'
import {TAU,cos,sin,rng,type V3} from '../../math'
import {padY} from '../../world/grades'
import {jade,lily,pond,spouts,bowls,inShallows} from '../../world/scenery/jadePond'
import type {Geo} from '../core/mesh'

const {x,z}=jade
const datum=padY(x,z)
const {start,up,out}=spouts

// Minimum and maximum ages of airborne drops. After closing the valve,
// existing drops continue through the rest of their arc.
export class PondWake{
  readonly jets={value:new T.Vector2(9,9)}
  readonly steps={value:Array.from({length:5},()=>new T.Vector4(0,0,-8,0))}
  readonly rain={value:0}
  private on=false
  private wet=false
  private step=0
  private last=-6
  private opened=0
  private closed=-6
  update(t:number,dt:number,active:boolean,rain:boolean,p?:V3){
    if(t<this.last){
      this.closed=-6;this.on=this.wet=false
      for(const s of this.steps.value)s.w=0
    }
    this.last=t
    this.rain.value=rain?1:0
    if(active!==this.on){
      this.on=active
      if(active)this.opened=t-dt
      else this.closed=t-dt
    }
    this.jets.value.set(active?0:t-this.closed,Math.max(0,t-this.opened))
    // Surface impulses use world positions and persist behind the runner.
    // Keep the last five rather than allocating geometry per footfall.
    if(p&&Math.abs(p.x-x)<10&&Math.abs(p.z-z)<10){
      const wet=inShallows(p)
      const last=this.steps.value[this.step]
      if(wet!==this.wet||wet&&Math.hypot(p.x-x-last.x,p.z-z-last.y)>.576){
        this.step=(this.step+1)%this.steps.value.length
        this.steps.value[this.step].set(p.x-x,p.z-z,t,wet?this.wet?.554:1:.682)
      }
      this.wet=wet
    }else this.wet=false
  }
}

export function jadeWater(metal:Geo,time:{value:number}){
  const wake=new PondWake()
  const r=rng(571)
  const drops:number[]=[],speed:number[]=[],fall:number[]=[]
  function add(a:number,d:number,h:number,v:number,rise:number,end:number,spread:number){
    const th=a+(r()-.5)*spread
    drops.push(x+d*cos(a),h,z+d*sin(a))
    speed.push(v*cos(th),rise,v*sin(th),r())
    fall.push(end)
  }
  for(let j=0;j<spouts.n;j++){
    const a=j/spouts.n*TAU
    metal.pole(x+spouts.r*cos(a),pond.line-.011,z+spouts.r*sin(a),.046,.031,.037,'#68695b',8)
    for(let i=0;i<196;i++){
      const k=i%3?.316:1.31
      add(a,spouts.r,start,out+(r()-.5)*.19*k,up+(r()-.5)*.181*k,pond.line,.043*k)
      speed[speed.length-1]=(i+r()*.738)/196
    }
  }
  const [lower,upper]=bowls
  for(let i=0;i<627;i++)
    add(TAU*r(),.018,lily.finial,.28+r()*.486,2.446+1.276*r(),upper.y+upper.h,.41)
  for(const [b,end] of [[upper,lower.y+lower.h],[lower,pond.line]] as const){
    for(let j=0;j<12;j++)for(let i=0;i<61;i++){
      const u=j*TAU/12+(r()-.5)*.055
      add(u,b.r*.962,b.y+b.h+.004,(b===upper?.322:.678)+r()*.216,.24+r()*.165,end,.137)
    }
  }
  const points=new T.BufferGeometry()
  points.setAttribute('position',new T.Float32BufferAttribute(drops,3))
  points.setAttribute('speed',new T.Float32BufferAttribute(speed,4))
  points.setAttribute('endY',new T.Float32BufferAttribute(fall,1))
  points.boundingSphere=new T.Sphere(new T.Vector3(x,2,z),5.4)
  const jets=new T.Points(points,new T.ShaderMaterial({
    uniforms:{t:time,scale:{value:1},night:{value:0},pump:wake.jets},transparent:true,depthWrite:false,
    vertexShader:`attribute vec4 speed;attribute float endY;
      uniform float t;uniform float scale;uniform vec2 pump;varying float opacity;varying float phase;
      void main(){
        float duration=(speed.y+sqrt(speed.y*speed.y+19.62*(position.y-endY)))/9.81;
        float u=fract(t/duration+speed.w);
        float age=u*duration;
        vec3 p=position+age*speed.xyz;p.y-=4.905*age*age;
        vec4 mv=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp(scale*(25.+16.*u)/max(.11,-mv.z),1.,7.);
        float lag=position.y>3.?0.:position.y>1.?1.13:.058;
        opacity=min(1.,scale*1.48)*(.523-.116*u)*step(pump.x,age+lag)*step(age+lag,pump.y);
        phase=speed.w;
      }`,
    fragmentShader:`varying float opacity;varying float phase;uniform float night;
      void main(){
        float d=length(gl_PointCoord-.5);
        vec3 color=mix(vec3(.784,.939,1.),vec3(.445,.822,.877),night);
        gl_FragColor=vec4(color*(.77+.35*phase),opacity*(1.-smoothstep(.14,.51,d)));
      }`
  }))
  // Keep the jet diameter in world units in the lower-resolution mirror.
  const viewport=new T.Vector4()
  jets.onBeforeRender=renderer=>{
    jets.material.uniforms.scale.value=Math.min(1.53,renderer.getCurrentViewport(viewport).w/794)
  }
  jets.position.y=datum
  return {jets,wake,update(t:number,night:number,camera:T.Vector3,active:boolean,dt:number,rain:boolean,visitor?:V3){
    wake.update(t,dt,active,rain,visitor)
    jets.material.uniforms.night.value=night
    jets.visible=wake.jets.value.x<1.863&&(camera.x-x)**2+(camera.z-z)**2<106**2
  }}
}
