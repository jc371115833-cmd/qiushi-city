import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { fitPart, releasePart } from '../../platform/faceFit.ts'
import { asset } from '../../assets/catalog.js'
import { faces as profiles, portraitPath } from './wardrobe.js'
export { defaultFace } from './wardrobe.js'

const url = (name) => asset('character/' + name)
export const faces = profiles.map((face, i) => ({ ...face, thumb: (look) => asset(portraitPath(look, i)) }))

const atlas = []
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

// Tile one small, deterministic tangent-normal map over the portrait UVs.
// The gradients average back to a flat normal at normal gameplay distances.
function skinDetail() {
  const size = 256
  const heights = new Float32Array(size * size)
  let seed = 3091
  for (let i = 0; i < heights.length; i++) {
    seed = (seed * 16807) % 2147483647
    const sample = seed / 2147483647
    heights[i] = sample < 0.075 ? -0.72 : sample * 0.44
  }
  const read = (x, y) => heights[((y + size) % size) * size + ((x + size) % size)]
  const pixels = new Uint8Array(size * size * 4)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = read(x - 1, y) - read(x + 1, y)
      const dy = read(x, y - 1) - read(x, y + 1)
      const scale = 127 / Math.hypot(dx, dy, 1)
      const i = 4 * (y * size + x)
      pixels[i] = 128 + dx * scale
      pixels[i + 1] = 128 + dy * scale
      pixels[i + 2] = 128 + scale
      pixels[i + 3] = 255
    }
  }
  const map = new T.DataTexture(pixels, size, size)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(5, 8)
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.needsUpdate = true
  return map
}

// The head is authored in mm. Vary cheek/ear warmth and T-zone sheen in
// object space, independent of camera angle and of the chosen complexion.
function shadeSkin(shader, collarTone) {
  shader.uniforms.collarTone = { value: collarTone }
  shader.vertexShader = 'varying vec3 vSkin;\n' + shader.vertexShader.replace(
    '#include <beginnormal_vertex>',
    `
      #include <beginnormal_vertex>
      vec2 region = vec2(abs(position.x), position.y - 47.);
      float face = smoothstep(35., 70., position.z);
      float cheek = 1. - smoothstep(.2, 1., length((region - vec2(44., -26.)) / vec2(29., 25.)));
      float ears = smoothstep(67., 78., region.x) * (1. - smoothstep(20., 52., abs(region.y)));
      float bridge = 1. - smoothstep(.25, 1., length((region - vec2(0., -17.)) / vec2(18., 38.)));
      float forehead = 1. - smoothstep(.2, 1., length((region - vec2(0., 34.)) / vec2(42., 32.)));
      float nape = (1. - smoothstep(-18., 9., position.y + .55 * position.z))
                 * (1. - smoothstep(16., 54., position.z));
      // The procedural neck is a slightly tilted cylinder under this mesh.
      vec3 neckNormal = normalize(vec3(position.x, -.13 * position.z + .01, position.z - 1.));
      objectNormal = normalize(mix(objectNormal, neckNormal, .93 * nape));
      vSkin = vec3(max(cheek * face, ears), max(bridge, .62 * forehead) * face, nape);
    `,
  )
  shader.fragmentShader = 'varying vec3 vSkin; uniform vec3 collarTone;\n' + shader.fragmentShader.replace(
    '#include <roughnessmap_fragment>',
    `
      #include <roughnessmap_fragment>
      diffuseColor.rgb *= vec3(1.) + vSkin.x * vec3(.045, -.084, -.055);
      diffuseColor.rgb = mix(diffuseColor.rgb, diffuse * collarTone, vSkin.z);
      roughnessFactor = mix(roughnessFactor - .125 * vSkin.y, .76, vSkin.z);
    `,
  ).replace(
    '#include <opaque_fragment>',
    `
      float grazing = 1. - saturate(dot(normal, geometryViewDir));
      outgoingLight += reflectedLight.indirectDiffuse * grazing * (1. - vSkin.z) * vec3(.17, .045, .025);
      #include <opaque_fragment>
    `,
  )
}

// Keep a single neutral atlas even if the studio opens while a campus loads.
let loading
export function loadPortraits() {
  return loading ??= preparePortraits().catch(error => {
    loading = undefined
    throw error
  })
}

async function preparePortraits() {
  const loader = new T.TextureLoader()
  const read = async (name) => {
    const map = await loader.loadAsync(url(name))
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 4
    return map
  }
  const [{ scene }, iris, lash, skins, brows] = await Promise.all([
    new GLTFLoader().loadAsync(url('heads.glb')),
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
      roughness: 0.87,
      alphaTest: 0.035,
      forceSinglePass: true,
    })
  const lashes = strands(lash)
  lashes.opacity = 0.62
  const eyes = new T.MeshStandardMaterial({ map: iris, roughness: 0.34 })
  // Both irises share the same catchlight direction. Use the iris UVs for
  // the reflection so that the moving eyelids occlude it normally.
  eyes.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `
      #include <map_fragment>
      vec2 iris = vMapUv - (vMapUv.x < .5 ? vec2(.285,.292) : vec2(.709,.702));
      float radius = length(iris);
      float lens = 1. - smoothstep(.096,.12,radius);
      float ring = smoothstep(.046,.068,radius) * (1. - smoothstep(.075,.105,radius));
      diffuseColor.rgb *= mix(vec3(1.08,1.06,1.05),vec3(.81,1.02,1.14),lens);
      diffuseColor.rgb += vec3(.023,.014,.009)*ring;
      float glint = 1. - smoothstep(.004,.019,length(iris - vec2(.035,.034)));
      glint += .14*(1. - smoothstep(.003,.014,length(iris + vec2(.045,.019))));
      diffuseColor.rgb += vec3(1.18,1.24,1.32)*glint;
    `,
    )
  }
  const pores = skinDetail()
  for (const [i] of faces.entries()) {
    const brow = strands(brows[i])
    const skin = new T.MeshStandardMaterial({
      map: skins[i],
      vertexColors: true,
      normalMap: pores,
      normalScale: new T.Vector2(0.11, 0.11),
      roughness: 0.59,
      color: ['#f9f6f5', '#ded2ce', '#f4efee', '#f9f0ec'][i],
    })
    // Compensate for each atlas tint before applying the chosen skin shade.
    const collarTone = new T.Color(faces[i].tone).multiplyScalar(0.56)
    collarTone.r /= skin.color.r
    collarTone.g /= skin.color.g
    collarTone.b /= skin.color.b
    skin.onBeforeCompile = (shader) => shadeSkin(shader, collarTone)
    atlas[i] = ['Skin', 'Eyes', 'Brows', 'Lashes'].map((name, k) => {
      const mesh = scene.getObjectByName(name + i)
      if (name === 'Skin') lineMouth(mesh.geometry)
      // GLTFLoader keeps target names on the imported mesh. Retain them when
      // rebuilding an actor from the shared geometry after a face change.
      for (const [label, id] of Object.entries(mesh.morphTargetDictionary ?? {})) {
        mesh.geometry.morphAttributes.position[id].name = label
      }
      return { name, geometry: mesh.geometry, material: [skin, eyes, brow, lashes][k] }
    })
  }
}

// The geometry and materials are shared. Morph weights and timing belong to
// the actor, so the preview, player and each passer-by can blink independently.
export function releaseFace(root) {
  const state = animation.get(root)
  if (!state) return
  // A mesh clone can initially reference another wearer's sculpt. Only
  // return the fits acquired by this actor, never its clone source's share.
  for (const part of state.custom) releasePart(part)
  animation.delete(root)
}

/** @param {import('../../platform/identity').Profile | null} [profile] */
export function wearFace(root, head, index, profile = null) {
  const state = animation.get(root)
  const signature = profile && JSON.stringify(profile)
  if (state?.index === index && state.signature === signature) return
  releaseFace(root)
  const custom = []
  const parts = atlas[index].map(part => {
    const fitted = fitPart(part, profile, faces[index].tone)
    if (fitted !== part) custom.push(fitted)
    const { name, geometry, material } = fitted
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
  for (const mesh of state.lids) {
    mesh.morphTargetInfluences[mesh.morphTargetDictionary.blink] = blink
    mesh.morphTargetInfluences[mesh.morphTargetDictionary.smile] = state.smile
  }
}
