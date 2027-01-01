import * as T from 'three'
import { removeHazumi, equipHazumi } from './hazumi.ts'
import { equipGuest, removeGuest } from './guests.ts'
import { portraitDetail } from './crowd.js'
import { faces, defaultFace, loadPortraits, releaseFace, wearFace } from './faces.js'
import { portraitFamily } from './selection.ts'
import { uniforms as jackets, headStyle } from './wardrobe.js'
import { complexions } from '../../platform/identity.ts'
import { tintHair } from '../../platform/faceFit.ts'
import { physique, studentFrame } from './physique.ts'
import { tailorFit } from './tailoring.js'
import { wearOutfit } from './campusWear.js'
import { panelCloth, traceCloth } from './campusDetails.js'
import { trainers, canvasTrainers, paintDaypack, outlines } from './scholarAccessories.js'
import { naturalCloth } from './naturalClothes.js'
import { knit, weaveUV } from './knit.js'
import { skinDetail } from './complexion.js'
import { wearTote } from './campusProps.js'
import { hairMaterial, hairstyle, hairCards } from './hairstyle.js'
export { looks } from './wardrobe.js'

const styles = [
  {
    shirt: '#e8eeec',
    trim: '#2a5781',
    pants: '#293c54',
    hair: '#23212a',
    pack: ['#20344d', '#35618e', '#182537', '#467eaa', '#e9ad5e'],
  },
  {
    shirt: '#35695f',
    trim: '#d4dbb1',
    pants: '#41434a',
    hair: '#372722',
    pack: ['#343538', '#484e50', '#1c2226', '#657069', '#ef983d'],
  },
  {
    shirt: '#e19498',
    trim: '#fff7e0',
    pants: '#5b5e79',
    hair: '#482e2a',
    pack: ['#866152', '#d2b597', '#563c35', '#e2c8ac', '#b74456'],
  },
  ...jackets.map(({ kit: [shirt, trim, pants, pack, accent] }) => ({
    shirt, trim, pants,
    pack: [pants, pack, pants, pack, accent],
  })),
]
const color = (hex) => new T.Color(hex)
const css = (value) => typeof value === 'string' ? value : '#' + value.toString(16).padStart(6, '0')
const vec = (x, y, z) => new T.Vector3(x, y, z)
const { PI, sin, cos, abs, exp } = Math
const { smoothstep, lerp } = T.MathUtils
const bell = (x) => exp(-x * x)

// The GLB uses a single skinned mesh, with duplicate positions at UV seams.
// Label connected pieces once in bind space. Keep all skin/sole vertex indices.
function components({ attributes: { position }, index }) {
  const ids = Uint16Array.from({ length: position.count }, (_, i) => i)
  function find(i) {
    while (i !== ids[i]) {
      ids[i] = ids[ids[i]]
      i = ids[i]
    }
    return i
  }
  function join(a, b) {
    a = find(a)
    b = find(b)
    ids[Math.max(a, b)] = Math.min(a, b)
  }
  const positions = new Map()
  for (let i = 0; i < ids.length; i++) {
    const key = [position.getX(i), position.getY(i), position.getZ(i)].join(',')
    if (positions.has(key)) join(i, positions.get(key))
    else positions.set(key, i)
  }
  const triangles = index.array
  for (let i = 0; i < triangles.length; i += 3) {
    join(triangles[i], triangles[i + 1])
    join(triangles[i], triangles[i + 2])
  }
  return ids.map((_, i) => find(i))
}

const parts = {
  head: 120,
  hands: [1996, 2838],
  ankles: [3690, 3767],
  shoes: [4309, 5258],
  trousers: 6197,
  sweater: 10278,
  hood: 15848,
  cords: [16410, 16573],
  hair: 16761,
  eyes: [19059, 19267],
}
const originals = new WeakMap()
const uniforms = new WeakMap()

function tailor(body) {
  const { geometry, material } = body
  // SkeletonUtils.clone shares attributes, even when the cloned visitor is
  // already wearing a different outfit. Cache both the source and fitted bone attributes.
  const key = geometry.attributes.skinIndex
  if (originals.has(key)) return originals.get(key)
  const labels = components(geometry)
  const removed = new Set([0, parts.head, parts.hair, ...parts.eyes])
  const index = new T.BufferAttribute(
    geometry.index.array.filter((i) => !removed.has(labels[i])),
    1,
  )
  const cloth = material.clone()
  cloth.color.setScalar(1)
  cloth.roughness = 0.88
  const attributes = fitInseam(geometry.attributes, index, labels)
  attributes.uv1 = weaveUV(attributes.position, labels, parts)
  knit(cloth)
  const source = { labels, index, cloth, attributes, fits: [] }
  originals.set(attributes.skinIndex, source)
  originals.set(key, source)
  return source
}

// Smooth the denim gusset across duplicate UV vertices. Otherwise neighbouring
// triangles pull apart as the two knees swing in opposite directions.
function fitInseam(attributes, index, labels) {
  const lookup = new Map(),
    nodes = []
  const p = attributes.position
  for (let i = 0; i < labels.length; i++) {
    if (labels[i] !== parts.trousers) continue
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    if (abs(x) > 0.15 || y < -0.4 || y > 0.08) continue
    const key = [x, y, z].join(',')
    if (!lookup.has(key)) {
      const a =
        smoothstep(-y, 0.01, 0.1) * (1 - smoothstep(-y, 0.26, 0.36)) * (1 - smoothstep(abs(x), 0.04, 0.126))
      lookup.set(key, { v: [x, y, z, 0, 0], a, near: new Set() })
    }
    const node = lookup.get(key)
    for (let j = 0; j < 4; j++) {
      const id = attributes.skinIndex.getComponent(i, j)
      if (id === 47 || id === 51) node.v[id === 47 ? 3 : 4] = attributes.skinWeight.getComponent(i, j)
    }
    nodes[i] = node
  }
  for (let j = 0; j < index.count; j += 3) {
    for (let k = 0; k < 3; k++) {
      const a = nodes[index.array[j + k]],
        b = nodes[index.array[j + ((k + 1) % 3)]]
      if (a && b) {
        a.near.add(b)
        b.near.add(a)
      }
    }
  }
  const inner = [...lookup.values()].filter((n) => n.a > 0 && n.near.size)
  for (let pass = 0; pass < 16; pass++) {
    for (const n of inner) {
      n.next = n.v.map((v, k) => {
        let sum = 0
        for (const other of n.near) sum += other.v[k]
        return lerp(v, sum / n.near.size, n.a * (k > 2 ? 0.7 : 0.36))
      })
    }
    for (const n of inner) n.v = n.next
  }
  const position = new T.BufferAttribute(new Float32Array(labels.length * 3), 3)
  const skinIndex = new T.BufferAttribute(new Uint8Array(labels.length * 4), 4)
  const skinWeight = new T.BufferAttribute(new Float32Array(labels.length * 4), 4)
  for (let i = 0; i < labels.length; i++) {
    if (nodes[i]?.a > 0) {
      const [x, y, z, l, r] = nodes[i].v
      position.setXYZ(i, x, y, z)
      skinIndex.setXYZW(i, 47, 51, 0, 0)
      skinWeight.setXYZW(i, l, r, 1 - l - r, 0)
    } else {
      position.setXYZ(i, p.getX(i), p.getY(i), p.getZ(i))
      for (let j = 0; j < 4; j++) {
        skinIndex.setComponent(i, j, attributes.skinIndex.getComponent(i, j))
        skinWeight.setComponent(i, j, attributes.skinWeight.getComponent(i, j))
      }
    }
  }
  // Keep brightly coloured seam allowances in the albedo atlas from
  // bleeding through between the legs at grazing angles.
  const uv = new T.BufferAttribute(new Float32Array(labels.length * 2), 2)
  for (let i = 0; i < labels.length; i++) {
    if (labels[i] === parts.trousers) uv.setXY(i, 0.121 + 0.074 * p.getX(i), 0.7 + 0.212 * p.getY(i))
    else uv.setXY(i, attributes.uv.getX(i), attributes.uv.getY(i))
  }
  return { ...attributes, position, skinIndex, skinWeight, uv }
}

function fit({ labels, attributes }, look) {
  const pos = new T.Float32BufferAttribute(new Float32Array(labels.length * 3), 3)

  const slim = look === 2
  for (let i = 0; i < labels.length; i++) {
    const part = labels[i]
    const src = attributes.position
    const x = src.getX(i),
      y = src.getY(i),
      z = src.getZ(i),
      side = Math.sign(x),
      a = abs(x)
    pos.setXYZ(i, x, y, z)
    if (part === parts.sweater) {
      // Project onto the diagonal centreline of each sleeve in the A pose.
      const arm = smoothstep(a, 0.18, 0.29),
        along = (a - y + 0.812) / 2
      const width = (a + y - 0.81) * 0.5,
        radius = arm * (slim ? 0.28 : 0.18) * bell((along - 0.285) / 0.19)
      const chest = (slim ? -0.052 : 0.078) * bell((y - 0.24) / 0.155)
      pos.setXYZ(
        i,
        x * (1 + chest * (1 - arm)) - side * width * radius,
        y - width * radius - 0.017 * arm * bell((along - 0.245) / 0.085),
        z - (z + 0.038) * radius,
      )
    } else if (part === parts.trousers) {
      // Straight leg and elastic cuff above the sneaker, retaining the UV seams.
      const ankle = smoothstep(-y, 0.48, 0.89)
      const cut = (slim ? 0.08 : 0.02) * smoothstep(-y, 0.17, 0.44) - 0.11 * bell((y + 0.73) / 0.18)
      pos.setXYZ(i, x - cut * (x - side * 0.106), y + 0.057 * ankle, z - cut * (z + 0.038))
    }
  }
  return pos
}

function outfit(body, look, shirt, tone, profile) {
  const source = tailor(body)
  const { labels, cloth, fits } = source
  let geometry = uniforms.get(body)
  if (!geometry) {
    geometry = new T.BufferGeometry()
    Object.assign(geometry.attributes, source.attributes)
    geometry.setIndex(source.index)
    geometry.setAttribute('color', new T.BufferAttribute(new Float32Array(labels.length * 3), 3))
    uniforms.set(body, geometry)
  }
  const cut = look === 2 ? 2 : 0
  const original = (fits[look] ??= fits[cut] ??= fit(source, cut))
  const frame = physique(profile)
  body.userData.bodyTemplate = profile?.build ?? profile?.template
  const custom = (source.custom ??= new Map())
  const campusFit = body.userData.campusFit = !!(profile?.anime || profile?.natural)
  body.userData.studentIndex = studentFrame(profile)?.id
  const size = cut + ':' + body.userData.bodyTemplate + (body.userData.studentIndex != null ? '/student' : campusFit ? '/campus' : '')
  if (frame && !custom.has(size)) custom.set(size, tailorFit(source, original, parts, frame, campusFit))
  const fitted = frame && custom.get(size)
  const collection = frame && profile.template != null && !profile.uniform ? profile.template : null
  if (collection != null && !source.accessories) {
    const keep = [...parts.hands, ...parts.shoes, ...parts.ankles]
    source.accessories = new T.BufferAttribute(source.index.array.filter(i => keep.includes(labels[i])), 1)
  }
  // The old textured glove and the painted forearm have different lighting.
  // Use two material groups so the wrist and fingers use the same
  // pigment, including in the first-person mesh.
  const separateHands = campusFit && collection != null
  geometry.clearGroups()
  if (separateHands) {
    if (!source.painted) {
      const ids = source.accessories.array
      const hands = ids.filter(i => parts.hands.includes(labels[i]))
      const shoes = ids.filter(i => !parts.hands.includes(labels[i]))
      const joined = new ids.constructor(ids.length)
      joined.set(shoes)
      joined.set(hands, shoes.length)
      source.painted = { index: new T.BufferAttribute(joined, 1), split: shoes.length }
    }
    const { index, split } = source.painted
    geometry.setAttribute('shoeCut', source.attributes.position)
    geometry.setIndex(index)
    geometry.addGroup(0, split, 0)
    geometry.addGroup(split, index.count - split, 1)
  } else {
    geometry.deleteAttribute('shoeCut')
    geometry.setIndex(collection != null ? source.accessories : source.index)
  }
  geometry.setAttribute('position', fitted?.position ?? original)
  geometry.setAttribute('normal', fitted?.normal ?? source.attributes.normal)
  const data = geometry.attributes.color
  const style = styles[look]
  const jacket = (shirt?.clone() ?? color(style.shirt)).multiplyScalar(4.85)
  const trim = color(style.trim).multiplyScalar(4.85)
  const pants = color(style.pants).multiply(new T.Color(38, 19.5, 7))
  const skin = color(tone).multiply(new T.Color(1.18, 1.75, 2.15))
  if (collection != null) skin.multiply(new T.Color(.91, .97, 1.08))
  const white = color('#ffffff')
  const shoeTrim = color(profile?.natural ? (collection === 1 ? '#527571' : '#253854')
    : collection === 1 ? '#719185' : '#566680')
  const tint = color('#ffffff')
  const old = source.attributes.position
  for (let i = 0; i < labels.length; i++) {
    const part = labels[i],
      x = abs(old.getX(i)),
      y = old.getY(i),
      z = old.getZ(i)
    tint.copy(white)
    if (part === parts.sweater || part === parts.hood) {
      tint.copy(jacket)
      const wrist = (x - y + 0.812) / 2
      const cuff = x > 0.28 && wrist > 0.577
      if (cuff || (x < 0.26 && y < 0.021)) tint.multiplyScalar(0.86)
      if (part === parts.hood) tint.multiplyScalar(0.87)
    } else if (part === parts.trousers) tint.copy(pants)
    else if (parts.cords.includes(part)) tint.copy(y < 0.506 ? color(style.trim) : color('#f9f0da'))
    else if (parts.hands.includes(part)) {
      if (separateHands) {
        const fingers = smoothstep(x, .62, .76)
        tint.setRGB(.92 + .04 * fingers, .92 - .022 * fingers, .92 - .049 * fingers)
      } else tint.copy(skin)
    }
    else if (separateHands && parts.shoes.includes(part)) tint.copy(shoeTrim)
    else if (
      parts.shoes.includes(part) &&
      y > -0.96 &&
      (z < -0.083 || (z > 0.013 && z < 0.061 && y < -0.922))
    )
      tint.copy(look === 2 ? jacket : trim).multiplyScalar(0.23)
    if (fitted) tint.multiplyScalar(fitted.shade[i])
    data.setXYZ(i, tint.r, tint.g, tint.b)
  }
  data.needsUpdate = true
  body.geometry = geometry
  body.material = !separateHands ? cloth : profile.natural ? [canvasTrainers, naturalCloth(tone)[1]]
    : [trainers, panelCloth(tone)[1]]
  traceCloth(body, separateHands && profile.anime, outlines)
  embroidery(body, source, look)
  body.getObjectByName('Varsity').visible = collection == null
  wearOutfit(body, source, parts, fitted, frame, collection, tone, campusFit, profile?.natural)
}

// Additional meshes use millimetres in head/bag local coordinates. Swap their
// shared geometry without attaching duplicate children to cloned skeletons.
function attach(bone, name, geometry, material) {
  let node = bone.children.find((child) => child.name === name)
  if (!node) {
    node = new T.Mesh(geometry, material)
    node.name = name
    node.scale.setScalar(0.001)
    node.castShadow = node.receiveShadow = true
    bone.add(node)
  }
  node.geometry = geometry
  node.material = material
  return node
}

const collections = new Map()
let campusFamily, refining
const outfits = new WeakMap()

// The gameplay loader can start with a lightweight head. The editor still
// awaits the detailed meshes, which it needs for editing individual features.
export async function prepareCampusHeads(portrait, budget = 1500) {
  let timer
  campusFamily = portraitFamily(portrait)
  const ready = loadPortraits(campusFamily === 'anime', campusFamily).then(() => true, error => {
    console.warn('精细人像暂不可用，保留当前角色与穿搭', error)
    return false
  })
  refining = ready
  ready.then(() => { if (refining === ready) refining = undefined })
  await Promise.race([ready, new Promise(resolve => { timer = setTimeout(resolve, budget) })])
  clearTimeout(timer)
}

// Cancel late face refinement before recycling or disposing the walker.
export function releaseOutfit(root) {
  outfits.delete(root)
  removeGuest(root)
  const driver = root.getObjectByName('casual-walker')?.parent
  if (driver) removeHazumi(driver)
  releaseFace(root)
  root.userData.appearance = null
}

export function dressPlayer(root, index, face, portrait) {
  if (!root.getObjectByName('casual-walker')) return
  // Other tabs or a disabled workshop module can change the player's face
  // without ever opening the editor (which preloads the full library).
  if (campusFamily !== portraitFamily(portrait)) void prepareCampusHeads(portrait)
  dress(root, index, { face, portrait })
}

export function dress(root, index, options = {}) {
  const body = root.getObjectByName('casual-walker')
  if (!body) return
  outfits.delete(root)
  // The hidden driver of a complete model needs no second fitting. Replacing
  // its skeleton when the campus faces arrive would also reset the live pose.
  if (refining && options.portrait?.guest == null && !options.portrait?.hazumi) {
    // A newer outfit must win if a player changes clothes during a download.
    const token = {}
    outfits.set(root, token)
    refining.then(ok => {
      if (!ok || outfits.get(root) !== token) return
      // An atlas can arrive after the base face with the same signature.
      if (options.portrait?.template != null) releaseFace(root)
      dress(root, index, options)
    })
  }
  const driver = body.parent
  removeGuest(root)
  removeHazumi(driver)
  const look = Number.isInteger(index) && styles[index] ? index : 0
  const hat = options.npc && ['cap', 'both'].includes(options.gear)
  const cap = root.getObjectByName('Baseball_cap')
  const bag = root.getObjectByName('Daypack')
  cap.visible = !!hat
  bag.visible = !options.npc || ['bag', 'both'].includes(options.gear)
  const face = Number.isInteger(options.face) && faces[options.face] ? options.face : defaultFace(look)
  const profile = !options.npc && options.portrait?.base === face && !options.portrait.original ? options.portrait : null
  root.userData.appearance = profile
  const illustration = profile?.template != null && !profile.uniform
  bag.userData.stowed = illustration && (!!profile.natural || profile.template !== 0)
  if (bag.userData.stowed) bag.visible = false
  const tone = profile ? complexions[profile.skin] : faces[face].tone
  outfit(body, look, options.shirt, tone, profile)
  const style = headStyle(look, face)
  const cut = profile?.hair ?? style
  // The neck shares the face's tint. Glasses belong to the portrait, independent of the haircut.
  const gear = profile ? (profile.glasses ? 1 : profile.anime && profile.template === 1 ? 4 : illustration ? (profile.template === 5 ? 3 : 0) : style === 2 ? 2 : 0) : style
  const summer = illustration && profile.natural
  const key = style + ':' + gear + ':' + tone + (gear === 2 ? ':' + face : '') + (summer ? ':summer' : '')
  let set = collections.get(key)
  if (!set) {
    set = collection(style, tone, gear, face, summer)
    collections.set(key, set)
  }
  const head = root.getObjectByName('head')
  wearFace(root, head, face, profile)
  const scholar = head.getObjectByName('Scholar')
  const neck = attach(root.getObjectByName('neck'), 'Collar', set.neck, scholar ? throat(tone, profile.template) : profile?.anime ? neckPaint : profile?.template != null && !profile.realistic ? neckInk : collarSkin())
  // The off-shoulder gown has one continuous skinned surface from the
  // collarbones to the jaw, including the nape exposed by the bun.
  neck.visible = !(summer && profile.template === 1)
  neck.scale.x = profile?.natural ? (profile.template === 1 ? .000815 : .000884)
    : profile?.anime ? (profile.template === 0 ? .00096 : .000885) : .001
  if (!head.getObjectByName('Scholar locks')) {
    const swatch = styles[cut === 3 || cut === 5 ? 2 : cut === 4 ? 0 : cut].hair
    // Crowds swap to a distant mesh. Keep their near hair on the same UVs
    // and material, without a second transparent fringe on every passer-by.
    const cards = !options.npc && !hat && hairCards(new Surface(), cut, swatch, profile?.template, profile?.realistic, profile?.anime, profile?.natural)
    const hairKey = cut * 2 + Number(!!hat)
    const material = tintHair(hairMaterial(!!cards), profile, swatch)
    if (cards) {
      attach(head, 'Hair', cards.geometry, tintHair(cards.material, profile, swatch))
      const wisp = cards.fringeMaterial ? tintHair(cards.fringeMaterial, profile, swatch) : material
      const fringe = attach(head, 'Fringe', cards.fringe, wisp)
      fringe.visible = true
      fringe.castShadow = !cards.fringeMaterial
    } else {
      const fringe = head.getObjectByName('Fringe')
      if (fringe) fringe.visible = false
      attach(head, 'Hair', (haircuts[hairKey] ??= hairstyle(new Surface(), cut, hat, swatch)), material)
    }
  }
  attach(head, 'Jewellery', set.detail, set.solid).visible = gear !== 0
  // Keep the pivots and first-person camera on the original skeleton.
  // The chin is about 48 mm below the head joint in bind space. Keep the
  // face, eye sockets, hair and glasses in register while seating the jaw
  // closer to the clavicles. Cinematic and campus cameras share this fit.
  const male = profile?.template === 0
  const student = studentFrame(profile)
  const scale = student ? student.headScale : profile?.natural ? (male ? .001095 : .001081) : profile?.anime ? (male ? .001164 : .001146)
    : profile?.realistic ? .001018 : profile?.template != null ? .001089 : .001
  const height = student ? student.headOffset : profile?.natural ? (male ? -.036 : -.044) : profile?.anime ? (male ? -.036 : -.044)
    : profile?.realistic ? -.026 : profile?.template != null ? -.012 : 0
  for (const part of head.children) {
    if ((!part.isMesh && part.name !== 'FallbackFace') || part === cap) continue
    part.scale.setScalar(scale)
    // Follow the higher student eye line with both rims and nose pads.
    part.position.y = height + (profile?.natural && gear === 1 && part.name === 'Jewellery' ? .009 : 0)
    if (scholar) {
      if (part.name === 'Jewellery') {
        part.scale.setScalar(male ? .001075 : .001045)
        part.position.y = male ? -.045 : -.052
      } else if (part.name === 'Hair' || part.name === 'Fringe') {
        // The legacy cuts sit on a shallower crown than the layered heads.
        part.position.y += .009
        part.scale.z *= 1.052
      }
    }
  }
  luggage(bag, cap, illustration ? styles.length : look)
  paintDaypack(bag, illustration && profile?.anime && profile.template === 0)
  const frame = physique(profile)
  wearTote(root, illustration && profile.template === 3, frame)
  if (frame) {
    bag.scale.set(frame.chest * .96, (illustration ? .86 : .958) + .88 * frame.trunk, .63 + .36 * frame.chest)
    if (profile?.anime && illustration && profile.template === 0) bag.scale.z *= .79
  } else bag.scale.setScalar(1)
  if (profile?.hazumi) equipHazumi(driver, profile)
  // Walkers have a separate scene root. The studio and Yuquan create
  // their wrapper around the model after fitting its procedural pose.
  else if (root !== driver && profile?.guest != null) equipGuest(root, driver, profile)
  if (options.crowd) {
    const key = cut * 2 + Number(!!hat)
    return portraitDetail(head, () => (distantHair[key] ??= hairstyle(new Surface(), cut, hat, styles[cut].hair, true)))
  }
}

// Parametric surfaces share one draw call per opaque accessory group.
class Surface {
  p = []
  c = []
  uv = []
  indices = []
  grid(cols, rows, sample) {
    const start = this.p.length / 3
    for (let j = 0; j <= rows; j++) {
      for (let i = 0; i <= cols; i++) {
        const [p, col, u = 0, v = 0] = sample(i / cols, j / rows)
        this.p.push(p.x, p.y, p.z)
        this.c.push(col.r, col.g, col.b)
        this.uv.push(u, v)
        if (i && j) {
          const b = start + j * (cols + 1) + i,
            a = b - cols - 1
          this.indices.push(a - 1, a, b, b, b - 1, a - 1)
        }
      }
    }
    return this
  }

  oval(hex, x, y, z, rx, ry, rz) {
    const base = color(hex)
    this.grid(16, 10, (u, v) => {
      const a = u * PI * 2,
        b = (v - 0.5) * PI
      return [vec(x + rx * sin(a) * cos(b), y + ry * sin(b), z + rz * cos(a) * cos(b)), base]
    })
  }

  stroke(hex, r, points, steps = 20) {
    const line = new T.CatmullRomCurve3(points.map((p) => vec(...p)))
    const { normals, binormals } = line.computeFrenetFrames(steps, false)
    const base = color(hex)
    this.grid(7, steps, (u, v) => {
      const a = u * PI * 2,
        i = Math.round(v * steps)
      return [
        line
          .getPointAt(v)
          .addScaledVector(normals[i], r * cos(a))
          .addScaledVector(binormals[i], r * sin(a)),
        base,
      ]
    })
  }

  geometry() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2))
    g.setIndex(this.indices)
    g.computeVertexNormals()
    return g
  }
}

// Interpolate the neck profile from the collar to the jaw.
function section(rows, y) {
  const i = Math.max(
    1,
    rows.findIndex((row) => row[0] >= y),
  )
  const b = rows[i - 1],
    c = rows[i],
    a = rows[i - 2] || b,
    d = rows[i + 1] || c
  const t = (y - b[0]) / (c[0] - b[0])
  return b.slice(1).map((v, j) => {
    const k = j + 1
    const m = ((c[k] - a[k]) / (c[0] - a[0])) * (c[0] - b[0])
    const n = ((d[k] - b[k]) / (d[0] - b[0])) * (c[0] - b[0])
    return lerp(v, c[k], t * t * (3 - 2 * t)) + t * (1 - t) * ((1 - t) * m - t * n)
  })
}

const haircuts = [], distantHair = []
const solid = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.76 })
const neckInk = new T.MeshStandardMaterial({ vertexColors: true, roughness: .95 })
neckInk.onBeforeCompile = shader => {
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>', `
    float level=clamp(length(outgoingLight)*1.81,.24,1.);
    vec3 bounce=pow(diffuseColor.rgb,vec3(.72,.735,.73))*vec3(1.42,1.11,.94);
    outgoingLight=mix(outgoingLight,bounce*level,.75);
    #include <opaque_fragment>`)
}
// Match the warm face shadows at the jaw. Use the rest height on the
// collar bone to keep the throat shadow in place through a head turn.
const throatPaints = new Map()
function throat(tone, id) {
  const key = tone + '/' + id
  if (!throatPaints.has(key)) {
    const color = new T.Color(tone).multiply(new T.Color(id ? '#ffe4cf' : '#ffdac1'))
    color.r /= .913
    color.g /= .624
    color.b /= .468
    const paint = new T.MeshToonMaterial({color, toneMapped: false, name: 'Jaw shadow'})
    paint.onBeforeCompile = shader => {
      shader.vertexShader = 'varying vec3 vRest;\n' + shader.vertexShader.replace(
        '#include <begin_vertex>', '#include <begin_vertex>\nvRest=position;')
      shader.fragmentShader = 'varying vec3 vRest;\n' + shader.fragmentShader.replace(
        /#include <lights_toon_fragment>[\s\S]+?vec3 outgoingLight = [^;]+;/, `
        vec3 outgoingLight = diffuseColor.rgb;
        float edge = 75. + .47*abs(vRest.x) - .17*vRest.x + .09*vRest.z;
        float jawShade = smoothstep(edge-2.,edge+2.,vRest.y);
        float hollow = smoothstep(32.,72.,vRest.y);
        outgoingLight *= mix(vec3(1.,.973,.96), vec3(.86,.60,.58),jawShade);
        outgoingLight *= 1.-.065*hollow;
        #if NUM_DIR_LIGHTS > 0
          vec3 key=directionalLights[0].color;
          float peak=max(.001,max(key.r,max(key.g,key.b)));
          outgoingLight *= mix(vec3(1.),key/peak,.39)*mix(.58,1.,smoothstep(.02,2.65,peak));
        #endif`)
    }
    throatPaints.set(key, paint)
  }
  return throatPaints.get(key)
}

const neckPaint = new T.MeshStandardMaterial({vertexColors:true,roughness:.95,toneMapped:false})
neckPaint.onBeforeCompile = shader => {
  shader.vertexShader='varying float vThroat;\n'+shader.vertexShader.replace(
    '#include <begin_vertex>','#include <begin_vertex>\nvThroat=position.y;')
  shader.fragmentShader='varying float vThroat;\n'+shader.fragmentShader.replace('#include <opaque_fragment>', `
    vec3 light=outgoingLight/max(diffuseColor.rgb,vec3(.01));
    float en=dot(light,vec3(.25,.63,.12));
    float edge=smoothstep(70.,128.,vThroat);
    float level=.24+.62*smoothstep(.026,.45,en)+.15*smoothstep(.16,.86,en);
    vec3 base=diffuseColor.rgb*mix(vec3(1.47,1.43,1.34),vec3(1.27,1.09,1.06),edge);
    outgoingLight=base*level*mix(vec3(1.),clamp(light/max(.15,en),vec3(.51),vec3(1.54)),.38);
    #include <opaque_fragment>`)
}
let skinSurface
function collarSkin() {
  return (skinSurface ??= new T.MeshStandardMaterial({
    vertexColors: true, roughness: .61, normalMap: skinDetail(), normalScale: new T.Vector2(.23, .23),
  }))
}
function collection(look, tone, gear, face, summer = false) {
  const neck = new Surface()
  const profile = [
    ...(summer ? [[-49,70,9,43],[-12,86,9,58],[16,78,9,60],[49,60,10,56]]
      : [[-19,124,3,75],[16,96,8,76],[49,64,10,66]]),
    [82, 44, 8, 47],
    [107, 43, 7, 46],
    [125, 45, 8, 49],
    [179, 48, 8, 48],
  ]
  const skin = color(tone)
  neck.grid(60, 34, (u, v) => {
    const y = lerp(summer ? -49 : -19, 179, v),
      a = PI * 2 * (u - 0.5)
    const [r, c, d] = section(profile, y)
    // The two neck tendons diverge from the collarbone towards the ears.
    // Feather their relief into the nape where the face atlas takes over.
    const height = bell((y - 79) / 42)
    const angle = abs(a) - .28 - 1.12 * smoothstep(y, 36, 135)
    const tendon = height * bell(angle / .23)
    const hollow = height * bell((angle + .29) / .26)
    const throat = bell(a / .29) * bell((y - 85) / 13)
    const relief = 2.6 * tendon - 1.5 * hollow + (look === 2 ? 1 : 2.5) * throat
    const jaw = bell((y - 111) / 22) * smoothstep(cos(a), -.1, .72)
    const shade = .69 - .24 * jaw - .21 * bell((y - 50) / 17) + .045 * tendon - .059 * hollow
    const tint = skin.clone().multiplyScalar(lerp(shade, .56, smoothstep(y, 98, 134)))
    tint.g *= 1 - .039 * height
    tint.b *= 1 + .023 * height
    return [vec((r + relief) * sin(a) * (look === 2 ? .9 : 1), y, c + (d + relief) * cos(a)), tint, u, v * .4]
  })
  const detail = new Surface()
  for (const s of [-1, 1]) {
    const mirror = (pts) => pts.map(([x, y, z]) => [s * x, y, z])
    if (gear === 4) {
      // Gilt studs on the lobes, with a small jade drop under the wire.
      detail.oval('#bf8844', 71 * s, 14, 17, 2.2, 2.2, 2.6)
      detail.oval('#fff2ce', 71 * s, 14.4, 18.3, 1.5, 1.5, 1.8)
      detail.stroke('#e6ba77', .57, mirror([[71,14,17],[72,10,17],[72,6,17]]), 8)
      detail.oval('#47827c', 72 * s, 5, 17, 2.4, 3.65, 2.3)
      detail.oval('#d3fff0', 72.5 * s, 6, 19, .79, 1.03, .52)
    }
    if (gear === 3) {
      const hoop = Array.from({length: 31}, (_,i) => {
        const a = i * PI / 15
        return [s * (71 + 4.3 * cos(a)), 7 + 6.2 * sin(a), 21 + 2.2 * cos(a)]
      })
      detail.stroke('#d6a363', .83, hoop, 32)
      detail.oval('#ffedca', s * 71, 13, 21, 1.4, 1.4, 1.2)
    }
    if (gear === 2) {
      // The lobes of the four GLB heads sit at different depths and widths.
      const [x, y, z] = [[75, 13, 11], [76, 11, 8], [71, 13, 17], [76, 15, 22]][face]
      detail.oval('#f9edd3', x * s, y, z, 2.6, 2.6, 2.8)
      detail.oval('#dab77b', x * s, y - 4, z, 1.3, 2.8, 1.4)
    }
    if (gear === 1) {
      const frame = []
      for (let j = 0; j <= 28; j++) {
        const t = (j * PI) / 14,
          x = 33 + 24 * cos(t) * (1 + 0.1 * sin(t))
        frame.push([x * s, 47 + 20 * sin(t), 111 - 0.17 * (x - 35)])
      }
      detail.stroke('#342c2b', 1.5, frame, 36)
      detail.stroke('#8d7151', .75, mirror([[10, 48, 114], [9, 45, 107], [9, 42, 100]]), 8)
      detail.oval('#cda88b', 9 * s, 42, 99, 1.6, 4.5, 2)
      detail.stroke(
        '#4c4131',
        1.4,
        mirror([
          [56, 52, 107],
          [65, 52, 99],
          [76, 53, 40],
          [78, 57, 6],
          [78, 43, -8],
        ]),
      )
      detail.oval('#cba974', 58 * s, 52, 106, 3.2, 1.7, 1.8)
    }
  }
  if (gear === 1)
    detail.stroke('#674e34', 1.3, [
      [-10, 51, 115],
      [0, 55, 117],
      [10, 51, 115],
    ])
  return {
    neck: neck.geometry(),
    detail: detail.geometry(),
    solid,
  }
}

function graphic(w, h, paint) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  paint(ctx)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return new T.MeshStandardMaterial({
    map,
    roughness: 0.92,
    alphaTest: 0.4,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  })
}

function waveMark(ctx, x, y, k) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(k, k)
  for (let j = 0; j < 3; j++) {
    ctx.fill(new Path2D('M-38 3 Q-24 -12 0 -3 T38 -5 Q25 13 0 5 T-38 3'))
    ctx.translate(0, 13)
  }
  ctx.restore()
}

// Project the jacket yoke and cuffs in the A-pose. The lines travel with
// the original sleeve triangles and stay crisp even across coarse UV seams.
function jacketPrint(c, style, graduation) {
  const panel = css(style.trim)
  const accent = css(style.pack[4])
  c.save()
  c.translate(512, 464)
  c.scale(690, -610)
  c.fillStyle = panel
  c.beginPath()
  c.moveTo(-.65, .90)
  c.lineTo(-.226, .476)
  c.quadraticCurveTo(0, .4, .226, .476)
  c.lineTo(.65, .90)
  c.closePath()
  c.fill()
  // The yoke seam follows the original shoulder panel in the same UVs.
  c.strokeStyle = 'rgba(0,14,34,.23)'
  c.lineWidth = .0035
  c.stroke()
  c.strokeStyle = 'rgba(255,255,255,.57)'
  c.lineWidth = .0018
  c.setLineDash([.006,.003])
  c.beginPath()
  c.moveTo(-.226, .484)
  c.quadraticCurveTo(0, .408, .226, .484)
  c.stroke()
  c.setLineDash([])
  // Rib binding around the sweatshirt neck and the two drawstring eyelets.
  c.beginPath()
  c.moveTo(-.103, .714)
  c.quadraticCurveTo(0, .602, .103, .714)
  c.lineWidth = .023
  c.strokeStyle = 'rgba(4,20,36,.13)'
  c.stroke()
  c.lineWidth = .014
  c.strokeStyle = panel
  c.stroke()
  c.strokeStyle = 'rgba(4,20,36,.24)'
  c.lineWidth = .007
  c.setLineDash([.0015, .003])
  c.stroke()
  c.setLineDash([])
  for (const sign of [-1, 1]) {
    c.beginPath()
    c.arc(.035 * sign, .664, .007, 0, 2 * PI)
    c.lineWidth = .003
    c.strokeStyle = 'rgba(21,34,45,.46)'
    c.stroke()
  }
  for (const side of [-1, 1]) {
    c.save()
    c.scale(side, 1)
    c.beginPath()
    c.moveTo(.227, .403)
    c.lineTo(.56, .736)
    c.lineWidth = .031
    c.strokeStyle = panel
    c.stroke()
    c.beginPath()
    c.moveTo(.43, .13)
    c.lineTo(.76, .46)
    c.lineWidth = .014
    c.strokeStyle = accent
    c.stroke()
    c.restore()
  }
  c.restore()
  c.fillStyle = graduation ? accent : panel
  c.textAlign = 'center'
  c.font = 'italic 900 43px Georgia, serif'
  c.fillText('ZJU', 512, 250)
  c.font = 'bold 11px Arial, sans-serif'
  c.fillText(graduation ? 'GRADUATE' : 'Q I U   S H I', 512, 268)
}

// A skinned screen-print follows the chest and upper sleeves. Sharing the
// original joint influences makes it lie flat through all gait transitions.
function embroidery(body, source, look) {
  const patches = (source.patches ??= [])
  if (!patches[look]) {
    const geometry = new T.BufferGeometry()
    const { labels, attributes, index } = source
    const style = styles[look]
    const jacket = look >= 3
    const map = new T.BufferAttribute(new Float32Array(labels.length * 2), 2)
    const p = attributes.position
    for (let i = 0; i < labels.length; i++) {
      const x = p.getX(i),
        y = p.getY(i)
      if (jacket) {
        const back = p.getZ(i) < -.06 && abs(x) < .115
        map.setXY(i, (512 + 690 * x) / 1024, (48 + 610 * (back ? Math.min(.6, y) : y)) / 512)
      }
      else if (abs(x) < 0.2) map.setXY(i, 0.25 + x * 1.98, (y - 0.26) * 3.52)
      else map.setXY(i, 0.75, 0.5 - ((abs(x) - y + 0.812) / 2 - 0.319) * 6)
    }
    const triangles = []
    for (let j = 0; j < index.count; j += 3) {
      const [a, b, c] = index.array.subarray(j, j + 3)
      if (labels[a] !== parts.sweater) continue
      if (jacket) {
        // Suppress the mirrored lettering behind the backpack.
        if ([a, b, c].every(i => abs(p.getX(i)) < .21 && p.getZ(i) < 0 && p.getY(i) < .435)) continue
        triangles.push(a, b, c)
        continue
      }
      const sleeve = abs(p.getX(a)) > 0.2
      if (
        [a, b, c].some((i) => (sleeve ? abs(p.getX(i)) <= 0.2 : abs(p.getX(i)) > 0.154 || p.getZ(i) < 0.01))
      )
        continue
      if ([a, b, c].every((i) => map.getY(i) < 0) || [a, b, c].every((i) => map.getY(i) > 1)) continue
      triangles.push(a, b, c)
    }
    geometry.setIndex(triangles)
    for (const key of ['normal', 'skinIndex', 'skinWeight', 'uv1']) geometry.setAttribute(key, attributes[key])
    geometry.setAttribute('position', source.fits[look])
    geometry.setAttribute('uv', map)
    const material = graphic(1024, 512, (c) => {
      if (jacket) return jacketPrint(c, style, look === 10)
      c.fillStyle = css(style.trim)
      c.textAlign = 'center'
      c.font = 'italic 900 112px Georgia, serif'
      c.fillText(['ZJU', '1897', 'ZJU'][look], 256, 221)
      waveMark(c, 256, 260, 1.18)
      c.font = 'bold 23px Arial, sans-serif'
      c.fillText(['ZHOUSHAN', 'ZHEJIANG', 'OCEAN'][look], 256, 339)
      c.fillRect(573, 197, 360, 78)
      c.fillStyle = look === 0 ? '#5c9baf' : css(style.trim)
      c.fillRect(573, 286, 360, 19)
    })
    knit(material)
    patches[look] = { geometry, material }
  }
  const { geometry, material } = patches[look]
  let decal = body.children.find((c) => c.name === 'Varsity')
  if (!decal) {
    decal = new T.SkinnedMesh(geometry, material)
    decal.name = 'Varsity'
    decal.frustumCulled = false
    decal.receiveShadow = true
    decal.bind(body.skeleton, body.bindMatrix)
    body.add(decal)
  }
  // A classmate wearing the same print may have a different build.
  // Share the design, but follow this wearer's actual skinned surface.
  const pos = body.geometry.attributes.position
  decal.material = material
  if (pos === geometry.attributes.position) {
    decal.geometry = geometry
    return
  }
  const variants = (patches[look].variants ??= new WeakMap())
  if (!variants.has(pos)) {
    const fitted = new T.BufferGeometry()
    Object.assign(fitted.attributes, geometry.attributes)
    fitted.setIndex(geometry.index)
    fitted.setAttribute('position', pos)
    fitted.setAttribute('normal', body.geometry.attributes.normal)
    variants.set(pos, fitted)
  }
  decal.geometry = variants.get(pos)
}

const bags = new WeakMap()
function luggage(bag, cap, look) {
  const key = bag.geometry.attributes.normal
  if (!bags.has(key)) bags.set(key, { bag: bag.geometry, cap: cap.geometry, variants: [] })
  const original = bags.get(key)
  const style = styles[look]
  const [strap, body, seam, pocket, tag] = style ? style.pack.map(css) : look === styles.length + 1 ?
    ['#363a3c','#60635e','#262625','#4d524e','#c48a4e'] :
    ['#343238','#464454','#232127','#414153','#8b837a']
  if (!original.variants[look]) {
    const swatches = [
      '#162638',
      '#234573',
      '#101929',
      '#2c5a8b',
      '#f6b65b',
      '#e4d4ae',
      '#bdae8c',
      '#baac8a',
    ].map(color)
    const palette = [strap, body, seam, pocket, tag, body, pocket, seam].map(color)
    function dye(source, isBag) {
      const g = new T.BufferGeometry()
      Object.assign(g.attributes, source.attributes)
      g.setIndex(source.index)
      const p = source.attributes.position
      const rgb = source.attributes.color
      const pos = new T.BufferAttribute(new Float32Array(p.count * 3), 3)
      const attr = new T.BufferAttribute(new Float32Array(p.count * 3), 3)
      const v = new T.Color()
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(rgb, i)
        const match = swatches.findIndex((c) => abs(c.r - v.r) + abs(c.g - v.g) + abs(c.b - v.b) < 0.006)
        if (match >= 0) v.copy(palette[match])
        const x = p.getX(i),
          y = p.getY(i),
          z = p.getZ(i)
        // Narrow the webbing around its centreline; keep the buckle on it
        // and taper back to the original geometry at both attachment points.
        const web = isBag ? smoothstep(z, -.115, -.064) : 0
        const centre = .106 + .017 * smoothstep(y, .098, .26) + .046 * (1 - smoothstep(y, -.123, -.053))
        const strapX = Math.sign(x) * (centre + (abs(x) - centre) * .7 + .004)
        const lift = -.001 * smoothstep(y, .189, .29)
        pos.setXYZ(i, lerp(x, strapX, web), y + web * lift, z + .002 * web * smoothstep(z, .09, .148))
        if (web) v.multiplyScalar(1 + web * (.34 - .59 * smoothstep(abs(abs(x) - centre), .018, .03)))
        if (isBag) v.multiplyScalar(0.91 + 0.13 * smoothstep(y, -0.18, 0.19))
        attr.setXYZ(i, v.r, v.g, v.b)
      }
      g.setAttribute('position', pos)
      g.setAttribute('color', attr)
      return g
    }
    const label = graphic(512, 240, (c) => {
      c.fillStyle = seam
      c.fillRect(0, 0, 512, 240)
      c.fillStyle = look === 2 ? '#fff4de' : '#f0ead6'
      c.fillRect(13, 12, 486, 216)
      c.strokeStyle = strap
      c.lineWidth = 2
      c.setLineDash([11, 6])
      c.strokeRect(25, 24, 462, 192)
      c.fillStyle = body
      waveMark(c, 116, 96, 1.68)
      c.fillStyle = seam
      c.textAlign = 'center'
      c.font = '900 106px Georgia, serif'
      c.fillText('ZJU', 325, 137)
      c.font = 'bold 26px Arial, sans-serif'
      c.fillText(look >= 3 ? 'Q I U S H I   •   1 8 9 7' : 'O C E A N   •   1 8 9 7', 318, 178)
    })
    const detail = new Surface()
    const dyedBag = dye(original.bag, true)
    // Edge binding, zipper pulls and a small enamel pin on the outer pocket.
    for (const s of [-1, 1]) {
      // Rows in the source bag use nine vertices per loop. Trace the
      // raised seams on the front of the padded section, above the clip.
      const web = dyedBag.attributes.position
      const binding = color(strap).lerp(color('#a0aec0'), .09)
      for (const edge of [5, 7]) {
        const path = []
        for (let i = 1800 + edge; i <= 1890 + edge; i += 9) {
          path.push([1000 * web.getX(i) * s, 1000 * web.getY(i), 1000 * web.getZ(i)])
        }
        detail.stroke(binding, 1.1, path, 22)
      }
      detail.stroke(seam, 1.5, [
        [136 * s, -166, -270],
        [134 * s, -54, -268],
        [112 * s, -34, -275],
        [0, -35, -279],
      ])
      detail.stroke(strap, 2.2, [
        [93 * s, 151, -262],
        [102 * s, 88, -266],
        [102 * s, -32, -266],
      ])
      detail.stroke('#baad92', 1.2, [
        [28 * s, -181, -310],
        [83 * s, -181, -310],
        [100 * s, -170, -309],
        [100 * s, -103, -309],
      ])
    }
    detail.oval('#dcd4bd', -72, -129, -310, 20, 20, 3)
    detail.oval(tag, -72, -129, -313, 16, 16, 2)
    detail.oval('#fff2c6', -72, -127, -315, 8, 8, 1.5)
    detail.stroke(strap, 2.3, [
      [102, -102, -312],
      [57, -102, -312],
      [51, -93, -312],
    ])
    detail.stroke('#caa269', 2.3, [
      [82, -70, -317],
      [84, -90, -321],
      [78, -101, -318],
      [78, -87, -318],
    ])
    original.variants[look] = {
      bag: dyedBag,
      cap: dye(original.cap, false),
      label,
      patch: new T.PlaneGeometry(133, 61).rotateY(PI).translate(0, 81, -289),
      detail: detail.geometry(),
    }
  }
  const set = original.variants[look]
  bag.geometry = set.bag
  cap.geometry = set.cap
  attach(bag, 'Canvas label', set.patch, set.label).castShadow = false
  attach(bag, 'Binding', set.detail, solid)
}
