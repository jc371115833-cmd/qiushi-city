import * as T from 'three'
import {assemblyHeight} from './armorReveal'

// Every effect is driven by the same 0..1 fitting progress as the plates.
// No timers or world-space residue when the player teleports or disarms.
const surface=`
  varying vec2 st;
  void main(){
    st=uv;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`

const ground=`
  vec2 p=st*2.-1.;
  float radius=length(p);
  float a=atan(p.y,p.x);
  float open=smoothstep(0.,.22,fit);
  float r=radius/(.47+.53*open);
  float gap=fract(3.*a/6.28318-fit*.9);
  float teeth=fract(a*14.32394+fit*4.);
  float shade=smoothstep(.03,.12,gap)*(1.-smoothstep(.76,.97,gap));
  float track=band(r-.69,.009)*shade+band(r-.717,.004);
  track+=.65*band(r-.56,.051)*(1.-smoothstep(.08,.26,teeth));
  track+=band(r-.596,.008)+.51*band(r-.34,.012)*step(.37,fract(gap*2.));
  float spill=exp(-4.2*r*r)*.31+band(r-.66,.115)*.26;
  float wave=band(radius-.94*smoothstep(.64,1.,fit),.028)*smoothstep(.64,.76,fit);
  vec3 rgb=mix(amber,hot,clamp(track+wave,0.,1.));
  gl_FragColor=vec4(rgb,fade*min(.98,track+spill+wave));`

// A narrow travelling edge and three tapered arcs wrap around the actual
// character. The opaque skin occludes the far side of each arc.
const sweep=`
  float around=fract(st.x*3.-fit*1.58);
  float d=st.y-.5+.17*sin(st.x*12.56637+fit*6.28318);
  float head=smoothstep(.02,.14,around)*(1.-smoothstep(.17,.96,around));
  float line=band(d,.037)*head;
  float tail=band(d+.072,.011)*head;
  float glow=exp(-abs(d)*14.)*head;
  float dash=band(d-.11,.024)*step(.53,fract(st.x*72.-fit*4.));
  float strength=1.2*line+tail+.31*glow+.47*dash;
  gl_FragColor=vec4(mix(amber,hot,line),min(strength,1.)*fade);`

// The thin strips are expanded in view space so a spark keeps its width at
// grazing angles. Each is a deterministic sample of a curved approach to
// the chassis, followed by a short shower from the shoulder locks.
const streakVertex=`
  uniform float fit;
  attribute vec4 path;
  varying vec2 st;
  varying float heat;
  const float turn=6.283185;
  vec3 at(float t){
    float late=step(.5,path.w);
    float a=turn*path.x+(1.-late)*(2.14*t-.22);
    float r=mix(1.02+.58*path.z,.25+.13*path.y,t);
    float y=.04+(.41+1.29*path.y)*t+.39*sin(t*3.14159);
    r=mix(r,.23+t*(.24+.65*path.z),late);
    y=mix(y,1.43+.24*path.y+t*(.48+path.z)-t*t*1.1,late);
    return vec3(r*cos(a),y,r*sin(a));
  }
  void main(){
    st=uv;
    float late=step(.5,path.w);
    float t=(fit-mix(.015+.41*path.y,.67+.12*path.y,late))/mix(.29+.19*path.z,.22,late);
    float u=clamp(t-.12*(1.-uv.y),0.,1.);
    vec4 p=modelViewMatrix*vec4(at(u),1.);
    vec2 v=(mat3(modelViewMatrix)*(at(u+.01)-at(u))).xy;
    p.xy+=vec2(-v.y,v.x)*inversesqrt(max(1.e-8,dot(v,v)))*(uv.x-.5)*(.008+.009*path.z);
    heat=smoothstep(.0,.16,t)*(1.-smoothstep(.65,1.04,t));
    gl_Position=projectionMatrix*p;
  }`

const streaks=`
  float width=band(st.x-.5,.5);
  float point=width*st.y;
  gl_FragColor=vec4(mix(amber,hot,point),point*heat*fade);`

const flareVertex=`
  varying vec2 st;
  void main(){
    st=uv;
    vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);
    p.xy+=position.xy;
    gl_Position=projectionMatrix*p;
  }`
const flare=`
  vec2 p=st*2.-1.;
  float d=length(p*vec2(1.9,1.));
  float core=exp(-19.*d*d);
  float ray=exp(-abs(p.y)*56.)*band(p.x,.96);
  float halo=exp(-4.3*d*d);
  vec3 color=mix(vec3(.035,.54,1.),vec3(.88,1.,1.),core);
  gl_FragColor=vec4(color,(core+.36*halo+.9*ray)*power*fade);`

function paths(){
  const positions=[],uv=[],path=[],indices=[]
  for(let i=0;i<134;i++){
    const j=i*4, a=(i*.618034)%1, b=(.46+i*.39447)%1, c=(.18+i*.71311)%1
    for(let k=0;k<4;k++){
      positions.push(0,0,0)
      uv.push(k%2,k>>1)
      path.push(a,b,c,i<90?0:1)
    }
    indices.push(j,j+1,j+2,j+2,j+1,j+3)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setAttribute('path',new T.Float32BufferAttribute(path,4))
  g.setIndex(indices)
  return g
}

export class ArmorAssembly {
  readonly root=new T.Group()
  readonly height={value:0}
  private readonly progress={value:0}
  private readonly meshes:T.Mesh<T.BufferGeometry,T.ShaderMaterial>[]=[]
  private readonly scan=this.pass(new T.CylinderGeometry(.55,.55,.45,80,1,true),sweep)
  private readonly spark=this.pass(paths(),streaks,streakVertex)
  private readonly flashes=[-1,1].flatMap(side=>{
    const core=this.pass(new T.PlaneGeometry(1.3,.6),flare,flareVertex)
    const visor=this.pass(new T.PlaneGeometry(1.04,.36),flare,flareVertex)
    core.position.set(0,1.36,side<0?-.33:.25)
    visor.position.set(0,1.77,side<0?-.153:.175)
    return [core,visor]
  })
  constructor(){
    this.root.name='Lingxiao assembly'
    this.root.visible=false
    const pad=this.pass(new T.PlaneGeometry(2.66,2.66),ground)
    pad.rotation.x=-Math.PI/2
    pad.position.y=.076
    this.spark.frustumCulled=false
  }
  private pass(geometry:T.BufferGeometry,body:string,vertexShader=surface){
    const material=new T.ShaderMaterial({
      uniforms:{fit:this.progress,power:{value:1}},
      transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
      blending:T.AdditiveBlending,toneMapped:false,vertexShader,
      fragmentShader:`
        uniform float fit,power;
        varying vec2 st;
        ${body===streaks?'varying float heat;':''}
        const vec3 amber=vec3(1.,.198,.012),hot=vec3(1.,.866,.47);
        float band(float x,float w){return 1.-smoothstep(.0,w,abs(x));}
        void main(){
          float fade=smoothstep(.0,.085,fit)*(1.-smoothstep(.88,1.,fit));
          ${body}
          #include <colorspace_fragment>
        }`
    })
    const mesh=new T.Mesh(geometry,material)
    mesh.renderOrder=5
    this.root.add(mesh)
    this.meshes.push(mesh)
    return mesh
  }
  update(fit:number){
    this.progress.value=fit
    this.height.value=assemblyHeight(fit)
    this.root.visible=fit>0&&fit<1
    if(!this.root.visible)return
    const u=T.MathUtils.smoothstep(fit,.06,.96)
    this.scan.position.y=Math.max(.12,this.height.value)
    this.scan.scale.setScalar(.67+.44*Math.sin(Math.PI*u))
    const light=1.27*Math.exp(-(((fit-.14)/.081)**2))
    const lock=1.52*Math.exp(-(((fit-.91)/.058)**2))
    for(let i=0;i<this.flashes.length;i++){
      const flash=this.flashes[i]
      const power=i%2?lock:light
      flash.visible=power>.012
      flash.material.uniforms.power.value=power
    }
  }
  dispose(){
    for(const mesh of this.meshes){
      mesh.geometry.dispose()
      mesh.material.dispose()
    }
    this.root.removeFromParent()
  }
}
