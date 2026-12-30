import {
  Rig, Batch, type V, PI, TAU, alloy, amber, black, chrome, cream,
  red, shade, sides, tire, trim, white,
} from './vehiclesGeometry'
import { crank, handlebar, wheelRadius } from './cycleFit'

export const cyclePaint = { bike: 0x168ada, scooter: 0x80e1c2, board: 0xff6c28 } as const

function basket(b: Batch, y: number, z: number, w: number, h: number, d: number, color: number) {
  b.box([0, y, z], [w * 1.64, .019, d * 1.65], color, .008)
  for (const t of [.06, .49, .94, 1]) {
    const x = w * (.82 + .18 * t), r = d * (.82 + .18 * t), a = y + h * t
    const bevel = .025
    b.path([
      [-x + bevel, a, z - r], [x - bevel, a, z - r], [x, a, z - r + bevel], [x, a, z + r - bevel],
      [x - bevel, a, z + r], [-x + bevel, a, z + r], [-x, a, z + r - bevel],
      [-x, a, z - r + bevel], [-x + bevel, a, z - r],
    ], t === 1 ? .009 : .0048, color)
  }
  for (const side of sides) {
    for (let i = -4; i <= 4; i++) {
      const x = (w - .02) * i / 4
      b.rod([x * .82, y, z + side * d * .82], [x, y + h, z + side * d], .0042, color, 4, false)
    }
    for (let i = -3; i <= 3; i++) {
      const u = (d - .02) * i / 3
      b.rod([side * w * .82, y, z + u * .82], [side * w, y + h, z + u], .0043, color, 4, false)
    }
  }
}

function wheel(assembly: Rig, pedal: boolean, r: number, z: number, paint: number) {
  const b = assembly.joint('axle', [0, r, z], r).body
  if (pedal) {
    b.ring([0, 0, 0], r - .0235, .0235, tire, 'x', 36, 8)
    b.revolve([[-.014, r - .054], [-.017, r - .04], [.017, r - .04], [.014, r - .054], [-.014, r - .054]], paint, 32)
    b.rod([-.052, 0, 0], [.052, 0, 0], .023, chrome, 10)
    for (let i = 0; i < 24; i++) {
      const a = i * TAU / 24, t = a + (i % 2 ? -.20 : .20)
      b.rod([i % 2 ? .023 : -.023, .014 * Math.cos(a), .014 * Math.sin(a)],
        [0, (r - .044) * Math.cos(t), (r - .044) * Math.sin(t)], .0024, alloy, 4, false)
      if (i % 12 === 0) b.box([0, .20 * Math.cos(a), 0], [.02, .028, .08], amber, .007)
    }
  } else {
    b.revolve([[-.04, .155], [-.047, .19], [-.043, r - .015], [-.026, r], [.026, r], [.043, r - .015], [.047, .19], [.04, .155]], tire)
    b.revolve([[-.035, .136], [-.043, .151], [-.04, .168], [.04, .168], [.043, .151], [.035, .136], [-.035, .136]], chrome, 24)
    b.rod([-.05, 0, 0], [.05, 0, 0], z < 0 ? .10 : .055, trim, 18)
    for (let i = 0; i < 6; i++) {
      const a = i * TAU / 6
      b.box([0, .096 * Math.cos(a), .096 * Math.sin(a)], [.047, .108, .024], alloy, 0, [a, 0, 0])
    }
    b.rod([-.054, 0, 0], [.054, 0, 0], .043, alloy, 16)
    b.rod([-.07, 0, 0], [.07, 0, 0], .016, chrome, 10)
  }
}

function fender(parent: Rig, pos: V, radius: number, w: number, color: number, start: number, end: number) {
  const b = parent.joint('mudguard', pos).body
  b.revolve([[-w, radius - .035], [-w, radius - .013], [-w * .78, radius], [w * .78, radius], [w, radius - .013], [w, radius - .035]], color, 18, start, end)
  b.revolve([[w, radius - .035], [w * .72, radius - .011], [-w * .72, radius - .011], [-w, radius - .035]], shade(color, .45), 18, start, end)
}

export function bicycle(rig: Rig, paint: number) {
  const b = rig.body
  const front = rig.joint('steer', [0, 0, handlebar.bike.pivot], .56), f = front.body
  const r = wheelRadius.bike
  wheel(rig, true, r, -.532, paint)
  wheel(front, true, r, .094, paint)
  fender(rig, [0, r, -.532], r + .034, .034, paint, -1.78, 1.04)
  fender(front, [0, r, .094], r + .029, .034, white, -1.24, .51)

  // Low step-through frame, rear lock, chain enclosure and city saddle.
  b.path([[0, .30, -.06], [0, .33, .06], [0, .404, .18], [0, .698, .421]], .046, white, 12)
  b.rod([0, .601, .461], [0, .852, .392], .039, paint, 12)
  b.rod([0, .277, -.055], [0, .671, -.169], .035, white, 12)
  b.rod([0, .631, -.157], [0, .845, -.218], .021, alloy, 10)
  b.rod([0, .638, -.157], [0, .684, -.17], .042, paint)
  b.rod([-.088, .297, -.065], [.088, .297, -.065], .056, trim, 12)
  for (const s of sides) {
    b.rod([s * .056, r, -.532], [s * .026, .64, -.157], .015, white)
    b.rod([s * .056, r, -.532], [s * .044, .293, -.065], .018, white)
    b.rod([s * .053, r, -.532], [s * .033, .505, -.844], .005, alloy, 5)
    b.rod([s * .031, .821, -.21], [s * .051, .833, -.293], .006, chrome, 5)
    b.rod([s * .031, .821, -.21], [s * .028, .851, -.121], .006, chrome, 5)
    b.box([s * .062, .52, -.544], [.019, .188, .328], paint, .009)
    rig.decals.label(10, [s * .073, .53, -.544], .29, .076, s * PI / 2)
    b.rod([s * .05, r, -.532], [s * .077, r, -.532], .029, trim)
    f.rod([s * .049, r, .094], [s * .035, .704, -.015], .018, white)
    f.rod([s * .057, r, .094], [s * .032, .722, .204], .007, alloy, 5)
    f.rod([s * .046, r, .094], [s * .063, r, .094], .019, trim)
  }
  b.box([0, .695, -.535], [.134, .057, .123], trim, .018)
  b.box([0, .691, -.465], [.123, .022, .025], alloy, .006)
  b.box([0, .723, -.54], [.070, .011, .070], white)
  for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) {
    if ((i * 47 + j * 19 + 11) % 13 < 8) b.box([(i - 2) * .011, .729, -.54 + (j - 2) * .011], [.011, .002, .011], black)
  }
  b.box([-.073, .315, -.303], [.043, .081, .49], white, .02, [.079, 0, 0])
  b.rod([-.098, .297, -.065], [-.043, .297, -.065], .095, white, 18)
  b.rod([-.101, .297, -.065], [-.099, .297, -.065], .073, paint, 18)
  b.loft([[-.346, .864, .057, .022], [-.318, .86, .10, .04], [-.255, .86, .104, .04],
    [-.185, .866, .064, .032], [-.096, .87, .036, .026], [-.073, .871, .021, .016]], tire)
  rig.tail.box([0, .585, -.787], [.079, .044, .027], red, .01, [.46, 0, 0])

  const drive = rig.joint('crank', [0, crank.y, crank.z], 1.12)
  for (const s of sides) {
    drive.body.rod([s * .111, 0, 0], [s * .111, crank.radius * s, 0], .015, trim)
    const pedal = drive.joint('pedal', [s * crank.pedalX, crank.radius * s, 0])
    pedal.body.box([0, 0, 0], [.111, .026, .081], black)
    pedal.body.box([0, 0, -.041], [.084, .013, .005], amber)
  }

  f.rod([0, .755, -.021], [0, 1.027, -.079], .024, alloy)
  for (const s of sides) {
    f.path([[0, 1.022, -.083], [s * .129, 1.026, -.09], [s * .198, 1.076, -.129], [s * .304, 1.081, -.167]], .014, chrome)
    f.rod([s * .189, 1.074, -.124], [s * .317, 1.081, -.17], .021, black, 10)
    f.rod([s * .178, 1.061, -.097], [s * .284, 1.045, -.09], .008, trim)
    f.path([[s * .178, 1.055, -.098], [s * .089, .932, .007], [0, .789, -.03]], .004, black, 4)
  }
  f.box([0, 1.047, -.082], [.105, .048, .063], trim, .014)
  f.rod([.171, 1.069, -.117], [.171, 1.102, -.117], .025, chrome)
  f.box([0, .765, .024], [.108, .10, .119], black, .016)
  basket(f, .735, .209, .19, .215, .15, trim)
  f.box([0, .859, .359], [.207, .095, .012], paint, .005, [.119, 0, 0])
  front.decals.label(15, [0, .86, .367], .134, .064, 0, .119)
  front.head.box([0, .75, .352], [.107, .035, .025], 0xfff2c2, .009)
}

export function scooter(rig: Rig, paint: number) {
  const b = rig.body
  const front = rig.joint('steer', [0, 0, handlebar.scooter.pivot], .51), f = front.body
  const r = wheelRadius.scooter, saddle = 0x754736, grip = 0x59382c, accent = shade(paint, .61)
  wheel(rig, false, r, -.556, paint)
  wheel(front, false, r, .106, paint)
  fender(front, [0, r, .106], r + .058, .075, paint, -1.32, .74)
  fender(rig, [0, r, -.556], r + .049, .070, trim, -1.93, .8)

  // Battery compartment with an inset footboard and a two-piece rear cushion.
  b.loft([[-.789, .533, .089, .042], [-.734, .539, .144, .075], [-.524, .55, .176, .082],
    [-.346, .514, .179, .145], [-.254, .46, .176, .203], [-.064, .448, .165, .19],
    [.014, .441, .125, .14]], paint, .41)
  b.box([0, .33, -.147], [.315, .313, .29], accent, .041)
  b.box([0, .233, .112], [.372, .128, .57], paint, .049)
  b.box([0, .3, .19], [.343, .024, .363], trim, .011)
  for (let i = -3; i <= 3; i++) b.box([i * .042, .314, .189], [.012, .006, .276], alloy)
  b.loft([[.294, .45, .138, .141], [.32, .535, .184, .27], [.359, .583, .193, .307],
    [.414, .647, .182, .24], [.488, .734, .132, .114]], paint, .55)
  b.box([0, .773, .46], [.17, .081, .085], chrome, .02)
  b.loft([[-.375, .713, .107, .043], [-.318, .703, .168, .069], [-.184, .704, .165, .066],
    [-.036, .701, .126, .064], [.005, .708, .069, .037]], saddle, .54)
  b.loft([[-.721, .681, .093, .026], [-.658, .687, .139, .05], [-.435, .688, .143, .049],
    [-.377, .69, .122, .039]], saddle, .39)
  b.box([0, .625, -.397], [.249, .064, .584], grip, .028)
  b.box([0, .638, -.212], [.285, .056, .263], accent, .024)
  b.box([0, .824, -.724], [.30, .17, .065], saddle, .032, [-.11, 0, 0])
  b.box([0, .829, -.755], [.31, .17, .033], cream, .016, [-.11, 0, 0])
  b.box([0, .533, -.784], [.253, .10, .05], cream, .024)
  rig.tail.box([0, .542, -.807], [.179, .068, .039], red, .019)
  b.box([0, .404, -.791], [.214, .103, .018], chrome, .007, [-.24, 0, 0])
  rig.decals.label(1, [0, .404, -.803], .209, .097, PI, .24)
  for (const s of sides) {
    const x = s * .108
    b.path([[x, .562, -.642], [x, .705, -.715], [x, .832, -.733]], .016, chrome)
    b.rod([x, .224, -.558], [x, .263, -.209], .034, trim)
    b.rod([x, .23, -.554], [x, .55, -.47], .02, chrome)
    for (let i = 0; i < 7; i++) {
      const y = .302 + i * .023, z = -.554 + (y - .23) * .262
      b.rod([x, y, z], [x, y + .013, z + .003], .031, i % 2 ? alloy : cream, 8, false)
    }
    b.rod([x, .23, -.554], [s * .144, .23, -.554], .018, chrome)
    b.box([s * .171, .491, -.213], [.032, .093, .203], cream, .011)
    b.box([s * .189, .491, -.213], [.009, .037, .148], accent)
    b.rod([s * .164, .265, -.317], [s * .198, .265, -.317], .022, trim)
    b.box([s * .195, .268, -.328], [.069, .033, .16], alloy, .013)
    b.box([s * .106, .533, -.808], [.047, .045, .026], amber, .012)
    b.path([[s * .161, .294, .278], [s * .194, .36, .34], [s * .213, .774, .375], [s * .172, .83, .417]], .013, chrome)
    f.rod([s * .071, r, .106], [s * .053, .738, -.006], .015, alloy)
    f.rod([s * .071, r, .106], [s * .061, .471, .053], .026, chrome)
    f.rod([s * .071, r, .106], [s * .097, r, .106], .015, trim)
    f.rod([s * .052, .701, -.009], [s * .105, .623, .211], .009, alloy)
    f.path([[0, .991, -.066], [s * .17, 1.017, -.079], [s * .323, 1.018, -.143]], .021, chrome)
    f.rod([s * .19, 1.018, -.089], [s * .333, 1.019, -.146], .026, grip, 12)
    f.rod([s * .168, 1.005, -.07], [s * .291, .982, -.049], .009, alloy)
    f.path([[s * .171, 1.003, -.077], [s * .138, .923, -.043], [s * .067, .845, -.042]], .006, grip, 5)
    f.path([[s * .169, 1.005, -.075], [s * .214, 1.139, -.053], [s * .282, 1.169, -.029]], .0075, chrome)
    f.oval([s * .289, 1.17, -.024], [.066, .047, .022], paint, [0, s * .18, 0])
    f.oval([s * .286, 1.17, -.04], [.058, .039, .009], chrome, [0, s * .18, 0])
    f.rod([s * .121, .994, -.012], [s * .121, .994, .037], .028, amber, 10)
  }
  f.rod([0, .805, -.046], [0, 1.008, -.07], .034, alloy)
  f.loft([[-.183, 1.006, .067, .043], [-.125, 1.01, .106, .081], [-.046, 1.01, .117, .096], [.008, 1.01, .099, .091]], paint)
  f.rod([0, 1.01, -.014], [0, 1.01, .028], .09, chrome, 24)
  front.head.rod([0, 1.01, .027], [0, 1.01, .039], .071, 0xfff7da, 24)
  f.ring([0, 1.01, .039], .071, .006, white, 'z', 20)
  f.box([0, 1.064, -.145], [.094, .049, .022], trim, .01, [-.74, 0, 0])
  f.box([0, 1.073, -.156], [.077, .031, .008], 0x74b6bc, 0, [-.74, 0, 0])
  basket(f, .635, .202, .198, .248, .156, cream)
  f.box([0, .784, .351], [.107, .059, .016], paint, .007, [.11, 0, 0])
}

export function longboard(rig: Rig, paint: number) {
  const b = rig.body
  const cross: [number, number, number][] = [
    [0, .128, .105], [.18, .126, .106], [.275, .111, .11], [.323, .081, .116],
    [.353, .069, .12], [.4, .074, .125], [.461, .084, .136], [.486, .071, .141],
    [.505, .046, .144], [.511, .026, .145],
  ]
  const slices = [...cross.slice(1).reverse().map(([z, w, y]) => [-z, w, y]), ...cross]
  const rows = slices.map(([z, w, y]): V[] => [
    [w, y - .011, z], [w, y + .005, z], [w * .94, y + .007, z], [0, y, z],
    [-w * .94, y + .007, z], [-w, y + .005, z], [-w, y - .011, z], [0, y - .018, z],
  ])
  b.skin(rows, 0xeab875, false, true)
  b.cap(rows[0], 0xca8f53, -1)
  b.cap(rows[rows.length - 1], 0xca8f53, 1)
  b.skin(slices.map(([z, w, y]): V[] => [[w * .94, y + .008, z], [0, y + .001, z], [-w * .94, y + .008, z]]), trim)
  b.skin(slices.map(([z, w, y]): V[] => [[-w, y - .012, z], [0, y - .019, z], [w, y - .012, z]]), paint)
  for (const s of sides) {
    const z = .353 * s
    b.box([0, .09, z], [.077, .03, .104], alloy, .007)
    b.rod([0, .047, z], [0, .096, z - s * .019], .023, chrome)
    b.rod([-.124, .036, z], [.124, .036, z], .011, alloy)
    for (const x of sides) {
      const axle = rig.joint('axle', [x * .102, wheelRadius.board, z], wheelRadius.board).body
      axle.revolve([[-.024, .017], [-.024, .033], [-.021, .036], [.021, .036], [.024, .033], [.024, .017]], paint, 16)
      axle.rod([-.025, 0, 0], [.025, 0, 0], .017, white, 12)
      axle.rod([-.026, 0, 0], [.026, 0, 0], .009, trim, 8)
      for (const k of sides) b.rod([x * .026, .112, z + .025 * k], [x * .026, .124 + s * k * .002, z + .025 * k], .005, alloy, 6)
    }
  }
  for (let i = 0; i < 3; i++) {
    b.skin([-.009, .009].map(d => [1, 0, -1].map((x): V =>
      [x * .112, .108 + Math.abs(x) * .007, -.14 + i * .039 + x * .028 + d])), i ? paint : cream)
  }
  rig.decals.label(10, [0, .111, .115], .151, .039, PI, -PI / 2)
}
