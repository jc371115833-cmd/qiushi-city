import * as T from 'three'
import {Reflector} from 'three/addons/objects/Reflector.js'
import type {Art} from './art'
import {bridgeLength,crossing,spanLength} from './river-route'

export const waterY=-1.9

// Match the fog on the distant shore to the sky, including in the water
// reflection. The cylinder follows the observer and stays inside far=1100.
export function horizon(scene:T.Scene,fog:T.FogExp2){
  const strip=new T.CylinderGeometry(940,940,360,64,16,true)
  strip.translate(0,90,0)
  const {position}=strip.attributes
  const color=new T.BufferAttribute(new Float32Array(position.count*4),4)
  for(let i=0;i<color.count;i++){
    color.setXYZW(i,1,1,1,1-T.MathUtils.smoothstep(position.getY(i),27,262))
  }
  strip.setAttribute('color',color)
  const material=new T.MeshBasicMaterial({
    fog:false,vertexColors:true,transparent:true,side:T.BackSide,depthWrite:false
  })
  material.color=fog.color
  const haze=new T.Mesh(strip,material)
  haze.renderOrder=-1
  scene.add(haze)
  return haze
}

// The game keeps its ordinary sun and shadow material. Project a small
// mirror into it only for a close water-level view. Across the campus and
// in light mode a sky tint and ripples cost no second pass.
export function riverSurface(a:Art,mobile:boolean){
  const {north,south}=crossing
  const geometry=new T.PlaneGeometry(3400,503)
  const mesh=new Reflector(geometry,{
    textureWidth:mobile?320:640,textureHeight:mobile?256:384,clipBias:0,multisample:0
  })
  mesh.rotation.x=-Math.PI/2;mesh.position.set(0,waterY,north.z+250)
  mesh.receiveShadow=true
  const projector=mesh.material as T.ShaderMaterial
  const {textureMatrix,tDiffuse}=projector.uniforms
  projector.dispose()
  const water=new T.MeshPhongMaterial({color:'#287779',specular:'#91c1bf',shininess:40})
  mesh.material=water
  const clock={value:0},dusk={value:0},night={value:0},useMirror={value:0}
  const axis=new T.Vector2(south.x-north.x,south.z-north.z).normalize()
  const line=new T.Vector4(north.x,north.z,axis.x,axis.y)
  water.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{textureMatrix,tDiffuse,clock,dusk,night,useMirror,bridgeAxis:{value:line},
      span:{value:spanLength},lengthAlong:{value:bridgeLength}})
    const varying='varying vec3 river; varying vec4 projected;\n'
    shader.vertexShader=varying+'uniform mat4 textureMatrix;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      river=(modelMatrix*vec4(position,1.)).xyz;
      projected=textureMatrix*vec4(position,1.);
    `)
    shader.fragmentShader=varying+`
      uniform sampler2D tDiffuse;
      uniform float clock,dusk,night,useMirror,span,lengthAlong;
      uniform vec4 bridgeAxis;
    `+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 p=river.xz;
      vec3 eye=normalize(cameraPosition-river);
      float tilt=clamp(eye.y,0.,1.);
      float fresnel=pow(1.-tilt,2.);
      float t=clock;
      vec2 swell=p+.33*vec2(sin(.68*p.y+.35*t),cos(.44*p.x+.27*p.y-.4*t));
      vec2 ripples=vec2(
        sin(dot(swell,vec2(.75,1.29))-t)+.57*cos(dot(swell,vec2(2.36,-3.1))+1.71*t),
        cos(dot(swell,vec2(1.23,-.83))+.94*t)+.51*sin(dot(swell,vec2(4.5,.96))+1.35*t));
      float clouds=.57+.23*sin(swell.y*.39+swell.x*.16)+.18*cos(swell.y*.21-swell.x*.42);
      vec3 sky=vec3(.44,.65,.73)*(1.-dusk-night)+vec3(.96,.46,.24)*dusk+vec3(.033,.066,.15)*night;
      vec3 mirrored=sky*(.68+clouds*.3);
      if(useMirror>.5){
        vec2 uv=projected.xy/max(.001,projected.w);
        vec2 offset=ripples*vec2(.0025,.0048)*(.63+tilt);
        mirrored=texture2D(tDiffuse,clamp(uv+offset,.002,.998)).rgb;
        mirrored=mix(mirrored,texture2D(tDiffuse,clamp(uv-.47*offset,.002,.998)).rgb,.29);
      }
      // Contact shadows and short crescent ripples wrap around each pier.
      vec2 local=p-bridgeAxis.xy;
      float u=dot(local,bridgeAxis.zw);
      float v=dot(local,vec2(-bridgeAxis.w,bridgeAxis.z));
      float onBridge=step(0.,u)*step(u,lengthAlong);
      vec2 gap=vec2(abs(mod(u+span*.5,span)-span*.5)-1.46,abs(v)-3.46);
      float shore=length(max(gap,0.));
      float wash=(1.-smoothstep(.1,3.3,shore))*onBridge;
      float crest=smoothstep(.52,.94,sin(shore*6.+.8*ripples.x-2.35*t))*wash;
      float glints=smoothstep(1.16,1.51,ripples.x)*smoothstep(.84,1.35,ripples.y);
      outgoingLight*=.78+.21*clouds+.022*ripples.x;
      outgoingLight=mix(outgoingLight,mirrored*vec3(.74,.92,.96),.17+.55*fresnel);
      outgoingLight*=1.-.28*wash-.18*onBridge*(1.-smoothstep(1.7,7.,abs(v)));
      outgoingLight+=sky*(.4*glints+.23*crest);
      #include <opaque_fragment>
    `)
  }
  const reflect=mesh.onBeforeRender.bind(mesh)
  const eye=new T.Vector3(),rotation=new T.Quaternion()
  let last=-1,lastDusk=-1,lastNight=-1,aspect=0,frame=-1
  mesh.onBeforeRender=(renderer,scene,camera,...rest)=>{
    const at=camera.position
    const enabled=at.z>north.z-4&&at.y>waterY&&at.y<7&&renderer.shadowMap.enabled&&
      renderer.extensions.has('EXT_color_buffer_float')
    useMirror.value=enabled?1:0
    if(!enabled){last=-1;return}
    const now=clock.value,scale=camera.projectionMatrix.elements[0]
    const delta=camera.quaternion.angleTo(rotation),turned=delta>.022
    const moved=at.distanceToSquared(eye)>.08
    // Use a real-time interval here: the photo camera can move while the
    // simulation is paused. Always refresh on a large turn or a resize.
    const stamp=performance.now()
    const similar=Math.abs(lastDusk-dusk.value)<.02&&Math.abs(lastNight-night.value)<.02
    if(last>=0&&similar&&aspect===scale&&delta<.15&&
      stamp-last<(turned||moved?(mobile?88:52):235))return
    if(last>=0&&similar&&aspect===scale&&!turned&&!moved&&frame===now)return
    frame=now;last=stamp;lastDusk=dusk.value;lastNight=night.value;aspect=scale
    eye.copy(at);rotation.copy(camera.quaternion)
    reflect(renderer,scene,camera,...rest)
  }
  a.scene.add(mesh)
  return (time:number,evening:number,dark:number)=>{
    clock.value=time;dusk.value=evening;night.value=dark
  }
}
