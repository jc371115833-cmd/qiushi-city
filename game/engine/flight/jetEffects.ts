import * as T from 'three'
import {assemblyHeight} from './armorReveal'

// Local -Y on each socket points out of the nozzle. The histories below
// store *world* positions so a bank or abrupt turn leaves a curved wake.
const V=T.Vector3
const {sin,cos,PI}=Math
const smooth=T.MathUtils.smoothstep
const lifetime=.32, steps=22
const uvVertex=`
  varying vec2 st;
  void main(){
    st=uv;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`

function luminous(fragment:string,vertexShader=uvVertex){
  return new T.ShaderMaterial({
    vertexShader,fragmentShader:`
    uniform float clock, power, progress;
    varying vec2 st;
    float line(float d,float w){return 1.-smoothstep(0.,w,abs(d));}
    void main(){
      ${fragment}
      #include <colorspace_fragment>
    }`,
    uniforms:{clock:{value:0},power:{value:0},progress:{value:0}},
    side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    toneMapped:false,forceSinglePass:true
  })
}

const exhaust=`
  float x=st.x, t=st.y;
  float wind=sin(t*22.-clock*31.)*.54+sin(t*39.+clock*24.)*.32;
  x+=wind*.063*t;
  float cell=.5+.5*cos(t*34.-2.7*clock+wind*.4);
  float r=abs(x)/(.82-.54*t+.11*cell);
  float stream=exp(-9.*r*r);
  float inner=stream*(1.-smoothstep(.05,.82,t));
  float halo=exp(-2.8*x*x)*(.9+.1*wind);
  vec3 cold=vec3(.002,.135,1.);
  vec3 arc=mix(vec3(.016,.74,1.),vec3(.9,1.,1.),inner);
  vec3 color=mix(cold,arc,clamp(2.5*stream,0.,1.));
  float fade=(.33*halo+stream*(.93+.3*cell)+.27*inner)*(1.-smoothstep(.22,1.,t));
  gl_FragColor=vec4(color,fade*power);`

const wake=`
  float t=st.y;
  float x=st.x+.14*t*sin(clock*12.+t*16.);
  float strand=line(abs(x)-.38,.095)*(1.-t);
  float energy=exp(-14.*x*x)+.19*strand+.22*exp(-3.*x*x);
  gl_FragColor=vec4(mix(vec3(.12,.84,1.),vec3(.004,.14,.89),t),energy*power*pow(1.-t,1.8));`

// Each strip faces the camera around its own tangent. When flying toward
// the observer it narrows to a point, leaving the circular nozzle bloom.
const ribbonVertex=`
  attribute vec3 course;
  attribute float radius;
  varying vec2 st;
  void main(){
    st=uv;
    vec4 p=modelViewMatrix*vec4(position,1.);
    vec3 axis=mat3(modelViewMatrix)*course;
    vec3 side=cross(axis,normalize(p.xyz));
    p.xyz+=side*(radius*uv.x*inversesqrt(.00001+dot(side,side)));
    gl_Position=projectionMatrix*p;
  }`

class Ribbon {
  private pos=new T.BufferAttribute(new Float32Array(6*(steps+1)),3)
  private dir=new T.BufferAttribute(new Float32Array(6*(steps+1)),3)
  private width=new T.BufferAttribute(new Float32Array(2*(steps+1)),1)
  private uv=new T.BufferAttribute(new Float32Array(4*(steps+1)),2)
  readonly mesh:T.Mesh<T.BufferGeometry,T.ShaderMaterial>
  constructor(fragment:string){
    const geo=new T.BufferGeometry(),tris:number[]=[]
    for(let j=0;j<steps*2;j+=2)tris.push(j,j+1,j+2,j+2,j+1,j+3)
    geo.setIndex(tris)
    for(const [name,a] of Object.entries({position:this.pos,course:this.dir,radius:this.width,uv:this.uv}))
      geo.setAttribute(name,a.setUsage(T.DynamicDrawUsage))
    this.mesh=new T.Mesh(geo,luminous(fragment,ribbonVertex))
    this.mesh.frustumCulled=false
    this.mesh.renderOrder=4
  }
  pair(i:number,p:T.Vector3,dir:T.Vector3,r:number,t:number){
    for(let j=0;j<2;j++){
      const k=2*i+j
      this.pos.setXYZ(k,p.x,p.y,p.z)
      this.dir.setXYZ(k,dir.x,dir.y,dir.z)
      this.width.setX(k,r)
      this.uv.setXY(k,2*j-1,t)
    }
  }
  display(n:number,power:number,time:number){
    const {mesh}=this
    mesh.visible=n>=2&&power>.001
    if(!mesh.visible)return
    mesh.material.uniforms.power.value=power
    mesh.material.uniforms.clock.value=time
    mesh.geometry.setDrawRange(0,(n-1)*6)
    this.pos.needsUpdate=this.dir.needsUpdate=this.uv.needsUpdate=this.width.needsUpdate=true
  }
}

class Thruster {
  readonly stream=new Ribbon(exhaust)
  readonly trail=new Ribbon(wake)
  readonly outlet=new V()
  private direction=new V()
  private p=new V()
  private tangent=new V()
  private previous=Array.from({length:steps},()=>({p:new V(),at:-Infinity}))
  update(socket:T.Object3D,time:number,thrust:number,boost:number,id:number){
    socket.getWorldPosition(this.outlet)
    const axis=this.direction.set(0,-1,0).transformDirection(socket.matrixWorld)
    const surge=thrust*(1+.055*sin(39*time+3*id))
    const length=surge*(id<2?.97:.67)*(1+.78*boost)
    const span=(id<2?.142:.105)*(.61+.47*thrust)
    for(let j=0;j<=steps;j++){
      const t=j/steps
      this.p.copy(this.outlet).addScaledVector(axis,t*length)
      const r=span*(.72+.35*sin(PI*t)+.15*t)
      this.stream.pair(j,this.p,axis,r,t)
    }
    this.stream.display(steps+1,Math.min(1,thrust*2),time+id*.2)

    this.p.copy(this.outlet).addScaledVector(axis,.20*length)
    const samples=this.previous,head=samples[0]
    if(time<head.at||time-head.at>.18||head.p.distanceToSquared(this.p)>16||thrust<.02){
      for(const sample of samples)sample.at=-Infinity
    }
    if(time-head.at>=.016){
      const last=samples.pop()!
      last.p.copy(this.p)
      last.at=time
      samples.unshift(last)
    }
    let count=0
    for(const node of samples){if(time-node.at>lifetime)break;count++}
    const travel=count?this.p.distanceTo(samples[count-1].p):0
    for(let i=0;i<count;i++){
      const t=Math.min(1,(time-samples[i].at)/lifetime)
      const point=i===0?this.p:samples[i].p
      const ahead=i<2?this.p:samples[i-1].p
      const behind=samples[Math.min(count-1,i+1)].p
      this.tangent.subVectors(ahead,behind).normalize()
      this.trail.pair(i,point,this.tangent,span*(.54+.51*t),t)
    }
    this.trail.display(count,thrust*(.49+.35*boost)*smooth(travel,.35,2.25),time)
  }
}

const scan=`
  float v=st.y-progress;
  float cell=fract(st.x*54.+clock*.74);
  float ticks=line(cell-.5,.065)*line(v,.055);
  float beam=line(v,.006)+.32*line(v+.021,.002)+.24*line(v,.052);
  float afterglow=.15*line(v+.08,.115)*(.6+.4*cos(st.x*62.83+clock*5.));
  gl_FragColor=vec4(mix(vec3(1.,.11,.014),vec3(1.,.85,.4),min(1.,beam)),
    (beam+afterglow+.6*ticks)*power);`

const circle=`
  vec2 p=(st-.5)*2.;
  float r=length(p);
  float a=atan(p.y,p.x);
  float d=r-progress;
  float sectors=.45+.55*smoothstep(-.65,-.4,sin(8.*a-clock*3.5));
  float ridges=.86*line(d,.014)+.36*line(d,.065)+.28*line(d+.074,.007);
  float marks=sectors*line(d+.032,.027)*(.4+.6*line(fract(a*15.279+.8*clock)-.5,.093));
  float glow=.41*exp(-r*r*6.);
  float mask=1.-smoothstep(.96,1.,r);
  gl_FragColor=vec4(vec3(.012,.53,1.),(ridges+marks+glow)*power*mask);`

function particles(dust:boolean){
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(128*3),3).setUsage(T.DynamicDrawUsage))
  geometry.setAttribute('size',new T.BufferAttribute(new Float32Array(128*2),2).setUsage(T.DynamicDrawUsage))
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,toneMapped:false,blending:dust?T.NormalBlending:T.AdditiveBlending,
    vertexShader:`
      attribute vec2 size;
      varying float opacity;
      void main(){
        opacity=size.y;
        vec4 p=modelViewMatrix*vec4(position,1.);
        gl_PointSize=clamp(size.x*projectionMatrix[1][1]*420./max(.05,-p.z),1.,128.);
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying float opacity;
      void main(){
        vec2 p=2.*gl_PointCoord-1.;
        float r=length(p);
        if(r>1.)discard;
        ${dust?`
          float grain=.72+.18*sin(p.x*16.+sin(p.y*12.))+.1*cos(p.y*27.+p.x*17.);
          gl_FragColor=vec4(vec3(.64,.56,.45),opacity*grain*(1.-smoothstep(.12,1.,r)));
        `:`
          vec3 c=mix(vec3(.001,.17,1.),vec3(.76,1.,1.),exp(-16.*r*r));
          gl_FragColor=vec4(c,opacity*(.36*exp(-3.8*r*r)+.97*exp(-31.*r*r)));
        `}
        #include <colorspace_fragment>
      }`
  })
  const obj=new T.Points(geometry,material)
  obj.frustumCulled=false
  obj.renderOrder=dust?5:6
  return obj
}
type Cloud=ReturnType<typeof particles>
function dot(cloud:Cloud,i:number,p:T.Vector3,r:number,alpha:number){
  cloud.geometry.attributes.position.setXYZ(i,p.x,p.y,p.z)
  cloud.geometry.attributes.size.setXY(i,r,alpha)
}
function flush(cloud:Cloud,count:number){
  cloud.visible=count>0
  cloud.geometry.setDrawRange(0,count)
  cloud.geometry.attributes.position.needsUpdate=cloud.geometry.attributes.size.needsUpdate=true
}

export class JetEffects {
  readonly root=new T.Group()
  private motors=Array.from({length:4},()=>new Thruster())
  private column=new T.Mesh(new T.CylinderGeometry(.64,.64,2.27,56,1,true),luminous(scan))
  private halo=new T.Mesh(new T.PlaneGeometry(2,2),luminous(circle))
  private sparks=particles(false)
  private dust=particles(true)
  private feet=new V()
  private contact=new V()
  private point=new V()
  private impactAge=1
  private lastLanding=0

  constructor(){
    this.root.name='Jet effects'
    this.root.visible=false
    this.halo.rotation.x=-PI*.5
    this.halo.renderOrder=2
    this.column.renderOrder=3
    this.root.add(this.column,this.halo,this.sparks,this.dust)
    for(const motor of this.motors)this.root.add(motor.stream.mesh,motor.trail.mesh)
  }

  update(time:number,dt:number,jets:T.Object3D[],thrust:number,boost:number,assembly:number,landing:number,ground:number){
    const active=assembly>.001&&assembly<.999
    const hit=landing>.02&&this.lastLanding<=.02
    this.lastLanding=landing
    this.impactAge=hit?0:Math.min(1,this.impactAge+Math.max(dt,0))
    this.root.visible=jets.length>=4&&(thrust>.001||active||this.impactAge<.76)
    if(!this.root.visible)return
    let sparks=0,dust=0
    for(let i=0;i<4;i++){
      const m=this.motors[i]
      m.update(jets[i],time,thrust,boost,i)
      if(thrust>.01)dot(this.sparks,sparks++,m.outlet,(i<2?.43:.32)*(.75+.45*thrust),Math.min(1,2*thrust))
    }
    const feet=this.feet.copy(this.motors[0].outlet).lerp(this.motors[1].outlet,.5)
    if(hit)this.contact.set(feet.x,ground,feet.z)
    const p=this.point
    const fade=Math.min(1,assembly*8,(1-assembly)*6)
    const scanY=Math.max(.12,assemblyHeight(assembly))
    this.column.visible=active
    if(active){
      this.column.position.set(feet.x,ground+1.10,feet.z)
      const u=this.column.material.uniforms
      u.clock.value=time
      u.progress.value=(scanY+.035)/2.27
      u.power.value=fade*.82
      for(let i=0;i<78;i++){
        const a=2.4*i+time*(i%2===0?2:-2.4)
        const t=(i*.618+time*1.72)%1
        const radius=.56+.17*sin(i*21.45)-.23*t*t
        p.set(feet.x+radius*sin(a),ground+Math.max(.02,scanY+.64*t-.27),feet.z+radius*cos(a))
        dot(this.sparks,sparks++,p,.022+.049*(.5+.5*cos(3.9*i)),fade*sin(PI*t))
      }
    }
    const age=this.impactAge/.76
    const hover=thrust*(1-smooth(feet.y-ground,.06,1.68))
    const ring=this.halo
    ring.visible=age<1||hover>.015
    if(ring.visible){
      const u=ring.material.uniforms
      const pulse=age<1
      ring.position.copy(pulse?this.contact:feet)
      ring.position.y=(pulse?this.contact.y:ground)+.036
      ring.scale.setScalar(pulse?.4+2.65*(1-(1-age)**2):1.45)
      u.clock.value=time
      u.progress.value=pulse?.90:1.20
      u.power.value=pulse?(1-age)**1.55:hover*.75
    }
    if(age<1){
      for(let i=0;i<58;i++){
        const a=i*2.4, noise=.5+.5*sin(17.32*i)
        const r=.21+(2.02+.79*cos(i*7.1))*(1-(1-age)**2)
        p.set(this.contact.x+r*sin(a),this.contact.y+.065+age*(.12+.38*noise),this.contact.z+r*cos(a))
        dot(this.dust,dust++,p,(.34+.43*noise)*(.65+age),.31*(1-age)**1.6)
        if(i%2===0){
          p.y+=Math.max(0,age*(1.34+noise-3.4*age))
          dot(this.sparks,sparks++,p,.063+.069*noise,.93*(1-age)**3)
        }
      }
    }
    flush(this.dust,dust)
    flush(this.sparks,sparks)
  }
  dispose(){
    this.root.removeFromParent()
    for(const mesh of this.root.children)if(mesh instanceof T.Mesh||mesh instanceof T.Points){
      mesh.geometry.dispose()
      mesh.material.dispose()
    }
    this.root.clear()
  }
}
