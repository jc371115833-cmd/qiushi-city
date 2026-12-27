import * as T from 'three'
import {clamp} from '../../math'
const LIMIT=8700
const vertexShader=`
attribute vec3 tint;
attribute float radius;
varying vec3 vTint;
void main(){
  vTint=tint;
  vec4 p=modelViewMatrix*vec4(position,1.);
  gl_Position=projectionMatrix*p;
  gl_PointSize=clamp(1075.*radius/max(3.,-p.z),1.,64.);
}`
const fragmentShader=`
varying vec3 vTint;
void main(){
  vec2 u=gl_PointCoord-.5;
  float r=length(u)*2.;
  if (r>1.) discard;
  vec3 corona=vTint*(.26+1.58*exp(-r*5.));
  vec3 core=vec3(.93,.84,.61)*exp(-r*r*110.);
  gl_FragColor=vec4(corona+core,(1.-r)*(1.-r));
  #include <colorspace_fragment>
}`

type Trail={x:number,y:number,z:number,vx:number,vy:number,vz:number,t:number,size:number,lifetime:number,color:T.Color}
// A short history of the ballistic path, densest at the head of each ember.
export class Sparks{
  private count=0
  private positions=new Float32Array(LIMIT*3)
  private colors=new Float32Array(LIMIT*3)
  private radius=new Float32Array(LIMIT)
  private geo=new T.BufferGeometry()
  obj:T.Points
  constructor(){
    for(const [name,buffer,n] of [['position',this.positions,3],['tint',this.colors,3],['radius',this.radius,1]] as const){
      this.geo.setAttribute(name,new T.BufferAttribute(buffer,n).setUsage(T.DynamicDrawUsage))
    }
    const mat=new T.ShaderMaterial({vertexShader,fragmentShader,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
    this.obj=new T.Points(this.geo,mat);this.obj.frustumCulled=false
    this.geo.setDrawRange(0,0)
  }
  add(q:Trail){
    const age=q.lifetime-q.t
    if(this.count+9>LIMIT)return
    const fade=clamp(q.t*1.423)
    for(let j=0;j<9;j++){
      const h=.017*j
      if(h>age)break
      const k=this.count,idx=k*3,l=(1-j*.082)*fade
      this.positions[idx]=q.x-h*q.vx
      this.positions[idx+1]=q.y-h*q.vy-h*h*1.62
      this.positions[idx+2]=q.z-h*q.vz
      this.colors[idx]=q.color.r*l;this.colors[idx+1]=q.color.g*l;this.colors[idx+2]=q.color.b*l
      this.radius[k]=q.size*l*(j===0?2.93:1.32)
      this.count++
    }
  }
  publish(){
    this.obj.visible=this.count>0
    if(this.count){
      this.geo.setDrawRange(0,this.count)
      for(const a of Object.values(this.geo.attributes))a.needsUpdate=true
      this.count=0
    }
  }
}
