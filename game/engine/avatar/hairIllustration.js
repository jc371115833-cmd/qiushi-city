import * as T from 'three'
import { sculptFringe } from './hairLocks.js'
import { studentFringe } from './hairNatural.js'
import { animeFringe, animeSilk, fitAnimeHair, templeCurls, smoothCrown } from './hairAnime.js'

const { PI, sin, cos, abs } = Math
const { smoothstep, lerp } = T.MathUtils
const v = (x, y, z) => new T.Vector3(x, y, z)
const styles = []
const animeStyles = []
const naturalStyles = []

// One mipmapped tile shared by all cuts. The red channel carries the value
// of each painted fibre. Green varies the broken glints, blue contains
// fine tapered ink lines. U is measured around the lock, V from root to tip.
let strokes
function brush() {
  if (strokes) return strokes
  const w = 512, h = 256
  const data = new Uint8ClampedArray(w * h * 4)
  let seed = 2127
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647
  const grain = Array.from({length: w}, rand)
  const noise = (x, period = w) => {
    const lo = Math.floor(x)
    return lerp(grain[lo & (period - 1)], grain[(lo + 1) & (period - 1)], x - lo)
  }
  for (let j = 0; j < h; ++j) {
    const t = j / h
    for (let i = 0; i < w; ++i) {
      const a = 2 * PI * i / w
      const p = i + 2.5 * sin(a * 5 + 6 * t) + 2 * sin(a * 2 - 5 * t)
      const bundle = noise(p * .0625, 32)
      const strand = noise(p * .25 + 39, 128)
      const sheen = .72 * strand + .28 * noise(p + 5)
      const value = 76 + 105 * bundle + 72 * strand + 16 * noise(p)
      const tip = .91 + .072 * bundle + .037 * strand
      data.set([value, 255 * sheen, 0, 255 * (1 - smoothstep(t, tip - .017, tip + .016))], (j * w + i) * 4)
    }
  }
  // Sweep individual tapered strokes in layers. Break the marks up over
  // their length, with sparse thinner highlights sitting on top of ink.
  for (let k = 0; k < 113; ++k) {
    const dark = k % 3 !== 0
    const base = w * rand(), arc = rand() * PI * 2
    const centre = rand(), length = .18 + .79 * rand()
    const width = (dark ? 1.65 : 2.8) + 4.15 * rand() ** 2
    const contrast = .45 + .55 * rand()
    for (let j = 0; j < h; ++j) {
      const t = j / h, distance = abs((t - centre) / length)
      if (distance >= 1) continue
      const radius = width * (1 - distance * distance)
      const x = base + 6 * sin(5 * t + arc) + 2 * cos(9 * t + 2 * arc)
      for (let i = Math.floor(x - radius); i <= x + radius; ++i) {
        const index = (j * w + (i & 511)) * 4
        const opacity = contrast * (1 - smoothstep(abs(i - x), .18 * radius, radius))
        if (dark) {
          data[index + 2] = Math.max(data[index + 2], 255 * opacity)
        } else {
          data[index] += 135 * opacity
          data[index + 1] += 140 * opacity
        }
      }
    }
  }
  const map = strokes = new T.DataTexture(new Uint8Array(data.buffer), w, h)
  map.wrapS = T.RepeatWrapping
  map.generateMipmaps = true
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.anisotropy = 4
  map.needsUpdate = true
  return map
}

function material(tone) {
  const mat = new T.MeshStandardMaterial({
    map: brush(), vertexColors: true, color: new T.Color(tone), roughness: .91, side: T.DoubleSide, alphaTest: .28,
  })
  // Pigment is deliberately independent of the surface normal. Keep a
  // smooth base colour, let light catch selected strands and ink the edges.
  mat.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
      vec4 pen = texture2D(map, vMapUv);
      diffuseColor.a *= pen.a;
    `).replace('#include <color_fragment>', '').replace('#include <opaque_fragment>', `
      float edge = abs(dot(normal, normalize(vViewPosition)));
      float contour = 1. - smoothstep(.04,.33,edge);
      float light = dot(outgoingLight, vec3(.3,.6,.1))/max(.012, dot(diffuse, vec3(.3,.6,.1)));
      float depth = smoothstep(.016,.049,dot(diffuse, vec3(.3,.6,.1)));
      vec3 tint = mix(diffuse * vec3(1.25,1.08,.79),mix(diffuse, vec3(dot(diffuse, vec3(.26,.65,.09))),.48),depth);
      float surface = mix(.66,1.12,smoothstep(.33,1.78,light));
      float dye = vColor.r * (.94 + .92 * (pen.r - .52) * vColor.b);
      float lightness = vColor.g * (.05 + 1.9 * pen.g * pen.g);
      float outline = clamp(.73 * contour + .64 * pen.b * vColor.b,0.,.91);
      vec3 silk = tint * mix(3.09,1.76,depth) * surface * dye;
      float streak = smoothstep(.73,.99,pen.r) * smoothstep(.71,.98,pen.g);
      silk += vec3(.078,.061,.045) * (lightness + .48*streak*vColor.b) * (.43+.57*surface);
      silk = mix(silk, tint * mix(.73,.49,depth), outline);
      outgoingLight = silk * (.38 + .62 * smoothstep(.055,.65,light));
      #include <opaque_fragment>
    `)
  }
  return mat
}

// The same two meshes serve gameplay and the editor. Construction is lazy,
// and a dye change shares the original geometry and brush texture.
export function illustratedHair(hair, cut, tone, anime = false, natural = false) {
  const cache = anime ? animeStyles : natural ? naturalStyles : styles
  if (cache[cut]) return cache[cut]
  const flyaways = new hair.constructor()
  const locks = []
  const tint = new T.Color(tone)
  let seed = 927 + 31 * cut
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647
  const shade = (k, gloss = 0, contrast = .47) => new T.Color(k, gloss, contrast)
  const centre = v(0, 64, 0)
  const pony = cut === 2, bob = cut === 5, long = cut === 3
  const short = cut === 0, wave = cut === 4, crop = short || cut === 1 || wave

  // A close-fitting underlayer. The hairline turns behind each ear and
  // rises towards the part instead of tracing a horizontal ring.
  hair.grid(48, 12, (u, t) => {
    const angle = (u - .5) * PI * 2
    const c = cos(angle), s = sin(angle)
    const ear = 28 * Math.exp(-((c / .31) ** 2))
    const neckline = 30 + c * (pony ? 17 : 33) + ear
    const hem = lerp(neckline, 117, smoothstep(c, .41, .98))
    const top = crop ? 90 : 96
    const theta = Math.acos((hem - 66) / top) * (1 - t)
    const r = sin(theta) * (.947 + .053 * smoothstep(t, .01, .16))
    return [v(81 * s * r, 66 + top * cos(theta), (c > 0 ? 115 : 114) * c * r),
      shade(.49 + .08 * t + .05 * sin(21 * angle)), 4 * u, t]
  })

  // A separate curved neckline tucks under the occiput, past the temples.
  // The short cuts need a lower edge and a narrow notch behind each ear.
  if (crop || pony) {
    hair.grid(44, 12, (u, t) => {
      const a = (u - .5) * PI * .96
      const s = sin(a), c = cos(a), side = abs(s)
      const line = (pony ? -8 : -21) + 36 * side ** 4 + 24 * side ** 18
      const y = lerp(line + 1.6 * sin(21 * a), 96, t)
      const width = 48 + 32 * smoothstep(y, -45, 53)
      const depth = 48 + 55 * smoothstep(y, -42, 60)
      return [v(s * width, y, -depth * c - 10), shade(.69 + .072 * cos(7 * a), .16 + .18 * t, .69), u * 2.95, .89 * (1 - t)]
    })
  }

  // Each lock is a tapered, curved lens. Keep the sectional axes continuous
  // as the centre line turns around the crown or curls over the shoulder.
  function lock(points, width, depth, style = {}) {
    const { face, value = 1, turn = 0, loose = 0, peak = .38 } = style
    const line = new T.CatmullRomCurve3(points.map(p => v(...p)))
    const interior = !!style.inside
    const slices = interior ? 3 : style.compact ? 4 : points.length > 6 ? 6 : width > 9 ? 7 : 8
    const steps = Math.max(interior ? 12 : 20, slices * (points.length - 1))
    const cols = interior ? 6 : style.compact ? 8 : width > 12 ? 10 : width > 4 ? 8 : width > 1.7 ? 5 : 4
    const seed = rand(), start = rand()
    const frames = []
    for (let i = 0; i <= steps; i++) {
      const t = i / steps
      // Average adjacent samples at guide joins. Keep roots and tips locked
      // while smoothing tight turns without subdividing the whole haircut.
      const h = Math.min(.055, 1.55 / steps)
      const before = line.getPoint(Math.max(0, t - h))
      const after = line.getPoint(Math.min(1, t + h))
      const tangent = after.clone().sub(before).normalize()
      const p = line.getPoint(t)
      if (i > 0 && i < steps) p.lerp(before.lerp(after, .5), .29)
      const axis = face ? v(...face) : p.clone().sub(centre).normalize()
      const side = v().crossVectors(tangent, axis).normalize()
      if (i) {
        const previous = frames[i - 1].side
        if (side.dot(previous) < 0) side.negate()
        const aligned = previous.clone().addScaledVector(tangent, -previous.dot(tangent)).normalize()
        side.lerp(aligned, .48).normalize()
      }
      const outward = v().crossVectors(side, tangent).normalize()
      const bulge = .05 + 1.02 * sin(Math.min(1, t * 3.6) * PI / 2)
      const taper = Math.max(.001, bulge * (1 - t ** (style.tail ?? 2)) ** .9)
      frames.push({ p, side, outward, tangent, taper })
    }
    const frame = t => frames[Math.round(t * steps)]
    const spread = Math.max(.14, Math.min(1.48, width / 14))
    // Retain the ring layout, not the guide curves. A second finish can
    // follow the same haircut without rebuilding its dense opaque mesh.
    locks.push({ start: hair.p.length / 3, cols, steps, width, interior })
    hair.grid(cols, steps, (u, t) => {
      const { p, side, outward, taper } = frame(t)
      const a = (u - .5) * PI * 2 + turn * (t - .5)
      const q = p.clone().addScaledVector(side, width * taper * sin(a))
        .addScaledVector(outward, depth * taper * cos(a))
      const wave = sin(t * 5 + seed * 12 + 3 * a)
      const shelf = .033 * wave + .074 * (seed - .5)
      const gloss = Math.exp(-(((t - peak - shelf) / .17) ** 2))
      const bounce = Math.exp(-(((t - .76 + shelf) / .12) ** 2))
      const ridge = .81 + .16 * cos(a) + .041 * wave
      const pigment = value * ridge * (.62 + .44 * smoothstep(t, .025, .29) - .21 * t ** 2)
      const light = pigment * (.93 * gloss + .44 * bounce)
      // Keep realistic lock tips slender until the strand mask takes over.
      return [q, shade(pigment, interior ? light * .65 : light, interior ? .67 : 1), start + u * spread, natural ? .88*t : t]
    })
    for (let k = 0; k < loose; ++k) {
      const offset = rand(), sign = k % 2 ? -1 : 1
      const radius = .25 + .31 * rand(), lift = 1.1 + rand() * 4.3
      const arc = sign * (.44 + rand() * .99)
      const color = tint.clone().multiplyScalar(1.22 + rand() * .95)
      flyaways.grid(2, steps, (u, t) => {
        const { p, side, outward, tangent, taper } = frame(t)
        const a = arc + .35 * sin(6 * t + 14 * offset)
        const reach = sin(PI * t) ** 1.3 * (lift + 2 * sin(4 * t + offset * 7))
        const shift = (2 * u - 1) * radius * sin(PI * t) ** .74
        const q = p.clone().addScaledVector(side, sin(a) * (width * taper + reach) + shift)
          .addScaledVector(outward, cos(a) * (depth * taper + reach) + .9 * shift)
          .addScaledVector(tangent, 3 * t ** 4)
        return [q, color, offset + .011 * u, .02 + t * .32]
      })
    }
  }

  // Nape and side layers follow the same attachment points as the forelocks.
  const split = [20, -7, -10, 8, 14, -6][cut]
  // The low knot and layered nape bring their own underlayers.
  if (!natural) {
    for (let j = 0; j <= 14; ++j) {
      const a = (j / 14 - .5) * PI * 1.16
      const s = sin(a), c = cos(a), d = abs(s), bend = sin(1.8 * j)
      const crown = [split * .8 + 12 * s, crop ? 144 : 149, 13 - 23 * c]
      const high = [56 * s, (crop ? 133 : 140) + 4 * bend, -72 * c]
      const mid = [81 * s, 93, (crop ? -113 : -117) * c]
      if (pony) {
        lock([[65 * s, -8 + 55 * d ** 4, -74 * c - 10], [76 * s, 40 + 22 * d, -104 * c - 7],
          [75 * s - 3, 82 + 6 * bend, -113 * c - 8], [45 * s - 15, 120, -79 * c - 36],
          [-44, 142, -90]], 19, 9, { inside: true, value: .81, loose: j % 3 === 0 ? 1 : 0 })
      } else if (bob || long) {
        const hem = bob ? -86 + 15 * s : -209 + 13 * d
        const bias = (bob ? 8 : 12) * sin(2.4 * j + .73)
        const curl = bob ? 90 + .7 * bias : 111
        lock([crown, high, mid, [89 * s + 6 * bend, 35, -119 * c],
          [98 * s + bias * .55, -18, -121 * c],
          [(bob ? 94 : 100) * s + 7 * bend, hem + 44 + bias, (bob ? -112 : -138) * c - 8],
          [curl * s + bias, hem + 12 + 12 * bend, (bob ? -96 : -149) * c - 12],
          [(bob ? 65 : 90) * s + bias, hem + 13 * bend, (bob ? -78 : -133) * c - 21]], 23, 14,
          { inside: true, face: [s, 0, -c], tail: bob ? 4.9 : 3.2, value: .73 + .11 * bend, loose: j % 3 ? 0 : 2 })
      } else {
        const hem = -21 + 73 * d ** 2.7 + 3 * sin(j * 1.7) - (wave ? 6 : 0)
        const twist = 5 * cos(j * 2.7) + (short ? -4 : 4)
        lock([crown, high, mid, [83 * s + twist, 43 + 26 * d ** 3, -108 * c - 8],
          [75 * s + 3 * bend + twist, hem + 34, -91 * c - 10],
          [63 * s + 6 * bend + twist, hem, -52 * c - 11]], 18, 8,
          { inside: true, value: .77 + .09 * bend, loose: d > .84 ? 1 : 0 })
        // Small tail wisps break the dense cut line under the occiput.
        if (d < .87) {
          lock([[73 * s, 96, -114 * c], [78 * s + twist, 52, -115 * c - 4],
            [74 * s + twist, hem + 32, -96 * c - 8],
            [65 * s + twist + 6 * bend, hem - 5, -51 * c - 9]], 9 + 2 * bend, 3.6,
            { value: .78, tail: 3.5, loose: 1 })
        }
      }
    }

    // An upper veil carries the S-curve through the lower lengths. Separate
    // smaller arcs at the crown prevent the side hair looking like a flat cap.
    if (bob || long) {
      for (let j = -3; j <= 3; ++j) {
        const p = j / 3, sweep = cos(j * 2.7 + .9)
        const a = 1.26 * p, s = sin(a), c = cos(a)
        const hem = bob ? -82 + 13 * s : -212 + 36 * sweep
        const path = [
          [split * .8, 154, -33],
          [49 * s + 9 * sweep, 142 + 3 * sweep, -71 * c],
          [86 * s + 7 * sweep, 96, -121 * c],
          [94 * s - 3 * sweep, 30 + 5 * sweep, -132 * c],
          [103 * s + 5 * sweep, -21, -133 * c],
          [105 * s + 15 * sweep, hem + 30, -(bob ? 128 : 156) * c - 10],
          [(bob ? 86 : 102) * s + 8 * sweep, hem + 8 * sweep, -(bob ? 106 : 160) * c - 16],
          [(bob ? 71 : 93) * s - 9 * sweep, hem + 11 * sweep, -(bob ? 93 : 151) * c - 12],
        ]
        lock(path, 11, 6.4, { inside: true, face: [s, 0, -c], value: .76 + .09 * sweep, tail: 3.4, loose: 1 })
      }
      for (const s of [-1,1]) {
        for (let j = 0; j < 3; j++) {
          const z = -27 + 25 * j, offset = 4 * sin(3 * j + 2 * s)
          lock([[split, 152, z + 15], [s * 43, 155 + offset, z + 11], [s * 79, 120, z + 21],
            [s * 94, 82, z + 24], [s * (104 - offset), 28, z - 12],
            [s * 103, -13, z - 13], [s * 99, -65, z + 9]], 9.5, 6.5,
            { inside: true, peak: .21, value: .9 + .02 * offset, loose: 1 })
        }
      }
    }
    // Overlay the nape with sheared arcs, rather than ending every lock
    // at the same distance from the crown. Side pieces pass behind the ear.
    if (crop) {
      const direction = short ? 1 : -1
      for (let j = -4; j <= 4; ++j) {
        const p = j / 4, u = sin(3.33 * j + .25), t = 1 - p ** 2
        const roll = direction * (8 + 6 * u)
        const path = [
          [split - roll * .4, 150, -25 + 11 * u],
          [39 * p - roll, 147 + 4 * u, -60 + 16 * p * p],
          [62 * p + roll * .2, 118 + 8 * u, -107 + 43 * p * p],
          [73 * p + roll * .5, 81 + 9 * u, -124 + 57 * p * p],
          [74 * p + roll, 54 - t * 16 + 8 * u, -116 + 58 * p * p],
          [64 * p + roll * 1.2, 44 - t * 32 + 12 * u, -99 + 47 * p * p],
        ]
        lock(path, 17, 6.8, { inside: true, peak: .31, value: .8 + .11 * u, loose: 1 })
      }
      for (const s of [-1, 1]) {
        for (let k = 0; k < 6; k++) {
          const t = k / 5, bend = cos(k * 3.5 + s)
          const path = [
            [split * .2 + s * 25, 144 - 38 * t, -34 + 110 * t],
            [s * (58 + 6 * bend), 130 - 22 * t, -28 + 91 * t],
            [s * (84 + 3 * bend), 109 - 23 * t, -45 + 88 * t],
            [s * (82 + 2 * bend), 85 - 13 * t, -61 + 85 * t],
            [s * (69 + 9 * t), 65 + 3 * t + 3 * bend, -76 + 91 * t],
          ]
          lock(path, 11.2 - 3 * t, 5.3, { face: [s, .1, -.3], value: .82 + .12 * bend, loose: 1 })
        }
      }
    }
    if (pony) {
      // The high tie is wrapped in hair. Carry the brushed-back temple
      // strands all the way around the head into the base of the tail.
      for (const s of [-1, 1]) {
        for (let j = 0; j < 6; j++) {
          const t = j / 5, sway = sin(12 * t + s)
          lock([[s * (49 + 20 * t), 131 - 60 * t, 78 - 36 * t],
            [s * (73 + 6 * t), 129 - 59 * t, 37 - 17 * t],
            [s * (82 + 2.1 * sway), 114 - 53 * t, -21 - 10 * t],
            [s * 66 - 3, 127 - 43 * t, -73 - 10 * t],
            [s * 14 - 12, 143 - 31 * t, -93 - 24 * t],
            [-58, 146, -101]], 13 - 4 * t, 6.5, { inside: true, value: .83 + sway * .08, loose: j % 2, tail: 3.5 })
        }
      }
      // Shift the wrapping strand along the tie axis as it coils twice.
      const spiral = (r, offset) => Array.from({ length: 23 }, (_, k) => {
        const a = .57 * k
        const x = -53 + .54 * k
        return [x + cos(a) * r * .61, 141 - .31 * k + cos(a) * r, -91 + sin(a) * r + offset]
      })
      lock(spiral(19, 0), 6.2, 6.7, { value: .74, tail: 6, inside: true })
      lock(spiral(20, 1), 2.9, 3.3, { value: .94, tail: 5, inside: true })
    }

    for (const s of [-1, 1]) {
      // Staggered roots on both banks of the part connect to the crown.
      for (let j = 0; j < 5; j++) {
        const f = j / 4
        const x = split * (.55 + f * .45)
        const y = (crop ? 145 : 151) + sin(j + s) * 3
        const root = [x, (crop ? 141 : 146) - 19 * f, -28 + 93 * f]
        const outer = [x + s * 27, y + 6 - 17 * f, -34 + 103 * f]
        if (pony) {
          lock([root, outer, [s * 56, 142 - 21 * f, -47 + 84 * f], [s * 75, 124 - 21 * f, -55 + 43 * f],
            [s * 49 - 13, 130, -94], [-45, 149, -95]], 19, 10, { inside: true, value: .86 + .08 * sin(j), loose: 1 })
        } else {
          lock([root, outer, [s * 65, (crop ? 130 : 135) - f * 20, -39 + 97 * f],
            [s * 82, 93 - f * 8, -39 + 73 * f],
            [s * (wave ? 80 : 73), 63 + 8 * cos(j * 2 + s), -62 + 66 * f]],
            20, 10, { inside: true, value: .89 + .075 * sin(j), loose: j % 2 ? 0 : 1 })
        }
      }
      // A darker inside layer follows the temples behind the swept fringe.
      for (let i = 0; i < 3; ++i) {
        const k = i / 2
        lock([[split, 124 - 5 * k, 63 + 15 * k],
          [split * .6 + s * 29, 135 - k * 23, 70 + 20 * k],
          [s * (62 - 11 * k), 109 - 8 * k, 61 + 23 * k],
          [s * (76 - 11 * k), 89 - k * 15, 36 + 33 * k],
          [s * 75, 52, 26 + 10 * k]],
          18, 11, { inside: true, face: [s * .5, .34, 1], value: .65 })
      }
      // Feather the centre part with short, tapered baby hairs. Raise the
      // hairline slightly at either side of the part for a soft widow's peak.
      for (let k = 0; k < 6; k++) {
        const t = k / 5
        const x = split * (1 - .4 * t) + s * (1 + 26 * t)
        const y = (pony ? 103 : 107) + 4.3 * sin(PI * t) - t * 8
        const z = 91 + (106 - y) * .56 - .0054 * x * x
        lock([[x - 2 * s, y + 6, z - 6],
          [x, y + 3, z + .9],
          [x + 5 * s, y + 4.3, z + 3.1],
          [x + 14 * s, y + 1, z + 2],
          [x + 20 * s, y - 5, z - 4]], 2.6 + 1.2 * cos(5 * k), 2.1,
          { face: [s * .21, .3, 1], value: .53 + .11 * sin(2 * k), tail: 1.6, loose: k % 2 })
      }
      if (cut === 1 || cut === 4) {
        lock([[split, 117, 77], [s * 23, 111, 93],
          [s * 42, 94, 99], [s * 61, 78, 79], [s * 77, 56, 39]],
          14, 11, { inside: true, value: .74, face: [s * .4, 0, 1] })
      }
      if (!long && !bob) {
        lock([[37 * s, 118, 50], [65 * s, 91, 62], [72 * s, 63, 45], [71 * s, 36, 40]],
          8, 5, { face: [s, 0, .3], value: .72 })
        lock([[63 * s, 91, 57], [73 * s, 74, 50], [72 * s, 46, 43], [71 * s, 31, 38]],
          4.7, 2.1, { face: [s, 0, .3], value: .75, loose: 1 })
      }
    }
  }
  if (anime) animeFringe(cut, split, lock)
  else if (natural) studentFringe(cut, split, lock)
  else sculptFringe(cut, split, lock)
  if (anime && (cut === 0 || cut === 3)) {
    fitAnimeHair(cut, hair.p)
    fitAnimeHair(cut, flyaways.p)
    if (cut === 3) {
      templeCurls(lock)
      smoothCrown(hair.p)
      smoothCrown(flyaways.p)
    }
  }
  const geometry = hair.geometry(), fringe = flyaways.geometry()
  geometry.computeTangents()
  fringe.computeTangents()
  const { color, uv } = fringe.attributes
  const rgba = new Float32Array(color.count * 4)
  for (let i = 0; i < color.count; ++i) {
    const fade = smoothstep(uv.getY(i), .02, .09) * (1 - smoothstep(uv.getY(i), .23, .34))
    rgba.set([color.getX(i), color.getY(i), color.getZ(i), .64 * fade], 4 * i)
  }
  fringe.setAttribute('color', new T.BufferAttribute(rgba, 4))
  const finish = anime ? animeSilk(tone, brush()) : material(tone)
  return cache[cut] = { geometry, fringe, material: finish, locks, natural }
}
