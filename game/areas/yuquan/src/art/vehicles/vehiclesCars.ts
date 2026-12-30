import {
  Rig, type V, PI, alloy, amber, black, chrome, cream, dark, glass, mix, red, shade, sides, trim, white,
} from '../../../../../engine/vehicles/vehiclesGeometry'
import { carWheel, steering, wingMirror } from './vehiclesUtility'
import { wiperPair } from './wipers'

// Hand-shaped sections from tail to nose. The wheel openings are part of the body
// surface; the wheels do not simply intersect a box representing the car.
type Silhouette = [z: number, width: number, deck: number, crown: number]
const coupeProfile: Silhouette[] = [
  [-2.162, .66, .760, .01], [-2.136, .743, .812, .016], [-2.047, .836, .856, .02],
  [-1.884, .884, .858, .031], [-1.603, .91, .848, .05], [-1.29, .92, .842, .058],
  [-.893, .904, .838, .037], [-.557, .881, .832, .014], [.122, .871, .809, .013],
  [.657, .883, .793, .036], [.948, .9, .775, .056], [1.26, .913, .756, .085],
  [1.517, .903, .729, .077], [1.793, .867, .689, .054], [1.954, .819, .655, .041],
  [2.074, .747, .603, .033], [2.146, .632, .551, .02], [2.163, .461, .527, .015],
]
const vanProfile: Silhouette[] = [
  [-2.02, .739, 1.034, 0], [-1.979, .802, 1.037, 0], [-1.874, .83, 1.043, 0],
  [-1.282, .83, 1.043, 0], [.16, .83, 1.043, 0], [.795, .83, 1.04, 0],
  [1.27, .827, 1.032, 0], [1.519, .814, 1.017, 0], [1.743, .793, .99, .013],
  [1.909, .759, .947, .018], [1.99, .706, .893, .016], [2.019, .613, .83, .013],
]

function interpolate(data: Silhouette[], z: number): Silhouette {
  let n = 1
  while (n < data.length - 1 && data[n][0] < z) n++
  const a = data[n - 1], b = data[n], t = (z - a[0]) / (b[0] - a[0])
  return [z, mix(a[1], b[1], t), mix(a[2], b[2], t), mix(a[3], b[3], t)]
}

function lowerBody(rig: Rig, paint: number, van: boolean) {
  const b = rig.body, axle = van ? 1.291 : 1.268, tyre = van ? .286 : .335
  const arch = tyre + (van ? .05 : .048)
  const halfTrack = van ? .723 : .79
  const profile = van ? vanProfile : coupeProfile
  const zs = new Set(profile.map(p => p[0]))
  const cabinStart = van ? .278 : -1.522, cabinEnd = van ? 1.569 : .946
  zs.add(cabinStart)
  zs.add(cabinEnd)
  for (const s of sides) {
    for (let j = -9; j <= 9; j++) zs.add(axle * s + arch * Math.sin(PI * j / 18))
    for (const k of sides) {
      zs.add(axle * s + k * (arch + .024))
      const a = [halfTrack * k, tyre, axle * s] as V
      carWheel(rig, a, van ? .188 : .227, van ? 'van' : 'sport', s > 0)
      // Dark wheel well and a thin rolled fender lip.
      const hollow = rig.joint('arch', a).body
      hollow.revolve([[.142, arch + .009], [-.143, arch + .009]], dark, 24, -1.94, 1.94)
      hollow.rod([-k * .131, .051, 0], [-k * .125, .051, 0], arch, dark, 24)
    }
  }
  const rows = Array.from(zs).sort((a, b) => a - b).map((z): V[] => {
    const [, w, h, flare] = interpolate(profile, z)
    const dist = Math.abs(Math.abs(z) - axle)
    const open = dist < arch + 1e-5
    const base = open ? tyre + Math.sqrt(Math.max(0, arch * arch - dist * dist)) : van ? .235 : .161
    const peak = h + flare
    const d = Math.min(1, (peak - base) / .29)
    const out: V[] = [
      [w - .086, base + .009, z], [w - .023, base + .004, z],
      [w - .008, base + .026 * d, z], [w - .004, mix(base, peak, .32), z],
      [w, peak - .124 * d, z], [w - .009, peak - .063 * d, z],
      [w - .041, peak - .019 * d, z], [w - .114, peak, z],
      [w * .67, h + .004, z], [w * .444, h - .014, z],
    ]
    return [...out, [0, h, z], ...out.slice().reverse().map(([x, y, t]): V => [-x, y, t])]
  })
  const tones = [.13, .53, .73, .89, .97, 1, 1, 1]
  const start = rows.findIndex(r => r[0][2] === cabinStart)
  const end = rows.findIndex(r => r[0][2] === cabinEnd)
  const deck = (r: V[]) => r.slice(7, 14)
  b.skin(rows.map(row => row.slice(0, 8)), paint, false, false, tones)
  b.skin(rows.map(row => row.slice(13)), paint, false, false, tones.slice().reverse())
  b.skin(rows.slice(0, start + 1).map(deck), paint)
  b.skin(rows.slice(end).map(deck), paint)
  const floorY = van ? .437 : .275
  const footwell = rows.slice(start, end + 1).map((r): V[] => {
    const [w, y, z] = r[7]
    return [r[7], [w - .052, y - .04, z], [w - .093, floorY, z], [0, floorY, z],
      [.093 - w, floorY, z], [.052 - w, y - .04, z], r[13]]
  })
  const closing = (row: V[], offset: number) => deck(row).map(([x, y, z]): V => [x, y, z + offset])
  b.skin([closing(rows[start], -.006), ...footwell, closing(rows[end], .006)], trim, false, false, [.92, .61, .35, .28, .35, .61, .92])
  b.cap(rows[0], paint, -1)
  b.cap(rows[rows.length - 1], paint, 1)
  b.box([0, van ? .296 : .219, 0], [halfTrack * 1.57, .16, van ? 3.83 : 4.04], dark, .058)
  for (const s of sides) {
    const xx = van ? .826 : .875
    b.box([s * (xx - .046), van ? .26 : .18, 0], [.136, van ? .112 : .08, 2 * (axle - arch - .02)],
      van ? trim : dark, .026)
    b.box([s * xx, van ? .283 : .211, 0], [.044, .038, 2 * (axle - arch - .035)], van ? alloy : paint, .018)
    for (const k of sides) {
      const border: V[] = []
      for (let i = -15; i <= 15; i++) {
        const theta = i * PI / 30, z = k * axle + arch * Math.sin(theta)
        border.push([s * (interpolate(profile, z)[1] - .011), tyre + arch * Math.cos(theta) + .005, z])
      }
      b.path(border, van ? .015 : .009, van ? trim : shade(paint, .86), 5)
    }
  }
}

function interior(rig: Rig, van: boolean) {
  const b = rig.body, z = van ? .86 : -.17, base = van ? .77 : .42
  for (const s of sides) {
    const x = s * .39
    b.box([x, base - .054, z], [.475, .108, .489], trim, .046)
    b.box([x, base + .317, z - .257], [.463, .686, .138], trim, .061, [van ? -.095 : -.158, 0, 0])
    b.box([x, base + .737, z - .322], [.239, .198, .144], black, .051)
    for (const k of sides) {
      b.rod([x + k * .078, base + .551, z - .297], [x + k * .078, base + .745, z - .327], .01, chrome)
      b.box([x + k * .172, base + .353, z - .19], [.082, .445, .073], van ? alloy : 0xc7432e, .031, [-.151, 0, 0])
    }
  }
  const dashY = van ? 1.022 : .835
  b.box([0, dashY, van ? 1.451 : .701], [1.397, .123, van ? .284 : .49], trim, .059)
  b.box([0, dashY + .078, van ? 1.319 : .481], [.30, .168, .034], black, .015, [-.18, 0, 0])
  b.box([0, dashY + .079, van ? 1.301 : .463], [.261, .134, .014], 0x799eae, .006, [-.18, 0, 0])
  steering(rig, .39, van ? 1.115 : .803, z + .48, .166, .37)
  wiperPair(rig, van ? 'van' : 'coupe')
}

type CabinSection = [z: number, lowerWidth: number, lowY: number, topWidth: number, topY: number]
function canopy(rig: Rig, paint: number, sections: CabinSection[], roofStart: number, roofEnd: number, van: boolean) {
  const b = rig.body, f = rig.window
  const topRows: V[][] = sections.map(([z, , y, w, h], i): V[] => {
    const bow = i < roofStart ? -.041 : i > roofEnd ? .059 : 0
    const edge = Math.max(y, h - .051)
    return [[w, edge, z], [w * .86, h - .016, z + bow * .46], [w * .56, h - .004, z + bow * .831],
      [0, h, z + bow], [-w * .56, h - .004, z + bow * .831], [-w * .86, h - .016, z + bow * .46], [-w, edge, z]]
  })
  b.skin(topRows.slice(roofStart, roofEnd + 1), paint)
  if (roofStart > 0) f.skin(topRows.slice(0, roofStart + 1), 0x2e4b63)
  f.skin(topRows.slice(roofEnd), glass)
  b.path(topRows[0], .021, !van ? black : paint)
  b.path(topRows[topRows.length - 1], .02, black)
  for (const index of [roofStart, roofEnd]) b.path(topRows[index], .023, paint)
  for (const s of sides) {
    const side = sections.map(([z, w, y, tw, h]): V[] => [[s * w, y, z], [s * tw, Math.max(y, h - .051), z]])
    const lower = side.map(row => row[0]), upper = side.map(row => row[1])
    f.skin(van ? side : side.slice(3), 0x304960, s === -1)
    // Tapered pillars avoid a cuboid greenhouse and give the glazing a rubber seal.
    if (!van) {
      b.skin(side.slice(0, 4), paint, s === -1)
      b.path([lower[3], upper[3]], .025, black)
      b.path([lower[5], upper[5]], .032, trim)
      b.path(upper.slice(0, 5), .041, paint)
    } else {
      b.path([lower[0], upper[0]], .05, paint)
    }
    b.path(upper.slice(roofEnd), van ? .042 : .037, paint, 8)
    b.path(upper.slice(roofStart, roofEnd + 1), .028, paint)
    b.path(lower, .017, black)
    b.path(lower.map(([x, y, z]): V => [x + s * .011, y - .013, z]), .008, chrome)
    b.path(upper.slice(van ? 0 : 3).map(([x, y, z]): V => [x + s * .006, y - .019, z]), .013, trim)
    if (van) {
      b.path([lower[3], upper[3]], .023, trim)
    }
  }
}

function grille(rig: Rig, z: number, y: number, bottomWidth: number, topWidth: number, height: number) {
  const b = rig.body
  b.skin([[[-bottomWidth, y, z], [bottomWidth, y, z]], [[-topWidth, y + height, z], [topWidth, y + height, z]]], dark)
  for (let i = 1; i <= 5; i++) {
    const w = mix(bottomWidth, topWidth, i / 6)
    b.box([0, y + height * i / 6, z + .002], [2 * w, .012, .014], trim)
  }
}

export function coupe(rig: Rig, paint: number) {
  const b = rig.body, joint = shade(paint, .41)
  lowerBody(rig, paint, false)
  interior(rig, false)
  canopy(rig, paint, [
    [-1.565, .738, .869, .692, .91], [-1.367, .776, .88, .669, 1.045],
    [-1.112, .794, .874, .63, 1.216], [-.874, .795, .854, .616, 1.345],
    [-.712, .796, .845, .612, 1.408], [-.424, .798, .826, .608, 1.443],
    [-.047, .801, .813, .616, 1.441], [.244, .795, .807, .623, 1.402],
    [.423, .79, .803, .649, 1.298], [.694, .781, .80, .687, 1.09],
    [.953, .767, .795, .735, .857],
  ], 4, 7, false)
  b.box([0, .855, -1.216], [1.383, .056, .642], trim, .026)
  b.box([0, .582, -.941], [1.271, .577, .144], trim, .042)
  b.box([0, .461, -.779], [1.271, .141, .416], black, .041)
  // Front intake, chin splitter, creased bonnet, angled running lights.
  grille(rig, 2.165, .225, .516, .39, .247)
  b.box([0, .154, 2.048], [1.47, .061, .235], dark, .026)
  b.box([0, .508, 2.154], [.113, .03, .03], chrome, .011)
  for (const s of sides) {
    const vent = [[2.024, .26, .423], [2.074, .236, .455], [2.146, .234, .45], [2.16, .257, .439]]
      .map(([z, low, high]): V[] => {
        const w = interpolate(coupeProfile, z)[1] + .009
        return [[s * (w - .004), low, z], [s * w, high, z]]
      })
    b.skin(vent, dark, s === -1)
    for (let i = 0; i < 3; i++) {
      b.path(vent.map(([[x, , z]]): V => [x + s * .012, .286 + i * .05, z]), .008, trim)
    }
    const lens = [[1.756, .065], [1.815, .31], [1.954, .68], [2.074, 1], [2.146, .89], [2.159, .71], [2.163, .30]]
      .map(([z, t]): V[] => {
        const [, w, h, f] = interpolate(coupeProfile, z), y = h + f
        return [[s * (w - .031 - .129 * t), y + .015, z], [s * (w - .019), y + .008, z],
          [s * (w + .012), y - .025, z], [s * (w + .016), y - .027 - .104 * t, z]]
      })
    b.skin(lens, 0x203044, s === 1)
    b.path(lens.map(row => row[0]), .0075, chrome, 6)
    rig.head.path(lens.map(row => row[3]), .013, 0xfff5dd, 7)
    rig.head.path(lens.slice(2).map(row => row[1]), .0095, 0xfff5dd, 7)
    b.oval([s * .686, .566, 2.133], [.055, .047, .021], 0x84939c, [0, s * .48, 0])
    rig.head.oval([s * .69, .566, 2.144], [.039, .033, .019], 0xfff5d6, [0, s * .48, 0])
    b.path([[s * .34, .776, .991], [s * .366, .748, 1.306], [s * .418, .708, 1.652], [s * .448, .648, 1.969]], .008, shade(paint, 1.1), 5)
    b.box([s * .38, .815, .979], [.434, .014, .028], trim, 0, [0, s * .092, 0])
    // Side sill, door line, inset handle and a small side repeater.
    wingMirror(b, s, .849, .952, .58, paint)
    const door = (z: number, y: number, dx: number = 0): V => [s * (interpolate(coupeProfile, z)[1] + dx), y, z]
    b.path([door(-.544, .839, -.061), door(-.563, .812, -.016), door(-.583, .737), door(-.637, .338), door(-.558, .242),
      door(.705, .242), door(.78, .315), door(.794, .726), door(.738, .803, -.011), door(.729, .814, -.03)], .006, joint, 5)
    b.box(door(-.365, .737, -.001), [.033, .038, .173], shade(paint, .74), .015)
    b.box(door(.939, .727), [.017, .027, .111], amber, .007)
    b.box(door(.777, .474), [.034, .197, .08], trim, .014, [-.182, 0, 0])
  }
  // Rear light signature, sculpted valance, sport exhaust tips and boot spoiler.
  b.box([0, .684, -2.145], [1.442, .183, .066], dark, .03)
  b.box([0, .39, -2.128], [.58, .197, .082], trim, .037)
  b.box([0, .208, -2.101], [1.498, .116, .156], black, .051)
  rig.decals.label(0, [0, .396, -2.173], .46, .129, PI)
  rig.decals.label(9, [0, .698, -2.182], .148, .046, PI)
  b.box([0, .906, -1.405], [.522, .064, .099], black, .025)
  rig.tail.box([0, .912, -1.457], [.459, .027, .011], red)
  b.box([0, .244, -2.151], [.934, .105, .046], dark, .021)
  b.box([0, .491, -2.163], [.464, .023, .021], trim, .009)
  for (let i = -3; i <= 3; i++) b.box([i * .149, .164, -2.039], [.018, .092, .304], trim)
  for (const s of sides) {
    b.path([[s * .593, .871, -1.588], [s * .607, .866, -1.881], [s * .604, .859, -2.046],
      [s * .571, .814, -2.138], [s * .555, .771, -2.164]], .004, joint, 4)
    rig.tail.path([[s * .123, .688, -2.183], [s * .354, .689, -2.184], [s * .454, .734, -2.183],
      [s * .68, .742, -2.179], [s * .793, .756, -2.103], [s * .844, .771, -1.99]], .018, 0xff1725, 8)
    rig.tail.path([[s * .419, .713, -2.182], [s * .464, .649, -2.186], [s * .661, .648, -2.185],
      [s * .697, .711, -2.182]], .019, red, 7)
    b.box([s * .58, .696, -2.182], [.191, .02, .012], 0xd1c6b4)
    b.box([s * .689, .44, -2.12], [.088, .158, .064], dark, .027, [0, -s * .22, s * .135])
    b.box([s * .693, .46, -2.156], [.027, .092, .016], red, .007, [0, -s * .22, s * .135])
    b.rod([s * .591, .242, -2.041], [s * .591, .242, -2.183], .073, alloy, 16)
    b.rod([s * .591, .242, -2.184], [s * .591, .242, -2.188], .059, dark, 16)
    b.ring([s * .591, .242, -2.186], .067, .006, chrome, 'z', 16, 4)
    b.box([s * .556, .884, -2.014], [.084, .122, .105], trim, .022, [-.286, 0, 0])
  }
  b.loft([[-2.141, .948, .724, .014], [-2.092, .944, .758, .024],
    [-1.986, .928, .724, .023], [-1.945, .918, .657, .011]], paint, .47)
}

export function van(rig: Rig, paint: number) {
  const b = rig.body, blue = 0x15527b, yellow = 0xff9e2e
  lowerBody(rig, paint, true)
  interior(rig, true)
  canopy(rig, paint, [
    [.258, .792, 1.017, .731, 1.879], [.566, .792, 1.017, .73, 1.873],
    [.937, .792, 1.017, .737, 1.822], [1.239, .79, 1.016, .738, 1.56],
    [1.555, .767, .998, .727, 1.119],
  ], 0, 2, true)
  b.loft([[-2.019, 1.321, .729, .494], [-1.982, 1.32, .792, .545],
    [-1.902, 1.321, .818, .566], [-.406, 1.321, .818, .566], [.23, 1.32, .816, .566],
    [.304, 1.318, .791, .559]], paint, .174, 32)
  for (let i = -2; i <= 2; i++) b.box([i * .224, 1.883, -.796], [.075, .018, 2.05], shade(paint, .91), .008)
  for (const s of sides) {
    wingMirror(b, s, .763, 1.224, 1.31, black, true)
    // Panel gaps, sliding door rails and riveted reflective bands.
    b.box([s * .82, 1.372, -.87], [.024, .621, 1.996], shade(paint, .893), .011)
    b.box([s * .832, 1.373, -.87], [.013, .565, 1.937], paint)
    b.box([s * .839, 1.187, -.873], [.009, .135, 1.948], blue)
    b.box([s * .843, 1.11, -.873], [.009, .031, 1.948], yellow)
    rig.decals.label(5, [s * .844, 1.444, -.876], 1.251, .302, s * PI / 2)
    rig.decals.label(6, [s * .848, 1.188, -.879], 1.084, .104, s * PI / 2)
    b.box([s * .833, .793, -.811], [.036, .083, 2.036], blue, .017)
    b.box([s * .824, 1.286, .244], [.016, .789, .017], alloy)
    b.box([s * .831, .696, .211], [.011, .62, .013], alloy)
    b.box([s * .831, .77, .899], [.011, .285, .013], alloy, 0, [.275, 0, 0])
    b.box([s * .831, .589, 0], [.025, .042, 1.709], trim)
    b.box([s * .847, .861, .424], [.036, .058, .182], trim, .015)
    b.box([s * .847, .892, -.029], [.039, .129, .048], trim, .017)
    for (let i = 0; i < 9; i++) b.box([s * .83, .51, .761 - .19 * i], [.009, .048, .189], i % 2 === 0 ? red : cream)
    b.box([s * .823, .851, 1.453], [.032, .047, .105], amber, .014)
    b.rod([s * .555, 1.071, 1.588], [s * .055, 1.076, 1.621], .012, trim)
  }
  // Twin cargo doors, perimeter seal, rear hinges and recessed license plate.
  b.box([0, 1.132, -2.017], [1.426, 1.364, .03], alloy, .014)
  for (const s of sides) {
    b.box([s * .351, 1.132, -2.032], [.683, 1.317, .023], paint, .01)
    b.box([s * .351, 1.381, -2.043], [.565, .528, .019], shade(paint, .82), .008)
    b.box([s * .351, 1.381, -2.053], [.523, .486, .012], paint)
    b.box([s * .351, .937, -2.048], [.683, .152, .018], blue)
    b.box([s * .351, .84, -2.048], [.683, .036, .018], yellow)
    for (const y of [.688, 1.576]) b.box([s * .661, y, -2.05], [.134, .073, .04], alloy, .013)
    b.box([s * .746, .824, -1.997], [.13, .667, .081], trim, .038)
    rig.tail.box([s * .746, .927, -2.028], [.103, .371, .048], red, .022)
    b.box([s * .746, .68, -2.032], [.103, .094, .043], amber, .02)
    b.box([s * .746, .586, -2.032], [.103, .073, .043], white, .02)
  }
  rig.decals.label(5, [.353, 1.415, -2.061], .473, .159, PI)
  rig.decals.label(8, [-.353, 1.415, -2.061], .473, .159, PI)
  b.box([0, .369, -1.966], [1.605, .227, .169], trim, .057)
  b.box([-.303, .679, -2.046], [.521, .157, .019], black)
  rig.decals.label(14, [-.303, .679, -2.058], .466, .128, PI)
  b.box([.093, .719, -2.051], [.067, .157, .052], trim, .019)
  rig.tail.box([0, 1.768, -2.05], [.396, .036, .027], red, .012)
  // Cab-over front, cooling slats and large two-part headlamps.
  b.box([0, .377, 1.982], [1.571, .222, .148], trim, .055)
  b.box([0, .501, 2.007], [.536, .159, .042], black, .019)
  rig.decals.label(14, [0, .501, 2.031], .471, .129)
  grille(rig, 2.024, .611, .354, .399, .168)
  b.box([0, .792, 2.017], [.851, .035, .04], chrome, .016)
  for (const s of sides) {
    b.box([s * .587, .705, 1.993], [.347, .248, .073], trim, .035, [0, s * .255, s * .167])
    rig.head.box([s * .559, .711, 2.021], [.236, .184, .063], 0xfff9e7, .028, [0, s * .255, s * .167])
    b.box([s * .716, .739, 1.984], [.055, .171, .044], amber, .018, [0, s * .255, s * .167])
    b.box([s * .584, .369, 2.049], [.213, .083, .045], dark, .02)
    rig.head.box([s * .584, .369, 2.064], [.124, .039, .026], white, .012)
  }
}
