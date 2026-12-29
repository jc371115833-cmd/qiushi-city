import * as T from 'three'
import { createWater } from '../../../engine/scene/grounds.js'
import { edgeDistance, mapFrame, segmentDistance } from '../../../engine/scene/campus.js'
import { random } from '../../../engine/scene/kit.js'

// Pack two independent ripple components and distance to the bank in one
// small repeating map. Only visit texels within an expanded edge rectangle.
function lakeField(shores,frame) {
  const n = 128, width = 8, step = frame.size / n
  const bytes = new Uint8Array(n*n*4)
  const roll = random(239)
  for (let i=0;i<bytes.length;i+=4) {
    bytes[i] = roll()*256
    bytes[i+1] = roll()*256
    bytes[i+3] = 255
  }
  const left = frame.x-frame.size/2+step/2, top = frame.z-frame.size/2+step/2
  for (const ring of shores) ring.forEach((a,i)=>{
    const b = ring[(i+1)%ring.length]
    const first = Math.max(0,Math.ceil((Math.min(a[0],b[0])-width-left)/step))
    const last = Math.min(n-1,Math.floor((Math.max(a[0],b[0])+width-left)/step))
    const start = Math.max(0,Math.ceil((Math.min(a[1],b[1])-width-top)/step))
    const end = Math.min(n-1,Math.floor((Math.max(a[1],b[1])+width-top)/step))
    for (let z=start;z<=end;z++) for (let x=first;x<=last;x++) {
      const j = (z*n+x)*4+2
      const distance = segmentDistance(left+x*step,top+z*step,a,b)
      bytes[j] = Math.max(bytes[j],255*(1-distance/width))
    }
  })
  const field = new T.DataTexture(bytes,n,n)
  field.wrapS = field.wrapT = T.RepeatWrapping
  field.magFilter = T.LinearFilter
  field.minFilter = T.LinearMipmapLinearFilter
  field.generateMipmaps = true
  field.needsUpdate = true
  return field
}

export function campusLake(scene,kit,shores) {
  // Keep the shared mirror, resolution, distant fallback, time and colliders.
  const group = new T.Group()
  scene.add(group)
  const update = createWater(group,kit,shores[0],{
    shores,
    elevation: 0.012,
    close: ({x,y,z}) => y<90 && shores.some(ring=>edgeDistance(x,z,ring)<108),
  })
  const mirror = group.children.find(child=>child.isReflector)
  const frame = mapFrame(shores.flat())
  const material = mirror.material
  material.uniforms.lakeField = { value:lakeField(shores,frame) }
  material.uniforms.lakeFrame = { value:new T.Vector3(frame.x,frame.z,frame.size) }
  material.vertexShader = `
    uniform mat4 textureMatrix;
    varying vec4 projected;
    varying vec3 lakeWorld;
    #include <common>
    #include <logdepthbuf_pars_vertex>
    void main() {
      projected = textureMatrix * vec4(position,1.0);
      lakeWorld = (modelMatrix * vec4(position,1.0)).xyz;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);
      #include <logdepthbuf_vertex>
    }`
  material.fragmentShader = `
    uniform sampler2D tDiffuse, lakeField;
    uniform float t, isNight;
    uniform vec3 lakeFrame;
    varying vec4 projected;
    varying vec3 lakeWorld;
    #include <logdepthbuf_pars_fragment>
    void main() {
      #include <logdepthbuf_fragment>
      vec2 p = lakeWorld.xz;
      vec2 a = mat2(.011,-.008,.004,.030)*p + vec2(.004,-.008)*t;
      vec2 b = mat2(.017,.018,-.011,.047)*p - vec2(.005,.013)*t;
      vec2 slope = (texture2D(lakeField,a).rg-.5)*.86 + (texture2D(lakeField,b).rg-.5)*.5;
      float bank = texture2D(lakeField,(p-lakeFrame.xy)/lakeFrame.z+.5).b;
      vec3 eye = cameraPosition-lakeWorld;
      float grazing = 1.-abs(normalize(eye).y);
      float fade = 1.-.7*smoothstep(45.,125.,length(eye));
      vec2 uv = projected.xy/projected.w + slope*vec2(.008,.019)*fade;
      vec3 reflected = texture2D(tDiffuse,clamp(uv,.001,.999)).rgb;
      vec3 tint = mix(vec3(.018,.067,.069),vec3(.002,.007,.018),isNight);
      tint += bank*mix(vec3(.032,.072,.041),vec3(.002,.011,.009),isNight);
      tint += (slope.y*.017 + smoothstep(.34,.68,slope.x)*.046)*fade*(1.-.88*isNight);
      vec3 light = mix(vec3(.21,.32,.34),vec3(.46,.58,.57),grazing*grazing);
      gl_FragColor = vec4(reflected*light*(1.-bank*.28)+tint,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
  return update
}
