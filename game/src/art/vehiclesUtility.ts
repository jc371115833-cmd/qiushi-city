import {
  Rig, Batch, type V, PI, TAU, alloy, amber, black, chrome, cream,
  dark, glass, red, shade, sides, tire, trim, white,
} from './vehiclesGeometry'

type AxleStyle = 'sport' | 'electric' | 'van'

/** Tyre section and wheel face share one rotating draw call per corner. */
export function carWheel(root: Rig, pos: V, width: number, style: AxleStyle, front: boolean) {
  const [x, r] = pos
  const side = Math.sign(x), half = width / 2, sport = style === 'sport'
  const n = sport ? 36 : 24
  const pivot = root.joint(front ? 'steer' : 'suspension', pos, sport ? .39 : .45)
  const b = pivot.joint('axle', [0, 0, 0], r).body
  const lip = r * (sport ? .755 : .681)
  b.revolve([
    [-half, lip - .01], [-half, r - .036], [-half + .006, r - .015], [-half + .02, r],
    [-half * .37, r], [-half * .35, r - .005], [-half * .29, r - .005], [-half * .28, r],
    [half * .28, r], [half * .29, r - .005], [half * .35, r - .005], [half * .37, r],
    [half - .02, r], [half - .006, r - .015], [half, r - .036], [half, lip - .01],
  ], tire, n)
  b.revolve([[-half + .009, lip - .025], [-half, lip], [-half + .008, lip + .013],
    [half - .008, lip + .013], [half, lip], [half - .009, lip - .025], [-half + .009, lip - .025]],
  sport ? 0x57606d : chrome, n)
  const xf = (v: number) => (half + v) * side
  b.rod([xf(-.097), 0, 0], [xf(-.065), 0, 0], lip * .96, dark, n)
  if (sport) {
    b.rod([xf(-.063), 0, 0], [xf(-.06), 0, 0], lip * .79, alloy, n)
    b.rod([xf(-.059), 0, 0], [xf(-.055), 0, 0], lip * .59, trim, n)
    pivot.body.box([xf(-.045), .021, -.175], [.022, .146, .057], 0xd72f17, .01, [.16, 0, 0])
  }
  const count = sport ? 5 : style === 'van' ? 9 : 6
  for (let i = 0; i < count; i++) {
    const a = TAU * i / count
    if (sport) {
      for (const s of sides) {
        const spoke = (angle: number, d: number, dx: number): V =>
          [xf(dx), Math.cos(angle) * lip * d, Math.sin(angle) * lip * d]
        const rows = [
          [spoke(a - .31, .16, -.014), spoke(a + .31, .16, -.014)],
          [spoke(a + s * .08 - .18, .39, -.018), spoke(a + s * .08 + .18, .39, -.018)],
          [spoke(a + s * .24 - .066, .972, .007), spoke(a + s * .24 + .066, .972, .007)],
        ]
        b.skin(rows, 0x454e5d, side === 1)
        b.path(rows.map(row => row[0]), .0063, chrome, 4)
        b.path(rows.map(row => row[1]), .005, 0x252c36, 4)
      }
    } else {
      b.box([xf(-.02), Math.cos(a) * lip * .66, Math.sin(a) * lip * .66],
        [.032, lip * .633, lip * .289], style === 'van' ? alloy : chrome, 0, [a, 0, 0])
    }
  }
  b.rod([xf(-.057), 0, 0], [xf(-.003), 0, 0], lip * (sport ? .29 : .52), sport ? trim : chrome, 16)
  b.rod([xf(-.004), 0, 0], [xf(.004), 0, 0], lip * .15, sport ? alloy : trim, 12)
  for (let i = 0; i < 5; i++) {
    const a = TAU * i / 5, d = lip * (sport ? .217 : .339)
    b.rod([xf(-.004), Math.cos(a) * d, Math.sin(a) * d], [xf(.006), Math.cos(a) * d, Math.sin(a) * d],
      .009, sport ? chrome : alloy, 5)
  }
}

export function steering(rig: Rig, x: number, y: number, z: number, r: number, rake: number) {
  const b = rig.body
  b.rod([x, y, z], [x, y - .29, z + .21], .033, trim, 10)
  const joint = rig.joint('column', [x, y, z])
  joint.root.rotation.x = rake
  const wheel = joint.joint('wheel', [0, 0, 0]).body
  wheel.ring([0, 0, 0], r, .016, black, 'z', 24)
  wheel.box([0, 0, -.006], [.128, .083, .036], trim, .016)
  for (const s of sides) wheel.rod([0, 0, 0], [s * r, .015, 0], .018, trim, 8)
  wheel.rod([0, 0, 0], [0, -r, 0], .018, trim, 8)
}

export function wingMirror(b: Batch, side: number, width: number, y: number, z: number, paint: number, tall = false) {
  const x = side * width, a = tall ? .109 : .063
  b.rod([x - .069 * side, y - a, z], [x + .055 * side, y, z - .029], .019, trim)
  b.box([x + .062 * side, y, z - .04], [tall ? .133 : .189, 2 * a, .096],
    paint, .043, [0, .24 * side, 0])
  b.box([x + .056 * side, y, z - .083], [tall ? .113 : .162, 1.74 * a, .023],
    0xadc2cd, .011, [0, .24 * side, 0])
}

function bench(rig: Rig, z: number, height: number, patrol: boolean, front: boolean) {
  const b = rig.body
  const leather = patrol ? 0x364357 : 0xb1d4e3
  const panel = patrol ? 0x53708c : 0x6799b6
  const base = patrol ? .365 : .398
  b.box([0, (height + base - .105) / 2, z - .019], [1.15, height - base - .105, .404], white, .032)
  b.box([0, height - .125, z - .015], [1.22, .058, .458], trim, .023)
  const places = patrol || front ? 2 : 3
  for (let i = 0; i < places; i++) {
    const width = 1.326 / places, x = (i + .5 - places / 2) * width
    b.box([x, height - .052, z], [width - .012, .104, .439], leather, .048)
    b.box([x, height + .225, z - .228], [width - .014, .488, .092], leather, .041, [-.093, 0, 0])
    b.box([x, height + .226, z - .182], [width - .083, .352, .028], panel, .013, [-.093, 0, 0])
    b.box([x, height + .214, z - .28], [width - .044, .387, .035], panel, .017, [-.093, 0, 0])
    if (patrol || front) {
      b.box([x, height + .497, z - .255], [.277, .125, .111], panel, .041, [-.093, 0, 0])
    }
  }
  for (const s of sides) {
    const x = s * .675
    b.path([[x, height - .089, z + .135], [x, height + .143, z + .135], [x, height + .198, z + .086],
      [x, height + .198, z - .21], [x, height - .089, z - .21]], .016, chrome)
    b.rod([x, height + .198, z + .071], [x, height + .198, z - .184], .024, trim)
    b.rod([x, height - .068, z - .226], [x, height + .413, z - .266], .017, chrome)
  }
  b.rod([-.623, height + .401, z - .325], [.623, height + .401, z - .325], .016, chrome)
  for (const s of sides) b.rod([s * .603, height + .401, z - .325], [s * .603, height + .401, z - .258], .017, chrome)
}

export function cart(rig: Rig, paint: number, patrol: boolean) {
  const b = rig.body, accent = patrol ? 0x154d76 : 0x337fb7
  const L = patrol ? 1.585 : 2.545, roof = patrol ? 2.029 : 2.09
  const ride = patrol ? .365 : .398, seat = patrol ? .82 : .87
  const r = patrol ? .245 : .261, wheelZ = patrol ? 1.037 : 1.756
  const driver = patrol ? .45 : 1.34, nose = L - .83
  const rows = patrol ? [driver, -.473] : [driver, .554, -.232, -1.018, -1.804]
  const rear = rows[rows.length - 1]
  b.box([0, ride - .116, 0], [1.068, .229, 2 * L - .275], trim, .051)
  b.box([0, ride - .025, -.062], [1.22, .052, 2 * L - .317], 0x56616c, .021)
  b.box([0, ride - .098, -.035], [1.473, .175, 2 * (wheelZ - r - .023)], paint, .04)
  b.box([0, ride - .112, -.035], [1.484, .085, 2 * (wheelZ - r - .045)], accent)
  for (const s of sides) {
    for (const i of sides) {
      carWheel(rig, [s * .635, r, i * wheelZ], .173, 'electric', i === 1)
      const mud = rig.joint('arch', [s * .639, r, i * wheelZ]).body
      mud.revolve([[-.12, r + .024], [-.12, r + .073], [-.10, r + .081], [.10, r + .081], [.12, r + .073], [.12, r + .024]], paint, 16, -1.79, 1.79)
      mud.revolve([[-.123, r + .021], [-.123, r + .035], [.123, r + .035], [.123, r + .021]], trim, 16, -1.82, 1.82)
      mud.revolve([[.121, r + .021], [-.121, r + .021]], dark, 16, -1.82, 1.82)
    }
    for (const z of [wheelZ + r + .055, -L + .091]) {
      const span = L - wheelZ - r - .14
      b.box([s * .619, ride - .073, z + span / 2], [.227, .147, span], paint, .028)
    }
    b.box([s * .71, ride - .021, -.062], [.078, .049, (wheelZ - r - .085) * 2], alloy)
    b.box([s * .71, .208, 0], [.093, .046, 2 * (wheelZ - r - .043)], trim, .014)
  }

  for (const z of rows) bench(rig, z, seat, patrol, z === driver)
  // Shallow rounded nose with a two-tone apron, instrument panel and rub rail.
  b.loft([[nose, .804, .648, .214], [nose + .109, .789, .721, .244],
    [L - .33, .748, .755, .313], [L - .143, .724, .722, .314], [L - .044, .70, .638, .263]], paint, .43, 20)
  b.loft([[L - .394, .404, .744, .151], [L - .138, .424, .733, .143],
    [L - .036, .434, .662, .133], [L - .024, .455, .611, .088]], accent, .39)
  b.box([0, .30, L - .107], [1.41, .127, .2], trim, .052)
  b.box([0, .455, L - .021], [.503, .145, .041], black, .014)
  rig.decals.label(patrol ? 11 : 12, [0, .456, L + .001], .47, .119)
  b.box([0, .782, L - .048], [.649, .152, .023], patrol ? accent : white, .011)
  rig.decals.label(patrol ? 4 : 2, [0, .782, L - .034], .611, .139)
  b.box([0, 1.022, nose + .147], [1.373, .09, .385], trim, .034)
  b.box([.344, 1.077, nose + .117], [.406, .129, .232], black, .044)
  b.box([.345, 1.087, nose - .003], [.301, .073, .018], 0x77abb2, 0, [-.23, 0, 0])
  steering(rig, patrol ? .36 : .37, seat + .35, driver + .484, .164, .698)
  for (const s of sides) {
    b.box([s * .496, .764, L - .068], [.276, .193, .084], trim, .037, [0, s * .27, .15 * s])
    rig.head.box([s * .488, .768, L - .036], [.201, .139, .065], 0xfff4d2, .029, [0, s * .27, .15 * s])
    b.rod([s * .568, .543, L - .072], [s * .568, .543, L - .026], .044, amber, 12)
    b.rod([s * .689, .982, L - .237], [s * .679, roof - .079, L - .492], .038, trim)
    b.rod([s * .666, 1.047, L - .281], [s * .666, roof - .086, L - .535], .014, chrome)
    wingMirror(b, s, .697, 1.363, L - .289, black, true)
  }

  // Transparent windscreen curved in plan, a thin top sun band and a pair of wipers.
  const windshield = (height: number, z: number): V[] => {
    const row: V[] = []
    for (let i = -4; i <= 4; i++) row.push([i * .17, height, z + .114 * (1 - i * i / 16)])
    return row
  }
  rig.window.skin([windshield(1.023, L - .244), windshield(roof - .103, L - .487)], glass)
  b.skin([windshield(roof - .212, L - .441), windshield(roof - .101, L - .476)], trim)
  for (const s of sides) {
    b.rod([s * .425, 1.051, L - .168], [s * .109, 1.252, L - .166], .009, black)
    b.rod([s * .048, 1.296, L - .177], [s * .534, 1.103, L - .204], .013, trim)
  }

  // White canopy, blue perimeter strip, supports, overhead stops and eaves.
  const topZ = -.139, topLen = L * 2 - .407
  b.box([0, roof - .104, topZ], [1.466, .094, topLen - .061], accent, .042)
  b.box([0, roof - .061, topZ], [1.518, .119, topLen], paint, .057)
  for (const s of sides) {
    for (const x of [.411, .631]) {
      b.box([s * x, roof - .002, topZ], [.042, .016, topLen - .327], shade(paint, .92), .007)
    }
    b.box([s * .741, roof - .057, topZ], [.033, .027, topLen - .172], shade(paint, .83))
  }
  const hatchZ = patrol ? -.537 : -.312
  b.box([0, roof + .004, hatchZ], [.616, .016, .726], alloy, .007)
  b.box([0, roof + .014, hatchZ], [.586, .026, .699], shade(paint, .91), .013)
  for (let i = 0; i < 4; i++) b.box([0, roof + .026, hatchZ - .201 + i * .067], [.426, .011, .021], alloy)
  b.box([0, roof - .121, -L + .091], [.503, .068, .099], trim, .024)
  rig.tail.box([0, roof - .118, -L + .041], [.448, .039, .014], red, .006)
  b.box([0, roof - .151, L - .404], [1.121, .175, .117], trim, .046)
  rig.decals.label(patrol ? 13 : 3, [0, roof - .151, L - .343], 1.057, .15)
  b.box([0, roof - .137, -.025], [1.28, .036, topLen - .63], cream, .014)
  for (const s of sides) {
    const x = s * .688
    b.rod([x * .779, roof - .227, rear - .269], [x * .779, roof - .227, driver], .014, chrome)
    b.rod([x * .779, roof - .227, driver], [x * .779, roof - .12, driver], .014, trim)
    for (const z of rows) {
      b.rod([x, ride - .025, z - .269], [x, roof - .116, z - .269], .025, chrome)
      b.rod([x, ride + .131, z - .269], [x, ride + .381, z - .269], .032, alloy)
      b.rod([x, seat + .255, z - .269], [x, seat + .63, z - .269], .028, accent)
      b.rod([x * .779, roof - .227, z - .269], [x * .779, roof - .132, z - .269], .013, trim)
      b.box([x, ride + .112, z - .222], [.083, .28, .118], paint, .026)
      if (Math.abs(z - .123) < wheelZ - r - .06) b.box([s * .747, ride - .092, z - .123], [.013, .039, .076], amber)
      if (z !== driver) {
        b.rod([x * .779, roof - .227, z + .031], [x * .779, roof - .269, z + .031], .014, trim)
        b.path([[x * .779, roof - .251, z + .031], [x * .779, roof - .364, z - .026],
          [x * .779, roof - .364, z + .105], [x * .779, roof - .251, z + .031]], .012, amber, 6)
      }
    }
    b.rod([x, seat + .04, -L + .089], [x, roof - .085, -L + .115], .033, paint)
    const rearPanel = zRearPanel(rear, L), span = L + rear - .117
    b.box([x, .812, rearPanel], [.076, .478, span], paint, .034)
    const profile: V[][] = []
    for (let i = 0; i <= 24; i++) {
      const z = rearPanel + span * (i / 24 - .5)
      const d = z + wheelZ, radius = r + .063
      const y = Math.max(ride - .081, r + Math.sqrt(Math.max(0, radius * radius - d * d)))
      profile.push([[s * .718, y, z], [s * .718, .639, z]])
    }
    b.skin(profile, paint, s < 0)
    const mark = Math.min(.68, span - .14)
    rig.decals.label(patrol ? 4 : 7, [s * .731, .824, rearPanel + .044], mark, .139, s * PI / 2)
    b.box([s * .667, roof - .073, -L + .049], [.121, .048, .029], red, .014)
  }
  // Tailgate and high visibility rear lamps.
  b.box([0, .678, -L + .14], [1.46, .756, .24], paint, .069)
  b.box([0, .582, -L + .034], [1.432, .22, .054], accent, .024)
  b.box([0, .325, -L + .091], [1.481, .132, .184], trim, .052)
  b.box([0, .582, -L + .019], [.503, .142, .038], black, .01)
  rig.decals.label(patrol ? 11 : 12, [0, .583, -L - .002], .469, .126, PI)
  rig.decals.label(patrol ? 4 : 2, [0, .858, -L + .016], .824, .178, PI)
  b.rod([-.69, 1.182, -L + .106], [.69, 1.182, -L + .106], .018, chrome)
  b.rod([-.69, 1.391, -L + .106], [.69, 1.391, -L + .106], .019, chrome)
  for (const s of sides) {
    b.box([s * .562, .756, -L + .033], [.17, .408, .075], trim, .036)
    rig.tail.box([s * .562, .782, -L + .002], [.12, .199, .036], red, .017)
    b.box([s * .562, .629, -L + .002], [.117, .064, .038], amber, .018)
  }
  if (patrol) {
    b.box([0, roof + .035, .54], [1.072, .075, .218], trim, .027)
    b.box([0, roof + .104, .54], [.397, .083, .195], cream, .021)
    for (const s of sides) {
      const beacon = s === -1 ? rig.beaconA : rig.beaconB
      beacon.box([s * .357, roof + .112, .54], [.326, .099, .199], amber, .044)
      b.box([s * .709, .699, .795], [.067, .303, .397], accent, .021)
      rig.decals.label(4, [s * .746, .715, .795], .374, .114, s * PI / 2)
    }
  }
}

function zRearPanel(last: number, halfLength: number) { return (last - halfLength) * .5 + .017 }
