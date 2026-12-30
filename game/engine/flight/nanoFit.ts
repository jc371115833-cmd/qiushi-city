import * as T from 'three'
import {guestRigOf} from '../avatar/guests'
import type {PoseControls} from '../avatar/pose'

// Measure the standing pilot once, before the tap or drop pose. All dimensions
// refer to the shell's local frame, with its origin at the soles. Hazumi's
// driver is hidden, so use her actual rendered face and sleeve anchors.
export function armorSize(actor:T.Object3D,ground:number,controls?:PoseControls){
  const guest=guestRigOf(actor)
  const face=actor.getObjectByName('HazumiJoint1')
  const head=actor.getObjectByName('head')
  const right=guest?.right.arm??controls?.right.arm??actor.getObjectByName('upperarm_R')
  const left=guest?.left.arm??controls?.left.arm??actor.getObjectByName('upperarm_L')
  const v=new T.Vector3()
  const scholar=actor.getObjectByName('Scholar')
  // The illustrated head is mounted lower than the generic eye controls.
  // Use the face mount in its own bind space, allowing for the chin guard.
  const eyes=guest?guest.faceCenter(v).y
    :face?face.localToWorld(v.set(0,1.47,0)).y
    :scholar?scholar.localToWorld(v.set(0,1.457,0)).y
    :head?head.getWorldPosition(v).y+.018
    :controls?controls.eyes.getWorldPosition(v).y:ground+1.74
  const span=face ? .23*face.getWorldScale(v).x
    :right&&left?right.getWorldPosition(v).distanceTo(left.getWorldPosition(new T.Vector3())):.34
  const height=T.MathUtils.clamp((eyes-ground)/1.74,.75,1.15)
  const width=T.MathUtils.clamp(.42+.58*height+.46*(span-.34),.84,1.14)
  return new T.Vector3(width,height,.45+.55*height)
}

// Both skins use the same metre-space wave, including when it runs backwards.
// Coordinates stay relative to the wearer when the world or camera turns.
export const pilotHiddenAt=.94

// Move the small chest activator onto the fixed breastplate as it forms.
// Return suit-local metres, preserving the measured height until contact.
export const seatedAt=.325
export const seating=(fit:number)=>T.MathUtils.smoothstep(fit,.163,seatedAt)
export function seatCore(center:T.Vector3,actor:T.Object3D,ground:number,fit:number,size?:T.Vector3){
  center.multiply(actor.scale)
  center.y+=actor.position.y-ground
  if(size)center.divide(size)
  const k=seating(fit)
  center.x*=1-k
  center.y=T.MathUtils.lerp(center.y,1.36,k)
  center.z=T.MathUtils.lerp(center.z,.198,k)
  return center
}
export class NanoFit {
  private readonly size={value:new T.Vector3(1,1,1)}
  private readonly origin={value:new T.Vector3()}
  private readonly facing={value:new T.Vector2()}
  private readonly progress={value:0}
  private readonly centerY={value:1.36}

  set(root:T.Object3D,ground:number,fit:number,centerY=1.36,size?:T.Vector3){
    if(size)this.size.value.copy(size)
    else this.size.value.setScalar(1)
    this.origin.value.set(root.position.x,ground,root.position.z)
    this.facing.value.set(Math.sin(root.rotation.y),Math.cos(root.rotation.y))
    this.progress.value=fit
    this.centerY.value=centerY
  }

  bind(shader:T.WebGLProgramParametersWithUniforms){
    shader.uniforms.nanoScale=this.size
    shader.uniforms.nanoOrigin=this.origin
    shader.uniforms.nanoFacing=this.facing
    shader.uniforms.nanoFit=this.progress
    shader.uniforms.nanoY=this.centerY
    shader.vertexShader=`
      uniform vec3 nanoOrigin,nanoScale;
      uniform float nanoFit;
      uniform vec2 nanoFacing;
      varying vec4 nanoPoint;
      vec3 nanoLocal(vec3 p){
        vec3 d=(modelMatrix*vec4(p,1.)).xyz-nanoOrigin;
        return vec3(dot(d.xz,vec2(nanoFacing.y,-nanoFacing.x)),d.y,dot(d.xz,nanoFacing))/nanoScale;
      }
    `+shader.vertexShader
    shader.fragmentShader=nanoField+shader.fragmentShader
  }
}

const nanoField=`
  varying vec4 nanoPoint;
  uniform float nanoFit,nanoY;
  // Interlocking hexes in the tangent plane. Stagger each little group
  // without a screen-space noise texture or an animated random seed.
  float nanoArrival(vec3 p,float zone,out float seam){
    vec2 uv=vec2(p.x+.58*p.z,p.y+.25*p.z)*52.;
    vec2 stepSize=vec2(1.,1.73205);
    vec2 a=mod(uv,stepSize)-stepSize*.5;
    vec2 b=mod(uv-stepSize*.5,stepSize)-stepSize*.5;
    vec2 cell=dot(a,a)<dot(b,b)?a:b;
    vec2 id=floor((uv-cell)*2.+.5);
    float grain=fract(52.982*fract(dot(id,vec2(.06711,.005837))));
    vec2 q=abs(cell);
    seam=smoothstep(.403,.493,max(q.x,dot(q,vec2(.5,.866025))));
    float t;
    if(zone>3.5){
      t=.538+.224*clamp(1.02-p.y,0.,1.03);
    }else if(zone>2.5){
      t=.292+min(.29,.36*length(p-vec3(0.,1.39,-.2)));
    }else if(zone>1.5){
      // Collar up the nape, crown over the brow, then visor to chin.
      float h=clamp((p.y-1.6)/.28,0.,1.);
      float wrap=smoothstep(-.083,.049,p.z);
      t=mix(.778+.064*h,.847+.075*(1.-h),wrap);
      // The seal across the eyes is a single rigid edge.
      return t+(grain-.5)*mix(.009,.001,wrap);
    }else if(zone>.5){
      t=.344+.222*clamp((1.5-p.y)/.74,0.,1.)+.035*(abs(p.x)-.23);
    }else{
      vec3 d=vec3(.64*p.x,.8*(p.y-nanoY),.45*max(0.,.15-p.z));
      t=.148+length(d);
      t=mix(.538+.224*max(0.,1.02-p.y),t,smoothstep(.99,1.15,p.y));
    }
    return t+(grain-.5)*.012;
  }
`
