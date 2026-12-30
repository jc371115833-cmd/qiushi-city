import * as T from 'three'

// Denser tessellation near the crystal lets a long-range ray flare out
// smoothly from the small aperture, even when the endpoint is 170 m away.
function shaft(){
  const geometry=new T.CylinderGeometry(1,1,1,20,32).translate(0,.5,0).rotateX(Math.PI/2)
  const p=geometry.attributes.position
  for(let i=0;i<p.count;i++)p.setZ(i,Math.max(0,p.getZ(i))**3)
  return geometry
}
function beam(geometry:T.BufferGeometry,core:boolean){
  const mat=new T.ShaderMaterial({
    uniforms:{alpha:{value:0},clock:{value:0},run:{value:0},aperture:{value:.19}},
    transparent:true,depthWrite:false,toneMapped:false,
    vertexShader:`
      uniform float run,aperture;
      varying vec2 st;
      void main(){
        float f=position.z*run;
        st=vec2(uv.x*6.283185,f);
        vec3 p=position;
        p.xy*=mix(aperture,1.,smoothstep(0.,.44,f));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      uniform float alpha,clock;
      varying vec2 st;
      void main(){
        ${core?'gl_FragColor=vec4(.89,1.,1.,alpha);':`
          float twist=sin(st.x*4.+st.y*5.8-clock*32.);
          float ripple=pow(max(0.,cos(st.y*4.7-clock*36.)),5.);
          float shine=.36*pow(max(0.,twist),9.)+.31*ripple;
          vec3 tint=mix(vec3(.001,.27,1.),vec3(.39,1.,1.),shine+.13);
          gl_FragColor=vec4(tint,alpha*(.46+shine));`}
        #include <colorspace_fragment>
      }`
  })
  const mesh=new T.Mesh(geometry,mat)
  mesh.renderOrder=core?5:4
  return mesh
}

function iris(){
  const mat=new T.ShaderMaterial({
    uniforms:{clock:{value:0},charge:{value:0},shot:{value:0},heavy:{value:0}},
    transparent:true,depthWrite:false,toneMapped:false,
    vertexShader:`
      varying vec2 st;
      void main(){
        st=position.xy;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 st;
      uniform float clock,charge,shot,heavy;
      float arc(float d,float w){return 1.-smoothstep(0.,w,abs(d));}
      void main(){
        float r=length(st);
        if(r>1.)discard;
        float a=atan(st.y,st.x);
        float f=.81-.22*charge;
        float ticks=step(.28,sin(a*24.-clock*11.));
        float rim=arc(r-f,.029)*smoothstep(-.47,-.35,sin(6.*a+clock*5.));
        float bars=ticks*arc(r-f+.065,.035);
        float inner=arc(r-.64*f,.029)*smoothstep(-.38,-.18,sin(3.*a-clock*8.));
        float fuel=pow(.5+.5*cos(a*17.+sin(r*8.+clock*3.)),12.)*arc(r-f*.84,.36);
        float shock=arc(r-.84,.026)+.28*arc(r-.79,.106)+.61*arc(r-.66,.015);
        float light=exp(-9.*r*r)*(.75+.09*sin(39.*clock))+exp(-64.*r*r);
        float ready=(rim+.83*bars+inner+.66*fuel+.32*arc(r-f,.08))*(.62+.38*charge);
        float amount=shot>0.?shock:ready;
        float core=min(1.,light+inner*.67+shot*.48*shock);
        vec3 tint=mix(vec3(.002,.47,1.),vec3(.87,1.,1.),core);
        tint=mix(tint,vec3(1.,.63,.13),heavy*bars*(1.-step(.001,shot)));
        gl_FragColor=vec4(tint,min(1.,amount+light)*min(1.,shot>0.?shot*3.:.48+charge));
        #include <colorspace_fragment>
      }`
  })
  const mesh=new T.Mesh(new T.PlaneGeometry(2,2),mat)
  mesh.renderOrder=5
  return mesh
}

export class CannonEffects{
  readonly root=new T.Group()
  private charge=iris()
  private wave=iris()
  private pulse=new T.Group()
  private shell=beam(shaft(),false)
  private core=beam(this.shell.geometry,true)
  private beams=[this.core,this.shell]
  private axis=new T.Vector3(0,0,1)
  private line=new T.Vector3()
  constructor(){
    this.root.name='Cannon'
    this.pulse.add(...this.beams)
    this.root.add(this.charge,this.wave,this.pulse)
  }
  windup(time:number,camera:T.Camera,point:T.Vector3,chest:boolean,charge:number,first:boolean){
    const ring=this.charge
    ring.visible=charge>0
    if(!ring.visible)return
    const u=ring.material.uniforms
    u.clock.value=time;u.charge.value=charge;u.heavy.value=Number(chest)
    ring.position.copy(point)
    ring.quaternion.copy(camera.quaternion)
    ring.scale.setScalar((chest?.74:.29)*(first?.35:1)*(1+.31*charge))
  }
  fire(time:number,camera:T.Camera,point:T.Vector3,end:T.Vector3,chest:boolean,power:number,shot:number,first:boolean){
    const line=this.line.subVectors(end,point)
    const length=line.length()
    this.wave.visible=this.pulse.visible=shot>0&&length>.001
    this.root.visible=this.charge.visible||this.pulse.visible
    if(!this.pulse.visible)return
    line.normalize()
    this.pulse.position.copy(point)
    this.pulse.quaternion.setFromUnitVectors(this.axis,line)
    const amplitude=T.MathUtils.clamp(shot*3,0,1)
    const width=(chest?.176:.068)*(1+.77*power)*amplitude*(.94+.06*Math.sin(time*57))*(first?.48:1)
    for(const m of this.beams){
      const u=m.material.uniforms
      u.clock.value=time;u.run.value=length;u.alpha.value=amplitude
      u.aperture.value=first?.86:.19
      const radius=m===this.core?.49*width:width
      m.scale.set(radius,radius,length)
    }
    const ring=this.wave,u=ring.material.uniforms
    u.clock.value=time;u.shot.value=shot;u.heavy.value=Number(chest)
    ring.position.copy(point).addScaledVector(line,Math.min(length*.52,(1-shot)*(chest?2:1)))
    ring.quaternion.copy(camera.quaternion)
    ring.scale.setScalar((chest?.61:.27)*(1+.29*power)*(1+1.41*(1-shot))*(first?.46:1))
  }
}
