import * as T from 'three'
import type {Quality} from '../../environment'

// Estimate local sky visibility from the *existing* depth buffer. The
// architecture, cars and trees are not redrawn. Coordinates in the sampling
// kernel are camera-space metres, including when using the telephoto lens.
const vertexShader=`
varying vec2 screen;
void main(){
  screen=position.xy*.5+.5;
  gl_Position=vec4(position.xy,0.,1.);
}`

const view=`
varying vec2 screen;
uniform highp sampler2D depthImage;
uniform vec2 pixel;
uniform vec2 extent;
uniform vec2 lens;
uniform vec2 planes;
float distanceAt(vec2 p){
  float d=textureLod(depthImage,p,0.).x;
  return planes.x/(1.-d*(1.-planes.x/planes.y));
}
vec3 positionAt(vec2 p){
  float z=distanceAt(p);
  return vec3((2.*p-1.)*lens,-1.)*z;
}
float encodeDepth(float z){return min(.99999,log2(1.+z)*.14285714);}
`
const occlusion=view+`
vec3 tangentAt(vec2 p,vec2 delta,vec3 origin){
  vec3 a=positionAt(p+delta)-origin,b=origin-positionAt(p-delta);
  return abs(a.z)<abs(b.z)?a:b;
}
void main(){
  // Both centre and neighbours must land at full-size texel centres.
  vec2 p=(floor(screen/pixel)+.5)*pixel;
  vec3 origin=positionAt(p);
  float z=-origin.z;
  if(z>=84.){gl_FragColor=vec4(0.,1.,1.,1.);return;}
  vec3 dx=tangentAt(p,vec2(pixel.x,0.),origin);
  vec3 dy=tangentAt(p,vec2(0.,pixel.y),origin);
  vec3 n=normalize(cross(dx,dy));
  float metre=2.*lens.y*pixel.y*z;
  float r=min(78.*metre,.507+.044*min(z,47.));
  float radius=r/metre;
  float angle=6.2831853*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  vec2 dir=vec2(cos(angle),sin(angle));
  float visibility=0.;
  for(int i=0;i<20;i++){
    float a=(float(i)+.79)*.05;
    vec2 q=p+floor(dir*max(1.47,(.28+.72*a)*a*radius)+.5)*pixel;
    q=clamp(q,.5*pixel,1.-.5*pixel);
    vec3 delta=positionAt(q)-origin;
    float dd=dot(delta,delta);
    float fade=max(0.,1.-dd/(r*r));
    float cosine=dot(n,delta)*inversesqrt(dd+.000038);
    visibility+=fade*max(0.,cosine-.059);
    dir=mat2(-.73736888,.67549029,-.67549029,-.73736888)*dir;
  }
  float amount=min(.679,visibility*.113)*(1.-smoothstep(39.,84.,z));
  // Log depth in two 8-bit channels keeps this pass compatible with
  // devices without renderable floating-point textures.
  float key=encodeDepth(z)*255.;
  gl_FragColor=vec4(amount,floor(key)/255.,fract(key),1.);
}`
const composite=view+`
uniform sampler2D occlusionImage;
uniform sampler2D colourImage;
uniform float strength;
vec2 tap(vec2 uv,float weight,float key){
  vec3 s=texture2D(occlusionImage,uv).rgb;
  float err=abs(s.g+s.b/255.-key);
  float w=weight/(1.+err*err*235000.);
  return vec2(s.r*w,w);
}
void main(){
  vec3 rgb=texture2D(colourImage,screen).rgb;
  float z=distanceAt(screen);
  if(strength>.0&&z<84.){
    float key=encodeDepth(z);
    vec2 i=screen*extent-.5;
    vec2 f=fract(i);
    vec2 p=(floor(i)+.5)/extent;
    // Joint bilateral upsampling keeps the edge of a nearby shoe, spoke
    // or railing from dragging a dark halo across the pavement behind it.
    vec2 total=tap(p,(1.-f.x)*(1.-f.y),key);
    total+=tap(p+vec2(1.,0.)/extent,f.x*(1.-f.y),key);
    total+=tap(p+vec2(0.,1.)/extent,(1.-f.x)*f.y,key);
    total+=tap(p+1./extent,f.x*f.y,key);
    float occ=total.x/max(total.y,.34);
    float preserve=smoothstep(.65,1.,max(rgb.r,max(rgb.g,rgb.b)));
    rgb*=1.-occ*strength*(1.-.68*preserve)*vec3(1.02,.992,.911);
  }
  gl_FragColor=vec4(rgb,1.);
  #include <colorspace_fragment>
}`
const nearest={minFilter:T.NearestFilter,magFilter:T.NearestFilter,generateMipmaps:false} as const
function createPasses(samples:number){
  const z=new T.DepthTexture(1,1,T.UnsignedIntType)
  const frame=new T.WebGLRenderTarget(1,1,{...nearest,depthTexture:z,depthBuffer:true,samples,colorSpace:T.SRGBColorSpace})
  const shade=new T.WebGLRenderTarget(1,1,{...nearest,depthBuffer:false})
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
  const camera=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const uniforms={
    depthImage:{value:z},occlusionImage:{value:shade.texture},colourImage:{value:frame.texture},
    pixel:{value:new T.Vector2()},extent:{value:new T.Vector2()},lens:{value:new T.Vector2()},
    planes:{value:new T.Vector2()},strength:{value:1}
  }
  function pass(fragmentShader:string){
    const mat=new T.ShaderMaterial({vertexShader,fragmentShader,uniforms,depthTest:false,depthWrite:false,toneMapped:false})
    const triangle=new T.Mesh(geo,mat)
    triangle.frustumCulled=false
    return triangle
  }
  const contact=pass(occlusion),final=pass(composite)
  return {frame,shade,camera,uniforms,contact,final}
}

export class ContactLight{
  private passes?:ReturnType<typeof createPasses>
  private size=new T.Vector2()
  private samples=0
  private blend=1
  private recovery=0
  private fine=typeof matchMedia!=='function'||matchMedia('(pointer:fine)').matches
  active=false
  constructor(private renderer:T.WebGLRenderer){
    const gl=renderer.getContext() as WebGL2RenderingContext
    // Depth and colour attachments need the same sample count to resolve.
    const modes=(f:number)=>Array.from(gl.getInternalformatParameter(gl.RENDERBUFFER,f,gl.SAMPLES) as Int32Array??[])
    const colour=modes(gl.SRGB8_ALPHA8),depth=modes(gl.DEPTH_COMPONENT24)
    this.samples=[4,2].find(n=>colour.includes(n)&&depth.includes(n))??0
  }
  reset(){this.blend=1;this.recovery=0}
  private usesTarget(quality:Quality,w:number,h:number){
    return this.samples>0&&w>=8&&h>=8&&w*h<=4224000&&
      (quality==='high'||quality==='auto'&&this.fine)
  }
  compile(scene:T.Scene,eye:T.PerspectiveCamera,quality:Quality){
    const renderer=this.renderer,{x:w,y:h}=renderer.getDrawingBufferSize(this.size)
    if(!this.usesTarget(quality,w,h)){
      renderer.compile(scene,eye)
      return
    }
    // Three selects different programs for a linear target and the display.
    // Warm the actual scene pass and submit the work while the CPU builds campus.
    const saved=renderer.getRenderTarget()
    this.passes??=createPasses(this.samples)
    try{
      renderer.setRenderTarget(this.passes.frame)
      renderer.compile(scene,eye)
      renderer.getContext().flush()
    }finally{renderer.setRenderTarget(saved)}
  }
  private release(){
    this.active=false
    if(!this.passes)return
    const {frame,shade,contact,final}=this.passes
    frame.dispose();shade.dispose();contact.geometry.dispose()
    contact.material.dispose();final.material.dispose()
    this.passes=undefined
  }
  render(scene:T.Scene,eye:T.PerspectiveCamera,quality:Quality,budget:Quality,night:number){
    const renderer=this.renderer
    // Switching from a linear render target to the canvas in mid-race
    // would recompile every visible material for a different colour space.
    // Keep the target, skipping the expensive pass until the budget settles.
    if(quality==='auto'){
      if(budget==='balanced'||budget==='light'){
        this.recovery=210;this.blend=Math.max(0,this.blend-.091)
      }else if(this.recovery>0)this.recovery--
      else this.blend=Math.min(1,this.blend+.034)
    }
    const {x:w,y:h}=renderer.getDrawingBufferSize(this.size)
    if(!this.usesTarget(quality,w,h)){
      this.release()
      renderer.render(scene,eye)
      return
    }
    this.active=this.blend>0
    this.passes??=createPasses(this.samples)
    const {frame,shade,uniforms,contact,camera,final}=this.passes
    const m=eye.projectionMatrix.elements
    frame.setSize(w,h)
    shade.setSize(Math.ceil(w*.5),Math.ceil(h*.5))
    uniforms.extent.value.set(shade.width,shade.height)
    uniforms.pixel.value.set(1/w,1/h)
    uniforms.lens.value.set(1/m[0],1/m[5])
    uniforms.planes.value.set(eye.near,eye.far)
    uniforms.strength.value=(1.03-night*.29)*this.blend
    const saved=renderer.getRenderTarget(),auto=renderer.info.autoReset
    try{
      renderer.setRenderTarget(frame)
      renderer.render(scene,eye)
      renderer.info.autoReset=false
      if(this.active){
        renderer.setRenderTarget(shade)
        renderer.render(contact,camera)
      }
      renderer.setRenderTarget(saved)
      renderer.render(final,camera)
    }finally{
      renderer.info.autoReset=auto
      renderer.setRenderTarget(saved)
    }
  }
}
