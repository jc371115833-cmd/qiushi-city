import * as T from 'three'
import { random } from '../../../engine/scene/kit.js'
import { painted } from './lotus.js'
import { riverside } from './river.js'

const { cos, sin } = Math
const yellowGreen = [0x91a653, 0xb9b95b, 0x8f9848, 0x93af63, 0xd2b76c, 0x598647]

// A narrow strip joins the depressed grass to the water plane. Keep the
// lip and the plant roots on the water side of the walkable survey cells.
function shore(batch, side, from, to, rng) {
  let last
  for (let s = from; s <= to; s += 0.4) {
    const bank = (across, y) => {
      const { x, z } = riverside(s, across * side)
      return [x, y, z]
    }
    const points = [bank(6.27 + 0.14 * rng(), -0.14), bank(6.04, 0.008 + 0.023 * rng()),
      bank(5.79 + 0.11 * sin(s * 1.7) + 0.15 * rng(), -0.019)]
    if (last) for (let i = 0; i < 2; i++) {
      const top = sin(s * 2.31) > 0 ? 0x89924c : 0x707f3a
      const low = i === 0 ? 0xa0a35d : 0x4e4235
      batch.triangle(last[i], points[i], last[i + 1], i ? top : low, i ? low : top)
      batch.triangle(last[i + 1], points[i + 1], points[i], i ? low : top, i ? top : low)
    }
    last = points
  }
}

function stone(batch, x, z, r, rng) {
  const angle = rng() * 6.28
  const tint = [0x827a65, 0x756b57, 0x938875, 0x888a73][Math.floor(rng() * 4)]
  const top = [x + r * .11, (.32 + .095 * sin(angle)) * r, z - r * .15]
  const point = (a, h, reach) => [x + cos(a) * r * reach, h, z + sin(a) * r * reach * .71]
  let base, rim
  for (let i = 0; i <= 6; i++) {
    const a = angle + i * Math.PI / 3
    const next = point(a, -.044, 1)
    const edge = point(a, r * (.13 + .06 * sin(2 * a + angle)), .68 + .1 * sin(3 * a))
    if (i) {
      batch.triangle(base, next, rim, 0x514939, tint)
      batch.triangle(rim, edge, next, tint, 0x514939)
      batch.triangle(rim, edge, top, tint, 0xb3ad95)
    }
    base = next
    rim = edge
  }
}

function tuft(batch, x, z, h, rng, blades) {
  const angle = rng() * 6.28
  for (let i = 0; i < blades; i++) {
    const a = angle + i * 2.4, reach = 0.1 + 0.48 * rng()
    const height = h * (1.16 - 0.88 * reach), bias = 0.075 * h
    const shade = yellowGreen[Math.floor(rng() * yellowGreen.length)]
    const blade = (t, w) => {
      const r = h * (0.04 + reach * t * t)
      return [x + r * cos(a) - w * sin(a) + t * bias, height * t - 0.05, z + r * sin(a) + w * cos(a)]
    }
    const l = blade(0.56, -0.012), r = blade(0.56, 0.012)
    batch.triangle(blade(0, -0.018), blade(0, 0.018), r, 0x394623, shade)
    batch.triangle(blade(0, -0.018), r, l, 0x4a632e, shade)
    batch.triangle(l, r, blade(1, 0), shade, i % 3 ? shade : 0xe3c87c)
  }
  if (h < 0.36 || rng() < 0.34) return
  // Seed head on a thin stalk, with two crossed faces at grazing angles.
  for (const a of [angle, angle + Math.PI / 2]) {
    const p = (t, w) => [x + t * h * 0.24 + w * cos(a), t * h - 0.025, z + w * sin(a)]
    batch.triangle(p(0, -0.007), p(0, 0.007), p(.93, -.003), 0x6a723b, 0xc8b776)
    batch.triangle(p(.93, -.003), p(.93, .003), p(0, 0.007), 0xc8b776, 0x6a723b)
    batch.triangle(p(0.88, 0), p(1, -0.021), p(1, 0.021), 0x93673d, 0xd3a962)
    batch.triangle(p(1, -0.021), p(1.15, 0), p(1, 0.021), 0xcea068, 0xf0d395)
  }
}

export function reedGeometry(mobile) {
  const batch = painted(), rng = random(9423)
  for (const side of [-1, 1]) {
    shore(batch, side, 7, 59, rng)
    for (let s = 7.2; s < 59; s += (s > 28 ? .29 : .16) + rng() * (mobile ? .31 : .17)) {
      const open = side < 0 && (Math.abs(s - 13) < 2.1 || Math.abs(s - 18) < 1.6)
      const density = sin(1.9 * s) * 0.15 + 0.49 + 0.28 * sin(s * 0.72 + side)
      const { x, z } = riverside(s, (6.15 - rng() * density * (open ? 0.36 : 1.13)) * side)
      if (rng() < 0.28) stone(batch, x, z, 0.052 + rng() * (open ? .08 : .17), rng)
      else tuft(batch, x, z, (open ? .12 : density) * (0.45 + rng() * 0.64), rng, s > 28 ? 4 : mobile ? 5 : 9)
    }
    // Fine sedges soften the straight edge of the survey mesh. Keep the
    // two pockets directly in front of the photographer clear of stems.
    for (let s = 7; s < 35; s += side > 0 || mobile ? .112 : .067) {
      const offset = 6.02 + .33 * rng()
      const { x, z } = riverside(s, side * offset)
      const root = .004 - .42 * Math.max(0, offset - 6.04)
      const height = .06 + .17 * rng() * (.3 + .7 * Math.abs(cos(s * .93)))
      for (let i = 0; i < (mobile ? 2 : 4); i++) {
        const a = s * 29 + i * 2.4, d = .008 + .007 * rng(), h = height * (.58 + .55 * rng())
        const shade = yellowGreen[Math.floor(rng() * yellowGreen.length)]
        batch.triangle([x - d * sin(a), root, z - d * cos(a)], [x + d * sin(a), root, z + d * cos(a)],
          [x + h * cos(a) * .68, root + h, z - h * sin(a) * .62], 0x4c642c, shade)
      }
    }
  }
  return batch.geometry()
}

export function plantReeds(district, mobile) {
  const bank = new T.Mesh(reedGeometry(mobile), new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true }))
  bank.receiveShadow = true
  district.add(bank)
  return (eye) => { bank.visible = eye.distanceTo(bank.geometry.boundingSphere.center) < (mobile ? 65 : 108) }
}
