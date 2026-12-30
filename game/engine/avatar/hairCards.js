import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { asset } from '../../assets/catalog.js'
import { illustratedHair } from './hairIllustration.js'
import { realisticHair } from './hairReal.js'

const { smoothstep } = T.MathUtils
const { abs, sin, PI } = Math
const vec = (x, y, z) => new T.Vector3(x, y, z)
const names = ['short02', 'short04', 'ponytail01', 'bob02', 'short04', 'bob02']
const styles = []
let pending

export function loadHair() {
  if (typeof document === 'undefined') return
  return pending ??= readCards().catch(() => {
    // The next preparation may retry. Until then, hairstyle() covers the skull.
    pending = null
  })
}

async function readCards() {
    const { scene } = await new GLTFLoader(new T.LoadingManager()).loadAsync(asset('character/hair-cards.glb'))
    const fits = names.map((name, cut) => {
      const mesh = scene.getObjectByName(name)
      const map = mesh.material.map
      map.anisotropy = 4
      const geometry = mesh.geometry.clone()
      const p = geometry.getAttribute('position')
      for (let i = 0; i < p.count; ++i) {
        const fit = sculpt(p.getX(i) * 1000, p.getY(i) * 1000 - 1515, p.getZ(i) * 1000 - 41, cut)
        p.setXYZ(i, ...fit)
      }
      if (cut === 3) {
        geometry.scale(-1, 1, 1)
        const indices = geometry.index.array
        for (let i = 0; i < indices.length; i += 3) {
          const point = indices[i]
          indices[i] = indices[i + 1]
          indices[i + 1] = point
        }
      }
      geometry.computeVertexNormals()
      geometry.computeTangents()
      geometry.computeBoundingBox()
      geometry.computeBoundingSphere()
      return { geometry, map }
    })
    styles.push(...fits)
}

// Convert from the neutral MakeHuman skull to the campus portrait bone in mm.
// Open the bob around both eyes and shorten the tail above the rucksack.
function sculpt(x, y, z, cut) {
  const front = smoothstep(z, 34, 87)
  const crown = smoothstep(y, 49, 120)
  const nape = smoothstep(-z, 34, 65) * smoothstep(-y, -23, 53)
  const temple = smoothstep(abs(x), 51, 78)
  const tuck = smoothstep(49 - abs(y - 18), 3, 35) * smoothstep(52 - abs(z), 0, 35) * temple
  if (cut === 0) {
    return [x * (1.038 - .02 * temple - .099 * tuck), y * 1.015 + 2 * front - 4 * (1 - crown) + nape * 30,
      z * (1.18 - .184 * front) - 4 * front * (1 - crown) + 35 * nape]
  }
  if (cut === 1 || cut === 2 || cut === 4) {
    const pony = cut === 2
    const tail = pony ? smoothstep(-z, 78, 105) : 0
    const fall = cut === 4
    const back = smoothstep(-z, 0, 75)
    const neckline = pony ? smoothstep(-y, -8, 36) * smoothstep(-z, 24, 47) * (1 - tail) : 0
    const sideburn = pony ? 0 : smoothstep(z, 25, 52) * smoothstep(96 - y, 0, 72)
    const width = 1.056 + .05 * crown + (.03 + .047 * back) * (1 - front)
    const height = y * (pony ? 1.065 : 1.122) - front * (pony ? 14 : fall ? 25 : 10)
    const depth = z * (1.15 + .079 * front + .096 * back * (1 - tail)) - 6 * front * (1 - crown)
    return [
      x * (width - (pony ? .065 : .105) * tuck - .23 * sideburn),
      height + nape * (pony ? 31 : 23) * (1 - tail) + 26 * neckline + 56 * tail * smoothstep(-y, -50, 220),
      depth + nape * (pony ? 30 : 25) * (1 - tail) + 23 * neckline - 14 * sideburn,
    ]
  }
  if (cut === 3) {
    const length = 1 - smoothstep(y, -80, 22)
    const spread = front * (1 - smoothstep(x, 6, 45)) * (1 - smoothstep(y, 20, 136))
    const cheek = smoothstep(z, -6, 85)
    return [x * (1.025 + .02 * crown - .1 * length * cheek) - spread * (52 - 13 * length) + 7 * length * sin(y * .067),
      y * 1.08 - length * (33 + 72 * cheek) + front * (1 - smoothstep(abs(x), 24, 74)) * 21,
      z * 1.07 - spread * 34 + length * (67 * cheek - 12 * (1 - cheek))]
  }
  const sweep = front * (1 - smoothstep(x, 12, 51)) * (1 - smoothstep(y, 28, 121))
  const lift = front * (1 - smoothstep(abs(x), 25, 70))
  return [x * 1.012 - sweep * 40,
    y * 1.087 + 24 * lift * (1 - crown) + 6 * crown,
    z * 1.08 - 20 * sweep]
}

export function hairCards(hair, cut, tone, template, realistic = false, anime = false, natural = false) {
  if (Number.isInteger(template)) {
    if (anime) return illustratedHair(hair, cut, tone, true)
    const shape = illustratedHair(hair, cut, tone, false, natural && (cut === 2 || cut === 4))
    return realistic ? realisticHair(shape, new hair.constructor(), cut, tone) : shape
  }
  const style = styles[cut]
  if (!style) return
  if (!style.material) {
    style.material = new T.MeshPhysicalMaterial({
      color: new T.Color(tone).multiplyScalar(1.67),
      map: style.map, side: T.DoubleSide,
      roughness: .77, specularIntensity: .29, alphaTest: .34,
    })
    style.fringe = fringe(hair, cut, tone)
  }
  return style
}

// Fine ribbons use a second draw with fading ends. Keep the dense card
// surfaces depth-writing so the fringe behind the skull stays hidden.
function fringe(hair, cut, tone) {
  let seed = 37 + cut
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  function sweep(points, width, layers = 3) {
    const curve = new T.CatmullRomCurve3(points.map(p => vec(...p)))
    const path = curve.getPoints(19)
    const frames = path.map((p, i) => {
      const tangent = curve.getTangent(i / 19)
      const side = vec().crossVectors(tangent, vec(p.x * .88, 0, p.z + 30)).normalize()
      return { p, side, tangent, normal: vec().crossVectors(side, tangent).normalize() }
    })
    for (let j = 0; j < layers; j++) {
      const shift = rand(), curl = rand() * 2 - 1
      const base = new T.Color(tone).multiplyScalar(.92 + .54 * rand())
      const scatter = j ? curl * width * .91 : 0
      const radius = j ? width * (.22 + .36 * rand()) : width * .8
      hair.grid(4, 19, (u, t) => {
        const { p, side, tangent, normal } = frames[Math.round(t * 19)]
        const a = 2 * u - 1
        const rise = sin(2.6 * t) * (1 - t ** 8)
        const taper = (.67 + .48 * sin(t * PI)) * (1 - t ** 3)
        const tip = smoothstep(t, .32, 1)
        const q = p.clone().addScaledVector(side, radius * taper * a + tip * (scatter + a + 1.5 * sin(7 * t + shift * 13)))
          .addScaledVector(normal, (j * .65 + (1 - a * a) * .2 * radius) * rise)
          .addScaledVector(tangent, (shift * 16 - 6) * tip)
        return [q, base, shift + u * radius * .035, .52 + t * .455]
      })
    }
  }

  if (cut === 0) {
    for (let i = 0; i < 12; ++i) {
      const t = i / 11
      sweep([[-36 + 71 * t, 132, 60], [-43 + 88 * t, 112, 100 - 15 * (1 - t)],
        [-51 + 110 * t, 89, 109 - 32 * (1 - 2 * t) ** 2],
        [-45 + 105 * t, 66 + 7 * sin(i * 1.3), 105 - 38 * (1 - 2 * t) ** 2]], 12)
    }
  } else if (cut === 4) {
    for (let i = 0; i < 12; ++i) {
      const f = (i - 5.5) / 5.5, x = 63 * f, r = f * f
      sweep([[x * .41, 154, 2], [x * .95 + 6, 141 - 16 * r, 83 - 39 * r],
        [x + 5 + sin(i * 2) * 3, 92 - 9 * r, 109 - 40 * r], [x - 9 * sin(i * .66), 60 + 8 * sin(i * 2), 106 - 37 * r]], 13)
    }
    for (const s of [-1, 1]) {
      sweep([[39 * s, 120, 51], [62 * s, 105, 67], [73 * s, 72, 52], [69 * s, 44, 41]], 13)
      sweep([[22 * s, 144, 43], [50 * s, 117, 90], [66 * s, 78, 72], [72 * s, 55, 42]], 13)
    }
  } else if (cut === 1) {
    for (let j = 0; j < 7; j++) {
      const t = j / 6
      sweep([[18, 145 - 20 * t, 33 + 40 * t], [-9 + 20 * t, 146 - 33 * t, 65 + 44 * t],
        [-50 + 24 * t, 122 - 25 * t, 74 + 36 * t], [-68 + 27 * t, 87 - 12 * t, 53 + 46 * t],
        [-75 + 28 * t, 48 + 13 * t, 26 + 60 * t]], 11)
    }
    sweep([[11, 129, 66], [43, 117, 86], [61, 89, 76], [68, 58, 48]], 13)
    sweep([[26, 136, 55], [54, 114, 76], [69, 86, 64], [72, 50, 49]], 16)
    sweep([[23, 137, 55], [43, 113, 87], [63, 79, 74], [68, 53, 50]], 12)
    sweep([[12, 121, 77], [9, 107, 106], [-11, 90, 113], [-38, 68, 95]], 8)
    sweep([[6, 125, 78], [-5, 114, 102], [-20, 88, 112], [-46, 69, 97]], 9)
    sweep([[0, 138, 80], [-14, 118, 103], [-35, 91, 104], [-56, 54, 83]], 8)
  } else {
    for (const sign of [-1, 1]) {
      const m = pts => pts.map(([x, y, z]) => [x * sign + 3, y - 2 * sign, z])
      if (cut === 2) {
        sweep(m([[7, 120, 71], [23, 110, 98], [39, 91, 98], [49, 67, 83]]), 5)
        sweep(m([[21, 122, 59], [41, 105, 85], [58, 76, 74], [66, 47, 62], [62, 14, 58], [70, -27, 42]]), 5)
        sweep(m([[14, 119, 68], [23, 104, 96], [42, 84, 102], [59, 60, 76]]), 6)
      } else if (cut === 3) {
        sweep(m([[42, 115, 57], [57, 79, 85], [61, 31, 76], [56, -21, 75], [67, -65, 82]]), 6)
        sweep(m([[39, 118, 62], [56, 80, 86], [60, 36, 82], [57, -16, 77], [69, -83, 96]]), 3)
      } else {
        if (sign > 0) sweep(m([[27, 135, 54], [51, 109, 87], [69, 61, 60], [65, 1, 49]]), 5)
      }
    }
  }
  if (cut === 1 || cut === 4) {
    for (const s of [-1, 1]) {
      sweep([[53 * s, 124, 46], [68 * s, 94, 55], [75 * s, 66, 43], [74 * s, 44, 31], [71 * s, 24, 28]], 13)
      sweep([[35 * s, 128, 63], [56 * s, 114, 82], [67 * s, 90, 77], [76 * s, 62, 51]], 12)
      sweep([[41 * s, 127, 60], [62 * s, 100, 70], [71 * s, 74, 59], [76 * s, 45, 34]], 12)
    }
  }
  const geometry = hair.geometry()
  const { color, uv } = geometry.attributes
  const tint = new Float32Array(color.count * 4)
  for (let i = 0; i < color.count; ++i) {
    const t = (uv.getY(i) - .52) / .455
    const opacity = smoothstep(t, 0, .47) * (1 - smoothstep(t, .69, .99))
    tint.set([color.getX(i), color.getY(i), color.getZ(i), opacity], 4 * i)
  }
  geometry.setAttribute('color', new T.BufferAttribute(tint, 4))
  geometry.computeTangents()
  return geometry
}
