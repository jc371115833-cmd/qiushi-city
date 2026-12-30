import * as T from 'three'
import { Water } from 'three/examples/jsm/objects/Water.js'
import { graphics } from '../../../platform/graphics.ts'
import { sceneryTexture } from '../../../engine/scene/scenery.js'
import { canvasMap, random } from '../../../engine/scene/kit.js'
import { lakeFinish } from './bridge.js'
import { metres } from './model.js'
import { plantLotus } from './lotus.js'
import { plantGroves } from './groves.js'

const materials = import.meta.glob('../assets/*.jpg', { eager: true, import: 'default', query: '?url' })
const loader = new T.TextureLoader()
const tile = (texture) => {
  texture.wrapS = texture.wrapT = T.RepeatWrapping
  texture.anisotropy = 4
  return texture
}
const full = graphics() === 'high'
async function pavement(name) {
  const [map, normalMap, roughnessMap] = await Promise.all(
    ['Color', 'NormalDX', 'Roughness'].map(async (part) => {
      const src = materials['../assets/' + name + '_' + part + '.jpg']
      return tile(await loader.loadAsync(src))
    }),
  )
  map.colorSpace = T.SRGBColorSpace
  return new T.MeshStandardMaterial({ map, normalMap, roughnessMap, normalScale: new T.Vector2(0.82, -0.82), side: T.DoubleSide })
}

function waves() {
  // Integer frequencies keep the normal field seamless. Phase modulation
  // breaks up the regular stripes that stand out on a wide lakeside view.
  const n = 256, pixels = new Uint8Array(n * n * 4)
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = x * Math.PI * 2 / n, v = y * Math.PI * 2 / n
    const a = u + 0.12 * Math.sin(2 * u - 3 * v) + 0.05 * Math.sin(5 * u + 4 * v)
    const b = v + 0.16 * Math.sin(3 * u + 2 * v) + 0.06 * Math.sin(4 * u - 5 * v)
    const nx = 0.09 * Math.sin(9 * a + 4 * b) + 0.11 * Math.sin(17 * a + 6 * b) + 0.05 * Math.sin(47 * a + 39 * b)
    const ny = 0.17 * Math.sin(7 * a - 14 * b) + 0.09 * Math.sin(12 * a - 23 * b) + 0.08 * Math.sin(13 * a - 51 * b)
    const i = (y * n + x) * 4
    pixels[i] = 128 + 126 * nx
    pixels[i + 1] = 128 + 126 * ny
    pixels[i + 2] = 128 + 126 * Math.sqrt(1 - nx * nx - ny * ny)
    pixels[i + 3] = 255
  }
  const map = tile(new T.DataTexture(pixels, n, n))
  map.needsUpdate = true
  map.generateMipmaps = true
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  return map
}

function lakeSurface(lake, mobile) {
  const points = []
  for (let i = 0; i + 3 < lake.length; i += 2) points.push(new T.Vector2(lake[i], -lake[i + 1]))
  const geometry = new T.ShapeGeometry(new T.Shape(points))
  const normal = waves(), darkWater = new T.Color(0x203953)
  let water
  // Only the central lake needs a mirror pass. Small canals all share
  // the normal-mapped material, keeping touch devices to one scene pass.
  if (full && !mobile) {
    water = new Water(geometry, {
      textureWidth: 512, textureHeight: 512, waterNormals: normal, fog: true,
      waterColor: 0x428d93, distortionScale: 0.47, sunColor: 0xffedb9, side: T.DoubleSide,
    })
  } else {
    const uv = geometry.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 27, uv.getY(i) / 27)
    water = new T.Mesh(geometry, new T.MeshPhongMaterial({
      normalMap: normal, normalScale: new T.Vector2(0.35, 0.35), color: 0x408989,
      specular: 0x99d3d1, shininess: 65, reflectivity: 0.35, combine: T.MixOperation,
    }))
  }
  water.rotation.x = -Math.PI / 2
  return {
    water,
    update(time, sky, light, sun) {
      if (water.isWater) {
        const { uniforms } = water.material
        uniforms.time.value = time * 0.52
        uniforms.sunDirection.value.subVectors(sun.position, sun.target.position).normalize()
        uniforms.waterColor.value.set(0x428d93).lerp(darkWater, light.night)
        uniforms.sunColor.value.set(0xffedb9).multiplyScalar(light.direct)
      } else {
        if (!water.material.envMap) water.material.needsUpdate = true
        water.material.envMap = sky
        water.material.color.set(0x408989).lerp(darkWater, light.night)
        normal.offset.set(time * 0.006, time * 0.0028)
      }
    },
  }
}

// Grey granite in staggered courses. Share the already loaded concrete
// normal and roughness maps without baking a second set of image files.
function granite(concrete) {
  const deck = concrete.clone(), rand = random(206)
  deck.map = tile(canvasMap(512, 512, (g, w, h) => {
    const data = g.createImageData(w, h)
    for (let row = 0; row < 12; row++) {
      const y0 = Math.round(row * h / 12), y1 = Math.round((row + 1) * h / 12)
      const tones = Array.from({ length: 6 }, () => 174 + 16 * rand())
      for (let y = y0; y < y1; y++) for (let x = 0; x < w; x++) {
        const u = (x * 6 / w + 0.5 * (row % 2)) % 6
        const delta = y === y0 || u % 1 < 0.012 ? -42 : y === y1 - 1 || u % 1 > 0.988 ? 13 : 0
        const grey = tones[Math.floor(u)] + delta + (rand() + rand() - 1) * 31
        const n = (x + y * w) * 4
        data.data[n] = grey + 4
        data.data[n + 1] = grey
        data.data[n + 2] = grey + 1
        data.data[n + 3] = 255
      }
    }
    g.putImageData(data, 0, 0)
  }))
  deck.normalScale.set(0.32, -0.32)
  return deck
}

// A vertical gradient on the intrados approximates light bouncing up
// from the waterline. The same geometry also appears in reflections.
function vaultGlow() {
  return canvasMap(4, 128, (g, w, h) => {
    const map = g.createLinearGradient(0, h, 0, 0)
    map.addColorStop(0, '#fff1b2')
    map.addColorStop(0.21, '#ffb355')
    map.addColorStop(1, '#bc601e')
    g.fillStyle = map
    g.fillRect(0, 0, w, h)
  })
}

function finish(v, batch, material) {
  const { indices, kind } = batch
  const geometry = new T.BufferGeometry()
  const pos = new Float32Array(indices.length * 9)
  const tint = material.vertexColors, attrs = new Float32Array(indices.length * (tint ? 9 : 6))
  const color = new T.Color()
  const scale = ({ grass: 6.4, lawn: 6.4, brick: 1.83, gateBrick: 1.83, plaza: 7.2 / metres })[kind] ?? 3.5 / metres
  let p = 0, a = 0
  for (const j of indices) {
    const x1 = v[j + 5] - v[j], y1 = v[j + 6] - v[j + 1], z1 = v[j + 7] - v[j + 2]
    const x2 = v[j + 10] - v[j], y2 = v[j + 11] - v[j + 1], z2 = v[j + 12] - v[j + 2]
    const nx = Math.abs(y1 * z2 - z1 * y2), ny = Math.abs(x1 * z2 - z1 * x2), nz = Math.abs(x1 * y2 - y1 * x2)
    const horizontal = ny > nx && ny > nz
    for (let k = j; k < j + 15; k += 5) {
      pos[p++] = v[k]
      pos[p++] = v[k + 1]
      pos[p++] = v[k + 2]
      if (tint) {
        color.setHex(v[k + 3]).toArray(attrs, a)
        a += 3
      } else if (kind === 'vault') {
        attrs[a++] = 0.5
        attrs[a++] = v[k + 1] / 5.2
      } else {
        attrs[a++] = (horizontal || nz >= nx ? v[k] : v[k + 2]) / scale
        attrs[a++] = (horizontal ? -v[k + 2] : v[k + 1]) / scale
      }
    }
  }
  geometry.setAttribute('position', new T.BufferAttribute(pos, 3))
  geometry.setAttribute(tint ? 'color' : 'uv', new T.BufferAttribute(attrs, tint ? 3 : 2))
  geometry.computeVertexNormals()
  geometry.computeBoundingSphere()
  const mesh = new T.Mesh(geometry, material)
  mesh.receiveShadow = true
  mesh.castShadow = !batch.fine && !['grass', 'lawn', 'plaza', 'water', 'paving', 'road', 'glass', 'lantern'].includes(kind)
  return mesh
}

const lakeKinds = Object.fromEntries(Object.entries(lakeFinish).map(([name, id]) => [id, name]))

// A few parts of the original campus use a colour in place of a
// material id. Keep those fallbacks local to the affected groups.
function materialName(id, colour, group, road) {
  if (lakeKinds[id]) return lakeKinds[id]
  if (id === 4) return 'water'
  if (id === 1) return group === '南门' ? 'gateBrick' : 'brick'
  if (id === 3) return colour === 0x89a44b ? 'lawn' : 'grass'
  if (group === '南门' && !id) return 'gateStone'
  if (id === 6 || colour === 0x344c59) return 'glass'
  if (id === 8) return 'paving'
  if (id === 9) return group === 'SouthGate' ? 'plaza' : 'concrete'
  if (id === 10) return 'bulb'
  if (road && id === 2) return 'road'
  if (road && colour === 0xccc2b1) return group === 'Kerb' ? 'concrete' : 'paving'
  if ((group === '钟楼' || group === 'Clock_Dress') && colour === 0xede0c7) return 'tower'
  return 'solid'
}

// Group by material and neighbourhood. The 250k triangles in tactile
// paving and kerb trims are useful at ground level, not from across the lake.
function partition({ vertices: v, groups, roadStart }) {
  const batches = new Map()
  for (const [i, group] of groups.entries()) {
    const stop = (groups[i + 1]?.start ?? v.length / 5) * 5
    for (let j = group.start * 5; j < stop; j += 15) {
      const m = v[j + 4], x = v[j], z = v[j + 2]
      // The lake fan is followed by river channels in the same terrain
      // group. Only fan triangles have their first vertex at this origin.
      if (m === 4 && ((x === 306 && z === 323) || (v[j + 10] === 306 && v[j + 12] === 323))) continue
      const kind = materialName(m, v[j + 3], group.name, j >= roadStart * 5)
      const fine = group.name === 'Kerb' || (group.name === 'Paths' && v[j + 3] === 0xe3b86a)
      const unit = fine ? 48 : 110
      const key = kind + '/' + Math.floor(x / unit) + '/' + Math.floor(z / unit) + '/' + fine
      let batch = batches.get(key)
      if (!batch) batches.set(key, batch = { kind, fine, indices: [] })
      batch.indices.push(j)
    }
  }
  return batches.values()
}

export async function landscape(scene, model, mobile) {
  const [road, paving, concrete] = await Promise.all(['Asphalt015', 'PavingStones036', 'Concrete031'].map(pavement))
  const common = { side: T.DoubleSide }
  const sky = sceneryTexture('sky'), dusk = sceneryTexture('dusk')
  sky.mapping = dusk.mapping = T.EquirectangularReflectionMapping
  const glass = new T.MeshPhongMaterial({ ...common, color: 0x617888, envMap: sky, reflectivity: 0.54, combine: T.MixOperation })
  const deck = granite(concrete), grass = tile(sceneryTexture('leafy_grass'))
  const brick = new T.MeshLambertMaterial({ ...common, map: tile(sceneryTexture('red_brick')), color: 0xf3c5ac })
  const gateBrick = brick.clone()
  gateBrick.emissiveMap = brick.map
  const surfaces = {
    road, paving, concrete, glass, deck, plaza: deck,
    gateStone: new T.MeshLambertMaterial({ ...common, vertexColors: true }),
    trim: new T.MeshLambertMaterial({ ...common, vertexColors: true }),
    vault: new T.MeshLambertMaterial({ ...common, color: 0xd8c9b5, emissiveMap: vaultGlow() }),
    dial: new T.MeshLambertMaterial({ ...common, color: 0x1e2d39 }),
    indices: new T.MeshLambertMaterial({ ...common, color: 0xede0c7 }),
    tower: new T.MeshLambertMaterial({ ...common, color: 0xede0c7 }),
    lantern: new T.MeshBasicMaterial({ ...common, color: 0xffdf9f }),
    bulb: new T.MeshLambertMaterial({ ...common, color: 0xffedbe }),
    brick, gateBrick,
    grass: new T.MeshLambertMaterial({ ...common, map: grass, color: 0xc3ecac }),
    lawn: new T.MeshLambertMaterial({ ...common, map: grass, color: 0xadf5bb }),
    solid: new T.MeshLambertMaterial({ ...common, vertexColors: true }),
    water: new T.MeshPhongMaterial({ ...common, color: 0x488d96, envMap: sky, reflectivity: 0.26, combine: T.MixOperation }),
  }
  const district = new T.Group()
  district.scale.setScalar(metres)
  scene.add(district)
  const detail = []
  for (const batch of partition(model)) {
    const mesh = finish(model.vertices, batch, surfaces[batch.kind])
    district.add(mesh)
    if (batch.fine) detail.push(mesh)
  }
  const updateTrees = plantGroves(scene, model.trees, mobile)
  const updateLotus = plantLotus(district, mobile)
  const lake = lakeSurface(model.lake, mobile)
  district.add(lake.water)
  const trailLights = model.lamps.map(([x, z, h]) => ({
    x: x * metres, y: h * metres, z: z * metres, base: 0.28, size: 3.8, diameter: 8,
  }))
  const kit = { glass, mobile, colliders: [], trailLights }
  const local = new T.Vector3(), moonlight = new T.Color()
  // The same continuously changing sky weights drive local reflections,
  // façades and bridge lamps. The lantern puzzle keeps its unlit arches.
  function lightSurface(material, twilight, dark, light) {
    material.emissive.set(twilight).multiplyScalar(light.dusk)
      .add(moonlight.set(dark).multiplyScalar(light.night))
  }
  return {
    district, kit, sky, dusk, water: lake.water,
    update(camera, sun, time, day, screening) {
      const { light } = day
      updateTrees(time, camera)
      local.copy(camera.position).divideScalar(metres)
      updateLotus(local)
      for (const mesh of detail) {
        const bounds = mesh.geometry.boundingSphere
        mesh.visible = local.distanceTo(bounds.center) - bounds.radius < (mobile ? 22 : 37)
      }
      lightSurface(glass, 0x624020, 0xc58744, light)
      lightSurface(surfaces.bulb, 0xffbd5d, 0xffbd5d, light)
      lightSurface(surfaces.tower, 0x4a341d, 0x936335, light)
      lightSurface(surfaces.gateStone, 0x44311f, 0x715733, light)
      lightSurface(gateBrick, 0x714737, 0xa3694a, light)
      if (screening) {
        surfaces.trim.emissive.set(0x342d42)
        surfaces.vault.emissive.set(0x50496a)
      } else {
        lightSurface(surfaces.trim, 0x82461d, 0xc57532, light)
        lightSurface(surfaces.vault, 0xd3ccc3, 0xffffff, light)
      }
      surfaces.dial.emissive.set(day.isNight ? 0xfff8de : 0x000000)
      surfaces.indices.color.set(day.isNight ? 0x1e2d39 : 0xede0c7)
      surfaces.lantern.visible = day.isNight || day.evening
      lake.update(time, scene.background, light, sun)
      // These multipliers act on the maps' green channel (median 0.52
      // for asphalt, 0.69 for concrete). Keep dry paving matte in grazing
      // moonlight. Wet roads and stone still catch a sharp reflection.
      const wet = kit.roadWet?.value
      road.roughness = wet ? 0.42 : 1 + 0.78 * light.night
      deck.roughness = wet ? 0.42 : 1 + 0.28 * light.night
    },
  }
}
