import * as T from 'three'
import { bindComplexion, eyeSurface, skinDetail } from './complexion.js'
import { makeScholarFace, prepareScholar } from './scholarFace.js'
import { loadHair } from './hairCards.js'
import { illustratedPart, traceFace } from './illustration.js'
import { templates, heads } from '../../platform/identity.ts'
import { portraitSkin, portraitEyes } from './portraitSkin.js'
import { dawnSkin, dawnEyes } from './dawn.js'
import { shapeStudy } from './facePlanes.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { fitPart, releasePart } from '../../platform/faceFit.ts'
import { asset } from '../../assets/catalog.js'
import { faces as profiles, portraitPath } from './wardrobe.js'
export { defaultFace } from './wardrobe.js'

const url = (name) => asset('character/' + name)
export const faces = profiles.map((face, i) => ({ ...face, thumb: (look) => asset(portraitPath(look, i)) }))

const atlas = []
const studies = []
let studyMap, dawnMap
const animation = new WeakMap()

// The open lips look into an untextured cavity that intersects the neck.
// Bring its back wall in front of the neck and shade it once, before sharing
// the atlas. The lip rim and expression targets keep their original topology.
function lineMouth(geometry) {
  const { position, color } = geometry.attributes
  const ids = Uint16Array.from({ length: position.count }, (_, i) => i)
  const group = (i) => {
    while (i !== ids[i]) i = ids[i] = ids[ids[i]]
    return i
  }
  const triangles = geometry.index.array
  for (let i = 0; i < triangles.length; i += 3) {
    const first = group(triangles[i])
    ids[group(triangles[i + 1])] = ids[group(triangles[i + 2])] = first
  }
  // Vertex 2437 is on the inner wall in all four heads of heads.glb.
  const inside = group(2437)
  for (let i = 0; i < ids.length; i++) {
    if (group(i) !== inside) continue
    const x = position.getX(i), y = position.getY(i)
    const wall = 78 - 0.016 * x * x - 0.055 * (y + 13) ** 2
    position.setZ(i, Math.max(position.getZ(i), wall))
    color.setXYZ(i, 0.035, 0.008, 0.007)
  }
}

// A classic player and the crowd only need the base atlas. The editor can
// request the full library later without fetching the same mesh twice.
let loading, neutralHeads, skinAtlas, fallbackPainting
export async function loadPortraits(illustrated = true, family = 'library') {
  loading ??= preparePortraits().catch(error => {
    loading = undefined
    throw error
  })
  const library=family==='library'
  const details=library||family==='realistic'||family==='study'
  const [,scholar]=await Promise.all([
    loading,
    illustrated && prepareScholar(),
    (library||family==='classic') && loadHair(),
    details && loadStudies(),
    (library||family==='realistic') && (skinAtlas??=read('portrait-atlas.png')
      .then(map=>{studyMap=map}).catch(()=>{skinAtlas=undefined})),
  ])
  // The painting is only used when the original layered faces cannot load.
  if(illustrated&&!scholar){
    await Promise.all([loadStudies(),fallbackPainting??=read('dawn.png')
      .then(map=>{dawnMap=map}).catch(()=>{fallbackPainting=undefined})])
  }
}

function loadStudies(){
  return neutralHeads??=new GLTFLoader(manager).loadAsync(url('studies.glb')).then(({scene})=>{
    for(const node of scene.children){
      const p=node.geometry.attributes.position
      taperNeck(p)
      studies[Number(node.name.slice(5))]=p
    }
  }).catch(()=>{neutralHeads=undefined})
}

// Optional details cannot hold the campus loading manager open, or report
// a missing eyebrow texture as a failed map.
const manager = new T.LoadingManager()
const loader = new T.TextureLoader(manager)
async function read(name) {
  const map = await loader.loadAsync(url(name))
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}

async function preparePortraits() {
  const [{ scene }, iris, lash, skins, brows] = await Promise.all([
    new GLTFLoader(manager).loadAsync(url('heads.glb')),
    read('iris.jpg'),
    read('lashes.png'),
    Promise.all(faces.map((face) => read('skin-' + face.skin + '.jpg'))),
    Promise.all(faces.map((face) => read('brow' + face.brow + '.png'))),
  ])
  const strands = (map) =>
    new T.MeshStandardMaterial({
      map,
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      roughness: 0.8,
      alphaTest: 0.035,
      forceSinglePass: true,
    })
  const lashes = strands(lash)
  // Keep a fine lower lash line and soften the drawn ends of the brows.
  lashes.onBeforeCompile = (shader) => {
    shader.vertexShader = 'varying float vLash;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nvLash = mix(.29,.96,smoothstep(43.,48.,position.y));',
    )
    shader.fragmentShader = 'varying float vLash;\n' + shader.fragmentShader.replace(
      '#include <alphatest_fragment>', 'diffuseColor.a *= vLash;\n#include <alphatest_fragment>',
    )
  }
  const eyes = eyeSurface(iris)
  const pores = skinDetail()
  for (const [i] of faces.entries()) {
    const brow = strands(brows[i])
    brow.onBeforeCompile = (shader) => {
      shader.vertexShader = 'varying float vBrow;\n' + shader.vertexShader.replace(
        '#include <begin_vertex>', '#include <begin_vertex>\nvBrow = .08 + .94*smoothstep(8.,20.,abs(position.x));',
      )
      shader.fragmentShader = 'varying float vBrow;\n' + shader.fragmentShader.replace(
        '#include <alphatest_fragment>', 'diffuseColor.a *= vBrow;\n#include <alphatest_fragment>',
      )
    }
    const skin = new T.MeshStandardMaterial({
      map: skins[i],
      vertexColors: true,
      normalMap: pores,
      normalScale: new T.Vector2(.24, .24),
      roughness: 0.59,
      color: ['#f9f6f5', '#ded2ce', '#f4efee', '#f9f0ec'][i],
    })
    // Compensate for each atlas tint before applying the chosen skin shade.
    const collarTone = new T.Color(faces[i].tone).multiplyScalar(0.56)
    collarTone.r /= skin.color.r
    collarTone.g /= skin.color.g
    collarTone.b /= skin.color.b
    bindComplexion(scene.getObjectByName('Skin' + i).geometry, skin, i, collarTone)
    atlas[i] = ['Skin', 'Eyes', 'Brows', 'Lashes'].map((name, k) => {
      const mesh = scene.getObjectByName(name + i)
      if (name === 'Skin') {
        lineMouth(mesh.geometry)
        taperNeck(mesh.geometry.attributes.position)
      }
      if (name === 'Brows') {
        // The source brow cards are only 3–4 mm deep at the arch. Give
        // the inner hairs more height without widening the fine tail.
        const { position } = mesh.geometry.attributes
        for (let j = 0; j < position.count; j++) {
          const x = Math.abs(position.getX(j)), y = position.getY(j)
          const arch = 1 - T.MathUtils.smoothstep(Math.abs(x - 33), 5, 24)
          const centre = 47 + [11.3, 12, 13.4, 10.6][i] - [2.1, 2.1, 4.2, 2.4][i] * (1 - arch)
          const spread = [.39, .1, .42, .52][i] * (1 - T.MathUtils.smoothstep(x, 36, 51)) + (i === 0 ? .55 * arch : 0)
          const inner = 1 - T.MathUtils.smoothstep(x, 12, 30)
          const tail = T.MathUtils.smoothstep(x, 33, 52)
          const lift = 1.02 + 1.1 * inner + [-1.22,-.66,1.56,1.53][i] * tail
          position.setY(j, y + (y - centre) * spread + lift)
          position.setZ(j, position.getZ(j) + 1.01)
        }
      }
      // GLTFLoader keeps target names on the imported mesh. Retain them when
      // rebuilding an actor from the shared geometry after a face change.
      for (const [label, id] of Object.entries(mesh.morphTargetDictionary ?? {})) {
        mesh.geometry.morphAttributes.position[id].name = label
      }
      return { name, geometry: mesh.geometry, material: [skin, eyes, brow, lashes][k] }
    })
  }
}

function taperNeck(p) {
  for (let i=0;i<p.count;i++) {
    const fade = T.MathUtils.smoothstep(-p.getY(i),54,74)*(1-T.MathUtils.smoothstep(p.getZ(i),5,22))
    p.setX(i,p.getX(i)*(1-.16*fade))
  }
}

// The six neutral meshes share the UVs, blink and smile tracks of their
// source. Keep the original rest attribute for lip colour and the eye area.
const sculpts = new WeakMap()
const inkParts = new WeakMap()
const natural = new WeakMap()
const irises = new WeakMap()
const gardenSkin = new WeakMap(), gardenEyes = new WeakMap()
const dawn = new WeakMap()
function study(part, profile) {
  if (profile?.template == null) return part
  const painted = profile.anime && dawnMap && studies[profile.template]
  if (part.name !== 'Skin') {
    if (painted && part.name === 'Eyes') {
      if (!dawn.has(part)) dawn.set(part,dawnEyes(part,profile.template))
      return dawn.get(part)
    }
    if (profile.realistic) {
      if (part.name !== 'Eyes') return part
      const eyes=profile.natural ? gardenEyes : irises
      if (!eyes.has(part)) eyes.set(part,portraitEyes(part,profile.base,profile.natural))
      return eyes.get(part)
    }
    if (!inkParts.has(part)) inkParts.set(part, illustratedPart(part,profile.base))
    return inkParts.get(part)
  }
  const source = studies[profile.template]
  if (templates[profile.template]?.base !== profile.base || !source ||
      source.count !== part.geometry.attributes.position.count) return part
  const cache = painted ? dawn : profile.natural ? gardenSkin : profile.realistic ? natural : sculpts
  if (cache.has(source)) return cache.get(source)
  const geometry = part.geometry.clone()
  const p = geometry.attributes.position
  // Retain the inner lining, already corrected in lineMouth.
  const color = geometry.attributes.color
  for (let j=0;j<p.count;j++) {
    if (color.getX(j) > .1) p.copyAt(j,source,j)
  }
  shapeStudy(geometry,part.geometry,profile.template,heads[profile.base],profile.realistic,profile.natural)
  const tone=faces[profile.base].tone
  const result = painted ? dawnSkin({...part,geometry},profile.template,tone,dawnMap) : profile.realistic
    ? studyMap ? portraitSkin({...part,geometry},profile.template,profile.base,tone,studyMap,profile.natural) : {...part,geometry}
    : illustratedPart({...part,geometry}, profile.base, tone, profile.template)
  // Switching portraits can rebuild the player between the mesh and atlas
  // downloads. Don't keep that temporary unpainted face after the atlas arrives.
  if (!profile.realistic || studyMap) cache.set(source,result)
  return result
}

// The geometry and materials are shared. Morph weights and timing belong to
// the actor, so the preview, player and each passer-by can blink independently.
export function releaseFace(root) {
  const state = animation.get(root)
  if (!state) return
  // A mesh clone can initially reference another wearer's sculpt. Only
  // return the fits acquired by this actor, never its clone source's share.
  for (const part of state.custom) releasePart(part)
  state.scholar?.dispose()
  animation.delete(root)
}

// Match the millimetre scale and eye line of the face atlas. Leave all
// skeleton, wardrobe and saved portrait data untouched during a slow load.
const simpleFaces = new Map()
function simpleFace(index) {
  if (!simpleFaces.has(index)) {
    const group = new T.Group()
    group.name = 'FallbackFace'
    group.scale.setScalar(.001)
    const sphere = new T.SphereGeometry(1, 16, 12)
    function part(tint, x, y, z, width, height, depth) {
      const mesh = new T.Mesh(sphere, new T.MeshStandardMaterial({color:tint}))
      mesh.scale.set(width, height, depth)
      mesh.position.set(x, y, z)
      group.add(mesh)
    }
    const skin = faces[index].tone
    part(skin, 0, 34, 4, 79, 108, 99)
    for (const x of [-1, 1]) {
      part(skin, x*77, 30, 0, 10, 17, 12)
      part(0x302327, x*31, 42, 95, 5, 7, 4)
      part(0x392624, x*31, 56, 93, 13, 2, 3)
    }
    part(skin, 0, 16, 101, 8, 12, 7)
    part(0x963e42, 0, -9, 94, 15, 2, 3)
    simpleFaces.set(index, group)
  }
  return simpleFaces.get(index).clone()
}

/** @param {import('../../platform/identity').Profile | null} [profile] */
export function wearFace(root, head, index, profile = null) {
  const state = animation.get(root)
  const signature = profile && JSON.stringify(profile)
  if (state?.index === index && state.signature === signature) return
  releaseFace(root)
  const custom = []
  // A photographed or wardrobe clone can inherit another actor's mesh,
  // never its ownership. Detach it without disposing the source's buffers.
  head.getObjectByName('Scholar')?.removeFromParent()
  head.getObjectByName('FallbackFace')?.removeFromParent()
  if (!atlas[index]) {
    head.add(simpleFace(index))
    return
  }
  if(profile?.anime && !profile.hazumi && (profile.template===0||profile.template===1)){
    const scholar=makeScholarFace(head,profile)
    if(scholar){
      for(const part of [...head.children]){
        if(['Skin','Eyes','Lashes','Brows','Hair','Fringe'].includes(part.name))part.removeFromParent()
      }
      animation.set(root,{index,signature,scholar,lids:[],custom,next:2.4+Math.random()*3,smile:0})
      return
    }
  }
  const parts = atlas[index].map((part) => {
    const { name } = part
    const source = study(part,profile)
    const fitted = fitPart(source, profile, faces[index].tone)
    if (fitted !== source) custom.push(fitted)
    const { geometry, material } = fitted
    let mesh = head.children.find((child) => child.name === name)
    if (!mesh) {
      mesh = new T.Mesh(geometry, material)
      mesh.name = name
      mesh.scale.setScalar(0.001)
      mesh.castShadow = name === 'Skin'
      mesh.receiveShadow = name === 'Skin'
      head.add(mesh)
    } else {
      mesh.geometry = geometry
      mesh.material = material
      mesh.updateMorphTargets()
    }
    if(name==='Brows')mesh.visible=!(((profile?.realistic && studyMap) || (profile?.anime && dawnMap)) && studies[profile.template])
    if(name==='Skin')traceFace(mesh,profile?.template!=null && !profile.realistic)
    return mesh
  })
  animation.set(root, { index, signature, custom, lids: [parts[0], parts[3]], next: 2.4 + Math.random() * 3, smile: 0 })
}

export function updatePortrait(root, dt, greeting = false) {
  const state = animation.get(root)
  if (!state) return
  state.next -= dt
  if (state.next < -0.235) state.next = 2.7 + Math.random() * 3.8
  const blink =
    T.MathUtils.smoothstep(-state.next, 0, 0.086) * (1 - T.MathUtils.smoothstep(-state.next, 0.105, 0.235))
  state.smile = T.MathUtils.damp(state.smile, greeting ? 1 : 0, 6, dt)
  state.scholar?.animate(blink,state.smile)
  for (const mesh of state.lids) {
    mesh.morphTargetInfluences[mesh.morphTargetDictionary.blink] = blink
    mesh.morphTargetInfluences[mesh.morphTargetDictionary.smile] = state.smile
  }
}
