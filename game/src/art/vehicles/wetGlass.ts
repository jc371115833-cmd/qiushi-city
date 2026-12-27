import * as T from 'three'
import {glassPosition,type Windshield,phaseOf,mountLeft,mountRight,tip,heel,rest,sweep} from './wipers'

// Points on the glass use the same local coordinates as the two pivot
// arms. Invert their sinusoidal motion to recover the last pass at each
// seed. A drop may reform only after its own point has been swept.
const frag=`
varying vec2 pane;
uniform float phase;
uniform float t;
uniform float light;
uniform float h;
uniform float halfWidth;
float rand(vec2 p){
  vec3 a=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
  a+=dot(a,a.yzx+33.33);
  return fract((a.x+a.y)*a.z);
}
float age(vec2 q,float mount){
  vec2 v=q-vec2(mount,0.);
  float r=length(v);
  if(r<${heel}||r>${tip}||v.y<.0)return 1.;
  float a=(atan(v.y,-v.x)-${rest})/${sweep};
  if(a<0.||a>1.)return 1.;
  float hit=acos(clamp(1.-2.*a,-1.,1.))*.15915494;
  return min(fract(phase-hit),fract(phase+hit));
}
vec2 drops(vec2 q,float size,float speed){
  vec2 cell=floor(q*size);
  float seed=rand(cell);
  vec2 centre=(cell+.19+.62*vec2(rand(cell+9.4),seed))/size;
  float dt=min(age(centre,${mountLeft}),age(centre,${mountRight}));
  float progress=fract(t*speed*(.26+seed*.48)+seed*25.);
  float show=smoothstep(.03,.21,dt-.37*seed)*smoothstep(.0,.11,progress)*(1.-smoothstep(.8,1.,progress));
  vec2 p=(q-centre)*size;
  p.y+=.134*pow(progress,4.);
  p.y*=.92-.26*progress;
  float radius=.046+.153*pow(rand(cell-48.),2.);
  float d=length(p)/radius;
  float edge=smoothstep(.71,.92,d)*(1.-smoothstep(.93,1.14,d));
  float spec=1.-smoothstep(.09,.52,length(p/radius-vec2(-.31,.44)));
  float body=1.-smoothstep(.58,.94,d);
  return vec2(body*.18+edge*.32+spec*.45,spec+edge*.43)*show;
}
void main(){
  vec2 q=pane;
  if(abs(q.x)>halfWidth*(1.-.084*q.y/h))discard;
  vec2 v=drops(q,26.,.52)+drops(q+vec2(.003,.012),49.,.69)*.75;
  float sheen=.038+.12*smoothstep(.82,1.,q.y/h);
  float streak=.04*pow(max(.0,cos(q.x*4.1+q.y*5.5)),9.);
  vec3 cold=vec3(.26,.52,.71)*light;
  vec3 shine=vec3(.74,.91,1.)*light;
  vec3 tint=mix(cold,shine,clamp(v.y,0.,1.));
  gl_FragColor=vec4(tint,min(.82,sheen+streak+v.x));
  #include <colorspace_fragment>
}`
export function wetGlass(k:Windshield){
  const {y,z,height,slope,half}=glassPosition(k)
  const mat=new T.ShaderMaterial({
    vertexShader:`varying vec2 pane;
      void main(){
        pane=position.xy;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:frag,
    transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false,
    uniforms:{phase:{value:0},t:{value:0},light:{value:1},h:{value:height},halfWidth:{value:half}}
  })
  mat.forceSinglePass=true
  const unit=new T.Mesh(new T.PlaneGeometry(2*half,height).translate(0,height/2,-.015),mat)
  unit.rotation.x=slope;unit.position.set(0,y,z);unit.renderOrder=100
  unit.visible=false;unit.name='挡风玻璃水滴'
  return {unit,update(wet:boolean,time:number,night:boolean){
    unit.visible=wet
    if(!wet)return
    mat.uniforms.phase.value=phaseOf(time)
    mat.uniforms.t.value=time
    mat.uniforms.light.value=night?.42:.93
  }}
}
