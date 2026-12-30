import * as T from 'three'

const { PI, sin, cos, abs } = Math
const { clamp, lerp, smoothstep } = T.MathUtils
const vec = (x, y, z) => new T.Vector3(x, y, z)

// One linear, mipmapped fibre sheet for every dye. The lower half is dense
// undergrowth, the upper half a finer veil with individually tapering ends.
// Across each lock U follows its circumference, V follows root to tip.
let fibers, veil
export function hairMaterial(fringe = false) {
  if (fringe) {
    if (!veil) {
      veil = hairMaterial().clone()
      veil.alphaTest = .08
      veil.transparent = true
      veil.depthWrite = false
      veil.forceSinglePass = true
      veil.side = T.DoubleSide
    }
    return veil
  }
  if (fibers) return fibers
  const width = 512, height = 256
  const data = new Uint8Array(width * height * 4)
  let seed = 2437
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const grain = Array.from({ length: width }, rand)
  const noise = (p) => {
    const k = Math.floor(p)
    return lerp(grain[k & (width - 1)], grain[(k + 1) & (width - 1)], p - k)
  }
  for (let y = 0; y < height; y++) {
    const veil = y >= height / 2
    const t = y % (height / 2) / (height / 2 - 1)
    for (let x = 0; x < width; x++) {
      const a = x * 2 * PI / width
      const p = x + 1.5 * sin(12 * a + 5 * t) + 2 * cos(6 * a - 4 * t)
      const tone = noise(p)
      const bundle = noise(p * .25 + 73)
      const value = Math.round(47 + 73 * tone + 108 * bundle + 18 * cos(8 * t + 13 * a))
      const end = .55 + .37 * noise(p - 43) + .16 * bundle
      const split = smoothstep(end - t, -.045, .045)
      const mask = veil ? split * (.35 + .65 * noise(p + 11)) : split
      data.set([value, value, value, 255 * mask], (y * width + x) * 4)
    }
  }
  const map = new T.DataTexture(data, width, height)
  map.wrapS = T.RepeatWrapping
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.anisotropy = 4
  map.needsUpdate = true
  fibers = new T.MeshPhysicalMaterial({
    color: new T.Color(1.66, 1.63, 1.61),
    map,
    vertexColors: true,
    alphaTest: .46,
    roughness: .8,
    specularIntensity: .24,
    anisotropy: .46,
  })
  return fibers
}

// The cap has a lower crown. This generated style also works without a
// browser or if the optional card asset is unavailable.
export function hairstyle(hair, cut, cap, tone, distant = false) {
  const base = new T.Color(tone)
  const pony = cut === 2 && !cap, long = cut === 3 && !cap, crop = cut === 4
  const waves = (a, t) => sin(a * 13 + 3 * t) + .36 * cos(a * 29 - t)
  const centre = vec(0, 68, 0)
  let seed = 131 + 12 * cut
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  function crown(a, t) {
    const front = smoothstep(cos(a), .21, .88)
    const ear = 24 * Math.exp(-(((abs(cos(a)) + .04) / .39) ** 2))
    const hem = lerp(30 + ear + (pony ? 18 : 42) * cos(a), cap || crop ? 101 : 109, front)
    const phi = Math.acos((hem + 2 * waves(a, 1) - centre.y) / 102) * t
    const taper = 1 - smoothstep(t, .85, 1) * (pony ? .42 : .065) * (1 - front)
    const r = sin(phi) * (1 + .005 * waves(a, t)) * taper
    return vec(
      (cap ? 78 : 81) * r * sin(a),
      centre.y + (cap ? 93 : 102) * cos(phi),
      (cos(a) > 0 ? 108 : cap ? 110 : 114) * r * cos(a),
    )
  }
  hair.grid(distant ? 26 : 80, distant ? 10 : 20, (u, v) => {
    const a = (u - .5) * PI * 2
    return [crown(a, 1 - v), base.clone().multiplyScalar(.59 + .05 * waves(a, 1 - v)), u * 4, .035 + .26 * (1 - v)]
  })

  // The outside of each swept volume carries thin curved sheets at a
  // slightly different angle. Staggering their length breaks the outline
  // without adding a tube for every strand or sorting transparent meshes.
  function lock(points, radius, depth, shade = 1, outward = null, steps = 16) {
    if (distant) steps = 4
    const curve = new T.CatmullRomCurve3(points.map(p => p.isVector3 ? p : vec(...p)))
    const shift = rand()
    const width = Math.max(.085, radius / 33)
    const frames = []
    for (let i = 0; i <= steps; i++) {
      const t = i / steps, p = curve.getPoint(t), tangent = curve.getTangent(t)
      const side = vec().crossVectors(tangent, outward || p.clone().sub(centre)).normalize()
      const normal = vec().crossVectors(side, tangent).normalize()
      const size = (.42 + .6 * sin(t * PI)) * (1 - t ** 3)
      const tint = base.clone().multiplyScalar(shade * (.57 + .41 * smoothstep(t, .02, .39)))
      frames.push({ p, normal, side, tangent, size, tint })
    }
    const frame = t => frames[Math.round(t * steps)]
    hair.grid(distant ? 4 : radius < 6 ? 6 : 10, steps, (u, t) => {
      const { p, side, normal, size, tint } = frame(t)
      const a = (u - .5) * PI * 2
      const q = p.clone()
        .addScaledVector(side, radius * size * sin(a))
        .addScaledVector(normal, depth * size * cos(a))
      const light = .84 + .16 * cos(a) + .07 * sin(a * 5 + 4 * t + shift * 12)
      return [q, tint.clone().multiplyScalar(light), shift + u * width, .016 + .39 * t]
    })
    if (cap || distant) return
    const count = radius < 6 || steps > 21 ? 2 : 3
    for (let j = 0; j < count; j++) {
      const lean = (j % 2 ? -1 : 1) * (j === 0 ? -.15 : .93)
      const bend = 2 * rand() - 1, drift = rand(), rise = 1 + 2.8 * rand()
      const extension = 2 + rand() * 9
      const arc = .47 + rand() * .27
      hair.grid(radius < 6 ? 2 : 4, steps, (u, t) => {
        const { p, side, normal, tangent, size, tint } = frame(t)
        const a = lean + .16 * sin(5 * t + 6 * drift) + (2 * u - 1) * arc
        const fluff = rise * sin(2.1 * t) * (1 - t ** 9)
        const tail = smoothstep(t, .45, 1)
        const q = p.clone()
          .addScaledVector(side, sin(a) * (radius * size + fluff) + (6 * bend + u - .5) * tail)
          .addScaledVector(normal, cos(a) * (depth * size + fluff) + 1.5 * drift * tail)
          .addScaledVector(tangent, extension * tail)
        return [q, tint.clone().multiplyScalar(1 + .16 * bend), drift + width * .18 * u, .52 + t * .445]
      })
    }
    // Single curls at the temple and crown soften the silhouette.
    for (const sign of [-1, 1]) {
      const curl = rand(), phase = rand(), w = .64 + rand() * .61
      const arc = sign * (.83 + .6 * rand())
      hair.grid(1, steps, (u, t) => {
        const { p, side, normal, tangent, size, tint } = frame(t)
        const a = arc + .39 * sin(6 * t + phase * 5)
        const fluff = sin(t * PI) * (2 + 5 * curl)
        const tail = smoothstep(t, .42, 1)
        const q = p.clone()
          .addScaledVector(side, sin(a) * (radius * size + fluff) + sign * tail * 5 + (u - .5) * w * (1 - t ** 3))
          .addScaledVector(normal, cos(a) * (depth * size + fluff) + tail * (5 * phase - 2))
          .addScaledVector(tangent, (3 + 7 * curl) * tail)
        return [q, tint, phase + .008 * u, .02 + t * .32]
      })
    }
  }

  // Temple and nape. A slight swirl carries the part over the crown.
  if (long) {
    // The underlayer keeps a moving shoulder or a clear sky from showing
    // through the staggered outer locks as the camera comes round the back.
    for (const inside of [false, true]) {
      hair.grid(54, 13, (u, v) => {
        const a = lerp(1.32, 2 * PI - 1.32, inside ? 1 - u : u), t = 1 - v
        const sway = waves(a, v)
        const y = lerp(86, -130 + sway * 9, t)
        const width = 75 + 4 * sin(6 * t) + sway * 2
        const p = vec(width * sin(a), y, 104 * cos(a) - 10 * t + sway * 4)
        return [p, base.clone().multiplyScalar((inside ? .35 : .56) + sway * .09), 2.5 * u, .015 + .4 * t]
      })
    }
  }
  if (pony) {
    // Polar coordinates around the tie rather than the top of the head:
    // every strand goes from the hairline to the band without reversing.
    function pull(angle, t) {
      const a = angle + .07 * sin(t * 5 + 4 * angle)
      const s = sin(a), c = cos(a)
      const span = 1.21 + .54 * s * s + .035 * sin(8 * a)
      const phi = span * (1 - t) + .07
      const r = 1 + .011 * waves(angle, t) - .33 * (1 - smoothstep(t, 0, .24))
      const toward = cos(phi), radial = sin(phi)
      return vec(86 * r * radial * s, 68 + 102 * r * (.48 * toward + .877 * radial * c),
        117 * r * (-.877 * toward + .48 * radial * c) - 19 * smoothstep(t, .74, 1))
    }
    hair.grid(distant ? 24 : 150, distant ? 6 : 22, (u, v) => {
      const a = u * 2 * PI
      return [pull(a, v), base.clone().multiplyScalar(.83 + .09 * waves(a, v)), u * 3, .02 + .24 * v]
    })
    for (let j = 0; j < 14; j++) {
      const a = PI * (j + .5) / 7
      const path = [0, .22, .45, .69, .84, 1].map(t => pull(a, t))
      lock(path, 14, 4, .88 + .15 * rand(), null, 16)
    }
  }
  const step = cap ? .30 : long ? .28 : .22
  for (let a = 1.08; !pony && a < 2 * PI - .98; a += step) {
    const drift = .13 * sin(5 * a)
    const end = crown(a, 1)
    end.x *= .94
    end.z *= .68
    end.y -= 5 + 6 * sin(19 * a)
    const roots = [crown(a + drift + .27, .07), crown(a + drift, .39), crown(a, .68)]
    if (long && cos(a) < .38) {
      const s = sin(a), z = cos(a)
      const y = -118 - 36 * rand()
      const wave = sin(a * 7)
      lock([roots[0], crown(a + drift, .31), crown(a, .55), [87 * s, 61 + wave * 11, 116 * z],
        [87 * s + wave * 4, -8 + wave * 12, 123 * z - 5],
        [92 * s + wave * 4, -77, 126 * z - 7], [83 * s + 8, y, 111 * z + 8 * sin(a * 9)]],
        24, 10, .8 + .2 * rand(), null, 26)
    } else {
      const rim = crown(a - drift * .5, .87)
      rim.z *= .98
      lock([...roots, rim, end], 16, cap ? 3 : 5, .76 + .16 * rand(), null, 13)
    }
  }
  if (!pony && !long && !cap) {
    // Cover the seam on the underside of the crown at the nape.
    lock([[6, 144, -74], [2, 85, -114], [0, 35, -108], [-3, -3, -86], [-4, -11, -49]], 20, 7, .8)
  }
  for (const s of [-1, 1]) {
    const mirror = pts => pts.map(([x, y, z]) => [s * x, y, z])
    lock(mirror([[60, 121, 25], [76, 89, 38], [75, 62, 33], [71, 23, 26]]), 11, 6, .78)
    lock(mirror([[63, 124, 7], [79, 82, 14], [78, 59, 23], [73, 30, 17]]), 9, 5, .69)
    if (cap) continue
    lock(mirror([[28, 163, 17], [68, 138, 37], [82, 95, 32], [80, 53, 7]]), 18, 9, .84)
    lock(mirror([[4, 147, 1], [30, 164, 22], [70, 132, 38], [84, 91, 20], [80, 54, -2]]), 19, 10, .88)
    lock(mirror([[46, 146, 69], [68, 122, 69], [80, 92, 48], [81, 57, 24]]), 15, 8, .94)
  }
  if (cap) {
    lock([[-65, 119, 57], [-65, 94, 67], [-44, 70, 85]], 14, 4)
    lock([[42, 116, 93], [58, 80, 77], [68, 58, 49]], 12, 4)
  } else if (cut === 1) {
    // A lifted side part with one loose, lower lock over the brow.
    for (let j = 0; j < 7; j++) {
      const t = j / 6
      lock([[16 + 7 * t, 157 - 29 * t, 10 + 77 * t],
        [-11 + 12 * t, 166 - 47 * t, 49 + 66 * t],
        [-53 + 11 * t, 147 - 57 * t, 58 + 44 * t],
        [-78 + 18 * t, 111 - 42 * t, 29 + 42 * t],
        [-81 + 9 * t, 76 - 22 * t, 5 + 43 * t]],
        19 - 6 * t, 11 - 3 * t, .84 + .08 * sin(j * 2))
    }
    lock([[25, 150, 66], [15, 120, 111], [-19, 93, 116], [-46, 75, 93], [-52, 62, 79]], 8, 5, .95)
    lock([[26, 141, 79], [17, 114, 113], [-9, 90, 113], [-24, 72, 104]], 4, 3, 1.04)
    lock([[19, 160, 26], [57, 152, 41], [78, 114, 44], [74, 58, 30]], 22, 11)
    lock([[20, 149, 59], [52, 141, 78], [76, 108, 61], [78, 58, 32]], 18, 10)
    lock([[22, 133, 82], [50, 115, 95], [62, 92, 79], [72, 54, 42]], 14, 7)
    lock([[24, 122, 87], [40, 104, 98], [56, 84, 84], [66, 69, 65]], 5, 4)
  } else if (crop) {
    // Soft choppy fringe. Crown hair sweeps forward, then separates above
    // the eyebrows. A second offset layer leaves small glimpses of forehead.
    for (let j = 0; j < 11; j++) {
      const f = (j - 5) / 5, x = 69 * f, r = f * f
      const sweep = -9 + 5 * sin(j * 2.4)
      lock([[x * .28, 156, -12], [x * .65 + 12, 174 - 25 * r, 37],
        [x * .91 + 14, 145 - 26 * r, 94 - 40 * r],
        [x + 7, 105 - 15 * r, 114 - 45 * r], [x + sweep, 68 + 8 * sin(j * 5.4), 103 - 47 * r]],
        14 + 2 * cos(j), 9, .87 + .1 * sin(j), null, 19)
      lock([[x * .83, 141 - 22 * r, 84 - 30 * r], [x + 3, 111 - 21 * r, 109 - 40 * r],
        [x - 6, 83 - 8 * r, 111 - 43 * r], [x + sweep + 3, 64 + 7 * sin(j), 107 - 45 * r]],
        5, 3, .93)
    }
  } else {
    // Loose curtains and face-framing tendrils. Roots are staggered across
    // the part instead of starting in a straight row on the scalp.
    const split = long ? 7 : pony ? -2 : -8
    for (const s of [-1, 1]) {
      const flip = pts => pts.map(([x, y, z], i) => {
        const part = i ? split * clamp((75 - x) / 65, 0, 1) : split + sin(y * .29) * 3
        return [part + x * s, y + s * sin(.12 * z), z]
      })
      lock(flip([[32, 145, 59], [58, 119, 78], [70, 89, 66], [71, 62, 47]]), 16, 9, .87)
      lock(flip([[0, 157, 20], [31, 164, 55], [65, 142, 63], [80, 98, 55], [76, 54, 40]]), 19, 10, .93)
      lock(flip([[2, 154, 45], [28, 148, 91], [62, 117, 88], [71, 81, 57], [74, 52, 26]]), 20, 11, .89)
      lock(flip([[0, 144, 64], [18, 140, 102], [53, 108, 99], [66, 80, 75], [69, 53, 51]]), 15, 8, 1)
      lock(flip([[0, 138, 73], [17, 116, 110], [46, 95, 100], [65, 65, 69]]), 12, 7, .93)
      if (long) {
        lock(flip([[4, 136, 78], [35, 131, 104], [69, 90, 67], [80, 30, 36],
          [74, -48, 44], [79, -108, 75], [66, -173 + s * 7, 121]]), 15, 9, .94, vec(s, 0, .7), 27)
        lock(flip([[12, 148, 69], [55, 126, 92], [77, 79, 49], [86, 8, 16],
          [80, -60, 22], [87, -118, 46], [76, -165, 81]]), 17, 11, .84, vec(s, 0, .5), 29)
        lock(flip([[16, 131, 85], [37, 105, 104], [60, 69, 73],
          [71, 39, 50], [68, 1, 47], [61, -47, 58]]), 5, 4, .97, vec(s, 0, .9))
        lock(flip([[25, 151, 76], [57, 119, 94], [77, 81, 66],
          [84, 24, 52], [82, -37, 47], [78, -92, 64]]), 8, 5, .93, vec(s, 0, .7), 24)
        lock(flip([[11, 149, 50], [55, 147, 74], [79, 110, 52],
          [89, 62, 26], [91, 6, 21], [84, -69, 38]]), 14, 6, .93, null, 24)
        lock(flip([[35, 150, 54], [70, 137, 60], [85, 102, 33],
          [91, 39, 7], [87, -6, 3], [86, -70, 17]]), 12, 5, .86, null, 23)
        lock(flip([[3, 125, 89], [16, 109, 106], [35, 90, 103], [58, 69, 78]]), 2.4, 2)
      } else if (pony) {
        lock(flip([[5, 151, 58], [7, 129, 104], [20, 100, 110], [35, 69, 99]]), 6, 4, .99)
        lock(flip([[11, 134, 79], [11, 112, 108], [24, 83, 108], [32, 63, 99]]), 3, 2, .83)
        lock(flip([[55, 121, 63], [71, 80, 59], [66, 35, 65], [62, 11, 64], [71, -35, 37]]), 5, 3, .98)
        lock(flip([[61, 103, 58], [73, 67, 58], [62, 24, 68], [65, -15, 46]]), 2.5, 2, 1.07)
      } else {
        const drop = s === 1 ? 7 : 0
        lock(flip([[0, 154, 55], [11, 141, 104], [32, 116, 113], [51, 88 - drop, 96],
          [50, 69 - drop, 87]]), 12, 9, 1.04)
        lock(flip([[0, 143, 72], [10, 116, 113], [28, 90 - drop, 111], [43, 65 - drop, 96]]), 9, 5, .96)
        lock(flip([[1, 130, 91], [7, 106, 116], [15, 84 - drop, 113], [16, 65 - drop, 104]]), 6, 4, 1.06)
        lock(flip([[7, 161, 9], [33, 160, 58], [73, 132, 71], [86, 87, 35], [84, 70, 25]]), 10, 6, .96)
        lock(flip([[20, 135, 97], [41, 104, 110], [55, 76, 93], [55, 56, 78]]), 4, 3, .91)
      }
    }
    if (pony) {
      const band = new T.Color('#783142')
      hair.grid(distant ? 8 : 20, distant ? 5 : 10, (u, v) => {
        const a = u * PI * 2, b = (v - .5) * PI
        return [vec(25 * sin(a) * cos(b), 121 + 20 * sin(b), -119 + 8 * cos(a) * cos(b)), band, u, .22 * v]
      })
      for (let j = -3; j <= 3; j++) {
        const t = j / 3
        lock([[0, 127, -118], [26 * t, 132, -139 + 8 * t * t], [37 * t, 96, -170 + 23 * t * t],
          [29 * t, 24, -160 + 17 * t * t], [30 * t, -55, -184 + 21 * t * t],
          [13 + 38 * t, -100 + 19 * sin(j * 2), -165 + 14 * t * t]],
          16, 15, .89 + .1 * cos(j * 3), vec(0, 0, -1), 23)
      }
    }
  }
  const geometry = hair.geometry()
  // Cache a continuous basis for anisotropic highlights. Reconstructing it
  // in screen space would show seams between the long strips at grazing angles.
  geometry.computeTangents()
  return geometry
}
export { hairCards } from './hairCards.js'
