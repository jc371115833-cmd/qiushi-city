import * as T from 'three'

// Keep a separate Mulberry32 sequence for each texture and particle stream.
// Changing a campus's scenery seed cannot alter the burst.
function rng(seed:number){
  return ()=>{
    seed=(seed+0x6d2b79f5)|0
    let v=Math.imul(seed^(seed>>>15),seed|1)
    v^=v+Math.imul(v^(v>>>7),v|61)
    return ((v^(v>>>14))>>>0)/4294967296
  }
}

// Shared, linearly filtered noise. Three octaves deform the edges of each
// billow as it rolls out of the flash, cools to smoke, and rises.
function turbulence(){
  const pixels=new Uint8Array(128*128),random=rng(682)
  for(let i=0;i<pixels.length;i++)pixels[i]=random()*256
  const map=new T.DataTexture(pixels,128,128,T.RedFormat)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.minFilter=map.magFilter=T.LinearFilter
  map.needsUpdate=true
  return map
}

function flecks(sparks:boolean){
  const count=sparks?68:17,random=rng(sparks?91:248)
  const geo=new T.InstancedBufferGeometry()
  const impulse:number[]=[],shape:number[]=[]
  geo.setIndex([0,1,2,2,3,0])
  geo.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
  for(let i=0;i<count;i++){
    const a=i*2.4,dy=2*random()-1,radial=Math.sqrt(1-dy*dy)
    const speed=sparks?3.2+random()*2.95:i===count-1?0:.45+.44*random()
    const delay=sparks?.094*random():speed?.17*random():0
    impulse.push(Math.cos(a)*radial*speed,dy*speed,Math.sin(a)*radial*speed,delay)
    shape.push(sparks?.012+.021*random():speed?.45+.33*random():1,random())
  }
  geo.setAttribute('impulse',new T.InstancedBufferAttribute(new Float32Array(impulse),4))
  geo.setAttribute('shape',new T.InstancedBufferAttribute(new Float32Array(shape),2))
  geo.instanceCount=count
  return geo
}

const cloudVertex=`
  attribute vec4 impulse;
  attribute vec2 shape;
  uniform float floorHit;
  varying float seed, t;
  void main(){
    t=(age-impulse.w)/(1.-impulse.w);
    float a=max(t,0.);
    seed=shape.y;
    vec3 v=impulse.xyz;
    v.y=mix(v.y,abs(v.y),floorHit);
    vec3 c=v*(1.-exp(-5.*a));
    c.y+=a*a*(1.12+.66*seed)+.15*floorHit;
    vec4 p=modelViewMatrix*vec4(c*span,1.);
    float radius=shape.x*(.26+.62*(1.-exp(-11.*a))+.23*a);
    p.xy+=position.xy*span*radius;
    st=position.xy;
    gl_Position=projectionMatrix*p;
  }`

const cloudFragment=`
  uniform sampler2D noiseMap;
  varying float seed, t;
  void main(){
    if(t<0.||dot(st,st)>1.)discard;
    vec2 u=st*3.7+vec2(2.,-4.8)*t+seed*115.;
    float n=texture2D(noiseMap,u/128.).r*.55+
      texture2D(noiseMap,(u*2.5+3.*t)/128.).r*.29+
      texture2D(noiseMap,(u*5.-7.*t)/128.).r*.16;
    float r=length(st)+.68*(.5-n);
    float a=(1.-smoothstep(.44,.94,r))*(1.-smoothstep(.39,.98,t));
    float cool=smoothstep(.25,.56,t+.18*(.5-n));
    float heat=clamp(1.36-.93*r-1.34*t+.37*(n-.5),0.,1.);
    vec3 c=mix(vec3(.39,.011,.002),vec3(1.,.18,.007),smoothstep(.04,.41,heat));
    c=mix(c,vec3(1.,.72,.053),smoothstep(.35,.69,heat));
    c=mix(c,vec3(1.,1.,.94),smoothstep(.68,.96,heat));
    vec3 smoke=mix(vec3(.038,.023,.021),vec3(.27,.24,.20),n*n);
    gl_FragColor=vec4(mix(c,smoke,cool),a*(1.-.76*cool));
    #include <colorspace_fragment>
  }`

const sparkVertex=`
  attribute vec4 impulse;
  attribute vec2 shape;
  uniform float floorHit;
  varying float t;
  void main(){
    t=(age-impulse.w)/(.38+.49*shape.y);
    float a=clamp(t,0.,1.);
    vec3 v=impulse.xyz;
    v.y=mix(v.y,abs(v.y)+.32,floorHit);
    vec3 c=v*a*(1.-.39*a);
    c.y-=1.56*a*a;
    vec4 p=modelViewMatrix*vec4(c*span,1.);
    vec3 velocity=v*(1.-.78*a)-vec3(0.,3.12*a,0.);
    vec2 axis=(modelViewMatrix*vec4(velocity,0.)).xy;
    axis*=inversesqrt(.0001+dot(axis,axis));
    float lengthwise=(position.y-1.)*(.081+.28*shape.y)*(1.-.76*a)*smoothstep(0.,.08,a);
    p.xy+=span*(axis*lengthwise+vec2(axis.y,-axis.x)*position.x*shape.x);
    st=position.xy;
    gl_Position=projectionMatrix*p;
  }`

const sparkFragment=`
  varying float t;
  void main(){
    if(t<0.||t>1.)discard;
    float f=1.-abs(st.x);
    vec3 c=mix(vec3(1.,.12,.003),vec3(1.,1.,.48),f*(1.-t));
    gl_FragColor=vec4(c,(1.-t*t)*(.52+.48*st.y)*(.5+.5*f));
    #include <colorspace_fragment>
  }`

const rippleVertex=`
  void main(){
    vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);
    st=position.xy;
    p.xy+=span*position.xy*(.44+2.12*(1.-pow(1.-min(1.,age*2.),2.)));
    gl_Position=projectionMatrix*p;
  }`

const rippleFragment=`
  void main(){
    float r=length(st);
    float line=1.-smoothstep(0.,.029,abs(r-.88));
    float ring=.32*(1.-smoothstep(0.,.072,abs(r-.83)))+
      .57*(1.-smoothstep(0.,.014,abs(r-.73)));
    float flash=(1.-smoothstep(.025,.24,age))*exp(-2.9*r*r);
    vec3 fire=mix(vec3(1.,.42,.07),vec3(1.,.98,.72),line);
    gl_FragColor=vec4(mix(fire,vec3(.92,.99,1.),flash),
      (line+ring)*(1.-smoothstep(.08,.46,age))+.91*flash);
    #include <colorspace_fragment>
  }`

function burst(flames:T.BufferGeometry,sparks:T.BufferGeometry,ring:T.BufferGeometry,map:T.Texture){
  const root=new T.Group()
  const uniforms={age:{value:0},span:{value:1},floorHit:{value:0},noiseMap:{value:map}}
  function layer(geometry:T.BufferGeometry,vertex:string,fragment:string,order:number){
    const material=new T.ShaderMaterial({
      uniforms,transparent:true,depthWrite:false,toneMapped:false,
      vertexShader:'uniform float age, span; varying vec2 st;\n'+vertex,
      fragmentShader:'uniform float age; varying vec2 st;\n'+fragment
    })
    const m=new T.Mesh(geometry,material)
    // The shader expands camera-facing quads beyond their unit bounds.
    m.frustumCulled=false
    m.renderOrder=order
    root.add(m)
    return m
  }
  root.visible=false
  layer(flames,cloudVertex,cloudFragment,6)
  const wave=layer(ring,rippleVertex,rippleFragment,7)
  const embers=layer(sparks,sparkVertex,sparkFragment,8)
  return {root,uniforms,wave,embers,start:-Infinity,duration:1}
}

// Overlapping palm shots can be only .21 seconds apart. Keep the previous
// smoke and embers alive independently of the short beam and its next hit.
export class ImpactEffects{
  readonly root=new T.Group()
  private next=0
  private slots:ReturnType<typeof burst>[]
  constructor(){
    const flames=flecks(false),sparks=flecks(true),ring=new T.PlaneGeometry(2,2),map=turbulence()
    this.slots=Array.from({length:5},()=>burst(flames,sparks,ring,map))
    this.root.name='Cannon impacts'
    for(const slot of this.slots)this.root.add(slot.root)
  }
  strike(time:number,end:T.Vector3,muzzle:T.Vector3,camera:T.Camera,ground:boolean,chest:boolean,power:number){
    const b=this.slots[this.next]
    this.next=(this.next+1)%this.slots.length
    b.start=time
    b.duration=chest?1.23:.91
    const distance=camera.position.distanceTo(end)
    const size=(chest?1.57:1)*(.88+.55*power)*T.MathUtils.clamp(distance*.044,1,2.3)
    const span=Math.min(size,Math.max(.065,distance*.26))
    b.uniforms.span.value=span
    b.uniforms.floorHit.value=ground?1:0
    // Lift contact out of a floor or wall, but never move a point-blank
    // burst behind the muzzle. Depth testing still hides occluded particles.
    b.root.position.copy(end).lerp(muzzle,Math.min(.34,.19*span/Math.max(.001,muzzle.distanceTo(end))))
    if(ground)b.root.position.y+=.075*span
  }
  update(time:number,reset:boolean){
    let active=false
    for(const b of this.slots){
      const age=(time-b.start)/b.duration
      b.root.visible=!reset&&age>=0&&age<1
      if(!b.root.visible){b.start=-Infinity;continue}
      active=true
      b.uniforms.age.value=age
      b.wave.visible=age<.46
      b.embers.visible=age<.91
    }
    this.root.visible=active
  }
}
