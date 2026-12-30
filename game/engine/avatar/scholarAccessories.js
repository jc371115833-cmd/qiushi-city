import * as T from 'three'
import { clothInk, clothTrim, traceCloth } from './campusDetails.js'

// An open cuff has a thick folded edge, but a bent knuckle should only
// leave a fine warm line. Sink the outline slightly behind the skin.
const handInk = clothInk.clone()
handInk.color.setHex(0x724640)
handInk.customProgramCacheKey = () => 'campus-fingers'
handInk.onBeforeCompile = shader => {
  clothInk.onBeforeCompile(shader)
  shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>', `
    #include <project_vertex>
    float palm = 1. - smoothstep(.58,.675,abs(position.x)-position.y);
    mvPosition.xyz *= 1. + (.002 + .008*palm)/max(.001,-mvPosition.z);
  `)
}
export const outlines = [clothInk, handInk]

// Paint on the ungraded shoe so the piping, eyelets and laces move with
// the foot bones and keep their proportions for every available build.
// The white rubber has the same two shade bands as the jacket.
export const trainers = clothTrim.clone()
trainers.customProgramCacheKey = () => 'campus-trainers'
trainers.onBeforeCompile = shader => {
  clothTrim.onBeforeCompile(shader)
  paintTrainers(shader)
}
export const canvasTrainers = new T.MeshStandardMaterial({ vertexColors:true, roughness:.74, side:T.DoubleSide })
canvasTrainers.onBeforeCompile = paintTrainers
function paintTrainers(shader) {
  shader.vertexShader = 'attribute vec3 shoeCut; varying vec3 last;\n' + shader.vertexShader.replace(
    '#include <begin_vertex>', '#include <begin_vertex>\n last = shoeCut * 1000.;')
  shader.fragmentShader = 'varying vec3 last;\n' + shader.fragmentShader.replace(
    '#include <color_fragment>', `
    #include <color_fragment>
    vec3 accent = diffuseColor.rgb;
    vec3 rubber = vec3(.898,.863,.813);
    vec3 canvas = vec3(.843,.819,.798);
    float z = last.z;
    float x = abs(abs(last.x) - 113. - z*.148);
    float h = last.y + 1000. - 14.*smoothstep(157.,212.,z);
    float pitch = clamp(fwidth(h),.7,3.);
    float quarter = min(z+72.-.58*(h-44.), abs(z-13.+.64*(h-57.))-14.);
    float cap = 157.-z-.014*x*x;
    float eye = x-27.+.043*(z-42.);
    float instep = max(max(15.-z,z-112.),max(54.-h,eye));
    float tongue = 1.-smoothstep(-2.,1.,instep);
    float panel = 1.-smoothstep(-1.,2.,quarter);
    vec3 dye = mix(canvas,accent,panel);
    dye = mix(dye,vec3(.56,.57,.59),1.-smoothstep(-1.,2.,cap));
    float seam = min(abs(cap),abs(quarter));
    dye *= 1.-.40*(1.-smoothstep(.41,1.12+pitch,seam));
    float lace = abs(mod(z+9.+.17*x,19.)-9.5);
    float eyelet = length(vec2(eye+3.,lace));
    vec3 flap = mix(accent,canvas,.63);
    flap = mix(flap,accent*.37,1.-smoothstep(3.,5.,eyelet));
    flap = mix(flap,rubber,1.-smoothstep(1.35,3.9,lace));
    dye = mix(dye,flap,tongue);
    float piping = 1.-smoothstep(.8,1.5+pitch,abs(h-28.));
    float tread = smoothstep(9.-pitch,9.+pitch,h);
    vec3 sole = mix(vec3(.093,.080,.082),rubber,tread);
    sole *= 1.-.56*piping;
    diffuseColor.rgb = mix(sole,dye,smoothstep(31.-pitch,31.+pitch,h));
    `)
}

// A fitted backpack still shares its original index, UVs and normal
// attribute (the wardrobe uses the latter to recognise a cloned bag).
// Lift the metal rails above the padding and darken the webbing edges.
const packs = new WeakMap()
function fitPack(source) {
  if (packs.has(source)) return packs.get(source)
  const g = new T.BufferGeometry()
  Object.assign(g.attributes, source.attributes)
  g.setIndex(source.index)
  const p = source.attributes.position.clone(), c = source.attributes.color.clone()
  const hue = new T.Color(), webbing = new T.Color(0x463e3d)
  for (let i = 0; i < p.count; i++) {
    const z = p.getZ(i)
    if (z < .07) continue
    // Each of the two slider meshes in student.glb has 56 frame and 44
    // centre-bar vertices. The belt behind the rails remains visible.
    const slider = i < 1998 ? i-1447 : i-1998
    if (slider >= 0 && slider < 100) {
      hue.setHex(slider >= 56 ? 0xa69384 : z > .16 ? 0x574d4b : 0x4b413f)
      p.setZ(i,z+.004)
    } else {
      hue.fromBufferAttribute(c,i)
      hue.lerp(webbing,.57)
      hue.multiplyScalar(.78+.32*T.MathUtils.smoothstep(z,.146,.164))
    }
    c.setXYZ(i,hue.r,hue.g,hue.b)
  }
  g.setAttribute('position',p)
  g.setAttribute('color',c)
  packs.set(source,g)
  return g
}

const materials = new WeakMap()
export function paintDaypack(bag, active, natural = false) {
  if (active || natural) bag.geometry = fitPack(bag.geometry)
  for (const node of [bag,bag.getObjectByName('Binding')]) {
    let set = materials.get(node.material)
    if (!set && active) {
      const ink = clothTrim.clone()
      ink.onBeforeCompile = clothTrim.onBeforeCompile
      set = { original: node.material, ink }
      materials.set(ink,set)
      materials.set(node.material,set)
    }
    if (set) node.material = active ? set.ink : set.original
  }
  traceCloth(bag, active)
}
