import { Ray, Vector3 } from 'three'
import { PI, sin, cos, lerp, ramp, abs, bell, torso, row } from './garmentMesh.js'
import { denimBelt } from './scholarTrousers.js'

// Sample the fitted waistband before adding the belt. Pocket seams follow
// each build's actual front panels, including the outer turn over the hip.
function topstitch(g, top, waist, color) {
  const ray = new Ray(), hit = new Vector3()
  const a = new Vector3(), b = new Vector3(), c = new Vector3()
  const end = g.triangles.length
  function front(x, y) {
    ray.origin.set(x / 1000, y / 1000, .4)
    for (let i = 0; i < end; i += 3) {
      a.fromArray(g.points, 3 * g.triangles[i])
      b.fromArray(g.points, 3 * g.triangles[i + 1])
      c.fromArray(g.points, 3 * g.triangles[i + 2])
      if (ray.intersectTriangle(a, b, c, false, hit) && hit.z > -.035)
        return [x, y, hit.z * 1000 + .58]
    }
  }
  function stitch(path, hue = color, width = 1.18) {
    const points = Array.from({ length: 11 }, (_, i) => path(i / 10)).filter(Boolean)
    if (points.length >= 2) g.line(points, hue, width, 18)
  }
  stitch(t => front(4 + 3 * sin(PI * t), lerp(top - 35, 37, t)))
  for (const s of [-1, 1]) {
    stitch(t => front(s * waist * (.59 + .38 * t), top - 34 - 50 * (2 * t - t * t)))
  }
}

function pleats(g, yoke, waist, color) {
  // Weight the two sides to their own thigh, interpolating the middle
  // pleats across the knees when climbing stairs or sitting on a bicycle.
  g.grid(144, 26, (u, t) => {
    const a = u * 2 * PI, turn = u * 18 % 1
    const pleat = Math.min(1, turn / .74) - ramp(turn, .74, 1)
    const opening = ramp(t, 0, .66)
    const width = waist + (230 - waist) * t + 27 * opening + 14 * opening * pleat
    const depth = 112 + 54 * t + opening * (16 * pleat + 38 * ramp(cos(a), .12, .88))
    const x = sin(a) * width
    const z = -45 + cos(a) * depth
    const y = lerp(yoke - 28, -295, t) + 4 * sin(5 * a) * t
    const thigh = ramp(-y, -112, 96)
    const side = ramp(x, -57, 57)
    const bind = torso(y)
    return [x, y, z, color, .92 + opening * (.24 * pleat - .38 * ramp(turn, .75, .83)),
      [bind[0], bind[1], 47, 51, bind[4] * (1 - thigh), bind[5] * (1 - thigh), thigh * side, thigh * (1 - side)]]
  }, false, true)
}

// Cross-sections along the original student rig, in millimetres. Keep the
// front crease aligned with the resting knee as the fabric falls past it.
// Each row gives the height below the hip, the source axis, then the axis
// and section radii of the twill and denim cuts. Leave enough width at
// the ankle to clear the sneaker instead of following the elastic cuff.
const sections = [
  [145, 94,-37, 94,90,103, 86,81,97],
  [240,103,-33, 96,90,102, 86,81,91],
  [330, 98,-30, 96,86, 95, 86,75,85],
  [465, 99,-35, 96,82, 86, 87,69,78],
  [595,104,-46, 99,82, 85, 94,70,78],
  [738,107,-46,103,78, 84,100,69,77],
  [808,109,-48,105,82, 86,102,73,79],
  [855,108,-48,105,80, 83,103,71,76],
  [918,106,-46,105,76, 80,104,68,75],
]

function straightLeg(g, x, y, z, frame, denim, top, waist, dye, bind) {
  const a = abs(x), sign = Math.sign(x), h = -y
  const [axis, depth, mx, mw, md, fx, fw, fd] = row(sections, h)
  const center = denim ? fx : mx
  const size = 1 + .56 * (frame.thigh - (denim ? .82 : .88))
  const dx = a - axis, dz = z - depth
  const slope = Math.atan2(dx, dz)
  const leg = ramp(h, 134, 253)
  const rise = ramp(h, -65, 159) * (1 - ramp(h, 160, 546))
  // Flatten the last row to a rolled edge, leaving the front just clear
  // of the toe cap. The source boot cut is 36 mm shorter in the front.
  const front = ramp(z, -33, 9)
  const cuff = ramp(h, 763, 873)
  const hem = h + cuff * (5 + 22 * front)
  const height = -lerp(hem, 914 - 15 * front, .79 * ramp(h, 846, 883))
    + (top - 97) * ramp(y, -19, 94) + (denim ? 56 : 40) * rise
  // A smooth yoke and a continuous inseam, including the welded vertices
  // whose thigh weights are shared when the legs cross on a bicycle.
  const hip = (denim ? 168 : 184) * (1 + (frame.hip - .9) * .65)
  const belt = ramp(height, -45, top + 26)
  const seat = hip + (waist - 1 - hip) * belt
  const yoke = a * seat / ((190 - 20 * ramp(y, 12, 98)) * frame.hip / .9)
  const seatDepth = -48 + (z + 48) * (denim ? .918 : .974) * (1 - .02 * belt)
    + (denim ? 10 : 6) * bell((h - 47) / 103) * (1 - ramp(z, -143, -36))
  // Preserve some of the source folds, but follow the hanging fabric at
  // the calf and hem. Bias creases forward and stagger the cuff breaks.
  const pressLine = slope - .11 * sin(h / 91)
  const press = bell(pressLine / .25)
  const outer = bell((slope - PI / 2) / .17)
  const drape = bell((pressLine - .72) / .24) - .74 * bell((pressLine - .45) / .26)
  const diagonal = (h - 442 - 46 * sin(slope) + 11 * sign) / 22
  const ankle = (h - 811 + 36 * sin(slope + .4 * sign)) / 16
  const tuck = (h - 834 - 41 * sin(slope + .4 * sign)) / 19
  const fold = (bell(diagonal) - .75 * bell(diagonal - 1.38)) * cos(slope) ** 2
    + (.9 * bell(ankle) - .95 * bell(ankle + 1.7) + .69 * bell(tuck) - .52 * bell(tuck - 1.5)) * bell(slope / 1.53)
  const cuffFold = ramp(h, 740, 828) * (.84 + .47 * cos(slope)) * sin(5 * slope + .035 * h + sign)
  const ridge = (denim ? 2 : 5) * press + outer + 6 * fold + (denim ? 3 : 6) * drape + 2.55 * cuffFold
  const rolled = 4 * ramp(h, 855, 901)
  const width = (denim ? fw : mw) * size + ridge - rolled
  const radius = (denim ? fd : md) * size + ridge - rolled
  // Two different patterns. Ease the seat of the jeans under the belt.
  // Cut deeper twin pleats into the suit with a longer fall and room at
  // the inside knee, and let the break stack over the heel.
  const ease = ramp(height, 51, 142)
  const angle = Math.atan2(yoke / waist, (seatDepth + 48) / 115)
  const seam = denim ? 0 : 8 * bell((yoke - 81 + .062 * height) / 9)
    + 5 * bell((yoke - 53 - .1 * height) / 7)
  const pleat = seam * ramp(height, -160, 32) * ramp(z, -26, 40)
  const spread = denim ? 0 : 6 * leg * ramp(h, 333, 618)
  const px = sign * lerp(lerp(yoke, (waist - 2) * sin(angle), ease), center + (width + spread) * sin(slope), leg)
  const pz = lerp(lerp(seatDepth, -48 + 113 * cos(angle), ease) - pleat,
    depth + (radius + spread) * cos(slope) + 8 * ramp(h, 812, 907), leg)
  const wash = bell((h - 220) / 165) * bell((a - 90) / 54) * ramp(z, -20, 42)
  const shade = .93 + .21 * wash - .17 * bell(a / 41)
    + leg * (.13 * press - .22 * outer + .22 * fold + .11 * drape + .084 * cuffFold)
    - .17 * bell((height + 913 - 17 * front) / 5) - .034 * pleat
  // Smooth the neutral seam after raising it. Preserve the existing
  // hip weight while balancing the thigh influences across the centre.
  if (bind[0] === 47 && bind[1] === 51 && bind[2] === 0) {
    const shared = bind[4] + bind[5]
    const spread = lerp(46, 19, ramp(h, 86, 241))
    const f = (1 - ramp(a, 17, 64)) * ramp(h, 35, 105) * (1 - ramp(h, 240, 313))
    bind[4] = lerp(bind[4], shared * ramp(x, -spread, spread), f)
    bind[5] = shared - bind[4]
  }
  // Blend the waistband into the seat over several rows. A hard waist
  // cutoff makes the fly kink when the pelvis and spine counter-rotate.
  if (height > -49 && height <= 64) {
    const t = ramp(height, -49, 64)
    const [a, b, , , u, v] = torso(height)
    const l = bind[0] === 47 ? bind[4] : bind[1] === 47 ? bind[5] : 0
    const r = bind[0] === 51 ? bind[4] : bind[1] === 51 ? bind[5] : 0
    const w = (1 - t) * (l + r)
    bind = [a, b, 47, 51, u * (1-w), v * (1-w), l * (1-t), r * (1-t)]
  }
  return g.vertex(px, height, pz, dye, shade, height > 64 ? torso(height) : bind)
}

export function trousers(g, source, parts, fit, outfit, frame, id) {
  const { pants, top, anime } = outfit
  const denim = id === 1, skirt = id === 3
  const waist = 166 * frame.waist + 15
  const pleated = id === 2 || id === 5
  const { labels, index, attributes } = source
  const p = fit.position
  const map = new Uint16Array(labels.length)
  const { skinIndex: joints, skinWeight: weights } = attributes
  // Retain the welded crotch and animated knee weights of the student rig.
  // Widen each leg below the knee for the tailored straight-leg trousers.
  for (let i = 0; i < labels.length; ++i) {
    if (labels[i] !== parts.trousers) continue
    const x = p.getX(i) * 1000, y = p.getY(i) * 1000, z = p.getZ(i) * 1000
    const bind = [
      joints.getX(i), joints.getY(i), joints.getZ(i), joints.getW(i),
      weights.getX(i), weights.getY(i), weights.getZ(i), weights.getW(i),
    ]
    if (anime) {
      map[i] = straightLeg(g, x, y, z, frame, denim, top, waist, pants, bind)
      continue
    }
    const a = abs(x), sign = Math.sign(x)
    const height = y + (top - 97) * ramp(y, -19, 94) - 30 * bell((y + 845) / 60)
    const hip = ramp(y, -22, 94)
    const center = sign * 105
    const lower = ramp(-y, 333, 591)
    const loose = (pleated ? .39 : denim ? .19 : .31) * ramp(-y, 628, 851)
    const fold = bell((y + 435) / 78) + .8 * bell((y + 803) / 51)
    const ripple = Math.sin(.09 * y + 2 * Math.sin(.032 * x) + .027 * z) * fold
    const crease = bell((a - 99) / (pleated ? 7 : 16)) * ramp(z, -28, 47)
    const leg = skirt ? lerp(.74, .76, lower) : .98 - .18 * lower + loose + (pleated ? .043 : 0)
    const out = (center + (x - center) * leg) * (skirt ? .80 + .20 * ramp(-y, 80, 278) : 1)
    const radius = .98 * waist / (frame.hip * 193)
    const px = lerp(out * (1 - .06 * bell((y + 3) / 94)), x * radius, hip)
    const pz = -48 + (z + 48) * leg * (1 - .09 * hip) + 2.7 * ripple + (pleated ? 6 : 2) * crease
    const dye = skirt ? y > -205 ? 0x37364a : 0x565362 : pants
    const shade = (skirt ? .76 : .94) + .09 * ripple + .094 * crease - .17 * (1 - ramp(a, 5, 81))
    map[i] = g.vertex(px, height, pz, dye, shade, height > 64 ? torso(height) : bind)
  }
  for (let i = 0; i < index.count; i += 3) {
    const a = index.getX(i)
    if (labels[a] === parts.trousers) g.triangles.push(map[a], map[index.getX(i + 1)], map[index.getX(i + 2)])
  }
  if (anime) {
    g.trouserVertices = g.points.length / 3
    if (denim) denimBelt(g, top, waist, pants)
    return
  }
  if (skirt) pleats(g, top, waist, pants)
  if (id === 0 || id === 4) return
  if (denim || pleated) topstitch(g, top, waist, denim ? 0xaa9280 : id === 2 ? 0xa88e78 : 0xc5aa93)
  const belt = denim ? 0x554840 : pants
  const band = denim ? 27 : 38
  const depth = 116
  g.grid(72, 6, (u, v) => {
    const a = u * PI * 2
    const edge = v === 0 || v === 1
    return [(waist + (edge ? 0 : 4)) * sin(a), top - band * (1 - v), -48 + (depth + (edge ? 0 : 4)) * cos(a),
      belt, edge ? .58 : .97]
  })
  if (skirt) return
  g.button([12, top - 15, 83], 6.7, 0xb6986f, 0x6c5445)
  if (denim) {
    const buckle = [[-15, -2], [15, -2], [15, -28], [-15, -28], [-15, -2]]
    for (let i = 1; i < buckle.length; ++i)
      g.line(buckle.slice(i - 1, i + 1).map(([x, y]) => [x, top + y, 81]), 0xe6bf87, 2.6, 3)
    for (const s of [-1, 1]) {
      g.grid(4, 5, (u, v) => {
        const a = .52 + .08 * u
        return [s * (waist + 8) * sin(a), top - 39 + v * 43, -48 + (depth + 9) * cos(a), pants]
      })
    }
  }
}
