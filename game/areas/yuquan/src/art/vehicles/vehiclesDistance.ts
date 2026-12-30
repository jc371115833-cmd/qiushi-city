import { Rig, type Batch, alloy, amber, black, chrome, cream, glass, red, sides, tire, trim, white } from '../../../../../engine/vehicles/vehiclesGeometry'
import { distantFork } from './forklift'
import type { RideKind } from '../../simulation/vehicleSpecs'

// At ~40 m the spokes, interior trim, suspension and decals are sub-pixel.
// These versions preserve the silhouette and colour in a single indexed mesh.
function solidWheel(b: Batch, x: number, r: number, z: number, w: number, paint: number) {
  b.rod([x - w, r, z], [x + w, r, z], r, tire, 12)
  b.rod([x - w - .007, r, z], [x + w + .007, r, z], r * .635, paint, 8)
}

function cycles(b: Batch, paint: number, bike: boolean) {
  const r = bike ? .331 : .23, z = bike ? .532 : .556
  const y = bike ? 1.07 : 1.013
  for (const s of sides) {
    if (bike) {
      b.ring([0, r, z * s], r - .031, .032, tire, 'x', 16, 4)
      b.ring([0, r, z * s], r - .057, .017, paint, 'x', 16, 3)
      for (let i = 0; i < 3; i++) {
        const a = Math.PI * i / 3
        const q = .288 * Math.cos(a), u = .288 * Math.sin(a)
        b.rod([0, r + q, z * s + u], [0, r - q, z * s - u], .005, alloy, 3, false)
      }
    } else solidWheel(b, 0, r, z * s, .05, chrome)
  }
  b.rod([0, r, z], [0, y, .35], .039, bike ? white : alloy, 6)
  b.rod([-.331, y, .32], [.331, y, .32], .026, black, 6)
  const c = bike ? trim : cream, a = bike ? .724 : .637
  b.box([0, a, .648], [.348, .028, .266], c)
  b.rod([0, a, .664], [0, a + .061, .41], .027, alloy, 4)
  for (const s of sides) {
    b.box([s * .177, a + .123, .648], [.023, .24, .287], c)
    b.box([0, a + .179, .648 + s * .135], [.353, .083, .023], c)
    b.box([s * .074, a + .107, .785], [.021, .205, .023], c)
  }
  if (bike) {
    b.path([[0, r, -z], [0, .301, -.05], [0, .391, .16], [0, .708, .412]], .049, white, 5)
    b.path([[0, r, -z], [0, .635, -.17], [0, .862, -.223]], .024, white, 5)
    b.rod([0, .647, -.176], [0, .29, -.057], .036, white, 5)
    b.box([0, .52, -.544], [.139, .188, .328], paint)
    b.box([0, .856, -.21], [.171, .078, .232], tire)
  } else {
    b.box([0, .487, -.212], [.342, .351, .396], paint)
    b.loft([[-.792, .557, .118, .064], [-.586, .55, .17, .091], [-.173, .515, .179, .157]], paint, .43, 8)
    b.box([0, .233, .112], [.372, .148, .574], paint)
    b.box([0, .593, .386], [.333, .596, .121], paint, 0, [.127, 0, 0])
    b.box([0, .703, -.204], [.291, .125, .378], 0x754736)
    b.box([0, .688, -.549], [.281, .107, .35], 0x754736)
    b.box([0, .791, -.723], [.29, .212, .069], cream)
    b.box([0, .531, -.784], [.207, .091, .06], red)
    b.rod([0, 1.012, .338], [0, 1.012, .484], .105, paint, 8)
    b.rod([0, 1.012, .484], [0, 1.012, .497], .078, cream, 8)
    for (const s of sides) {
      b.rod([s * .166, y, .37], [s * .26, 1.16, .43], .013, alloy, 4)
      b.box([s * .283, 1.164, .43], [.107, .085, .05], paint)
    }
  }
}

function smallCar(b: Batch, paint: number, van: boolean) {
  const axle = van ? 1.291 : 1.268
  if (van) {
    b.loft([[-2.018, .703, .776, .412], [-1.892, .677, .825, .437],
      [1.602, .64, .811, .412], [2.009, .61, .72, .32]], paint, .21, 12)
    b.loft([[-2.018, 1.358, .753, .469], [-1.913, 1.358, .804, .52],
      [.28, 1.358, .804, .52]], paint, .23, 12)
    b.loft([[.247, 1.414, .776, .427], [.941, 1.41, .753, .391],
      [1.58, 1.054, .747, .081]], glass, .26, 12)
    b.box([0, 1.829, .566], [1.471, .083, .745], paint)
    for (const s of sides) {
      b.rod([s * .72, 1.814, .91], [s * .75, 1.037, 1.58], .045, paint, 5)
      b.box([s * .808, 1.19, -.85], [.038, .19, 1.979], 0x15527b)
      b.box([s * .821, 1.095, -.85], [.033, .042, 1.96], amber)
      b.box([s * .716, .841, -2.016], [.162, .587, .059], red)
      b.box([s * .575, .706, 1.995], [.315, .214, .103], cream)
    }
    b.box([0, .899, -2.023], [1.329, .212, .023], 0x15527b)
    for (const s of sides) b.box([0, .374, 1.974 * s], [1.584, .218, .166], trim)
  } else {
    b.loft([[-2.161, .491, .677, .299], [-2.031, .526, .842, .331], [-1.311, .532, .901, .35],
      [0, .501, .874, .325], [1.304, .484, .901, .322], [1.907, .446, .833, .252], [2.164, .362, .596, .181]], paint, .33, 12)
    b.loft([[-1.55, .871, .761, .051], [-.69, 1.084, .706, .322], [-.288, 1.09, .705, .343],
      [.251, 1.066, .708, .32], [.988, .805, .737, .047]], 0x334657, .52, 12)
    b.loft([[-.767, 1.369, .589, .031], [-.291, 1.403, .613, .041], [.278, 1.357, .607, .045]], paint, .4, 8)
    b.box([0, .929, -2.026], [1.498, .058, .178], paint)
    b.box([0, .689, -2.151], [1.401, .147, .064], black)
    b.box([0, .326, 2.138], [.932, .263, .059], trim)
    b.box([0, .187, -2.092], [1.469, .092, .191], trim)
    for (const s of sides) {
      b.rod([s * .585, 1.364, .221], [s * .751, .816, .938], .052, paint, 5)
      b.rod([s * .564, 1.354, -.67], [s * .746, .859, -1.374], .098, paint, 6)
      b.box([s * .562, .887, -2.023], [.071, .108, .125], black)
      b.box([s * .492, .699, -2.184], [.368, .069, .026], red)
      b.box([s * .651, .599, 2.031], [.316, .094, .064], cream, 0, [0, s * .519, s * .24])
    }
  }
  for (const s of sides) for (const a of sides) {
    solidWheel(b, s * (van ? .745 : .822), van ? .286 : .335, a * axle, van ? .102 : .113, van ? chrome : alloy)
  }
}

function shuttle(b: Batch, paint: number, patrol: boolean) {
  const L = patrol ? 1.585 : 2.545, H = patrol ? 2.029 : 2.09
  const axle = patrol ? 1.037 : 1.756, r = patrol ? .245 : .261
  const blue = patrol ? 0x154d76 : 0x337fb7
  const seat = patrol ? 0x364357 : 0x92bbce
  b.box([0, .301, 0], [1.373, .192, 2 * L - .068], blue)
  b.box([0, .635, L - .384], [1.444, .777, .737], paint)
  b.box([0, .668, .279 - L], [1.421, .715, .523], paint)
  b.box([0, H - .073, -.139], [1.519, .146, 2 * L - .407], paint)
  b.box([0, H - .159, L - .411], [1.131, .191, .098], black)
  b.box([0, .405, L - .044], [1.284, .208, .087], blue)
  b.box([0, .609, -L + .039], [1.384, .203, .091], blue)
  const rows = patrol ? [.45, -.473] : [1.34, .554, -.232, -1.018, -1.804]
  for (const z of rows) {
    b.box([0, .594, z], [1.247, .387, .421], paint)
    b.box([0, .82, z], [1.328, .116, .456], seat)
    b.box([0, 1.09, z - .213], [1.34, .49, .112], seat)
    for (const s of sides) b.box([s * .689, 1.141, z - .269], [.056, 1.553, .053], alloy)
  }
  for (const s of sides) {
    b.rod([s * .681, .987, L - .213], [s * .671, H - .086, L - .497], .047, trim, 5)
    b.box([s * .681, 1.381, -L + .103], [.072, 1.146, .071], paint)
    b.box([s * .549, .747, -L + .013], [.157, .367, .055], red)
    b.box([s * .492, .748, L - .031], [.254, .173, .086], cream)
    for (const a of sides) solidWheel(b, s * .659, r, a * axle, .105, chrome)
  }
  if (patrol) b.box([0, H + .071, .54], [1.03, .153, .208], amber)
}

export function distant(kind: RideKind, paint: number) {
  const rig = new Rig(), b = rig.body
  switch (kind) {
    case 'bike': case 'scooter': cycles(b, paint, kind === 'bike'); break
    case 'coupe': case 'van': smallCar(b, paint, kind === 'van'); break
    case 'patrol': case 'shuttle': shuttle(b, paint, kind === 'patrol'); break
    case 'fork': distantFork(b, paint); break
    case 'board':
      b.loft([[-.51, .13, .067, .013], [-.22, .096, .12, .014],
        [.22, .096, .12, .014], [.51, .13, .067, .013]], trim, .42, 6)
      for (const s of sides) b.rod([-.131, .036, s * .353], [.131, .036, s * .353], .036, paint, 6)
  }
  const model = rig.finish()
  model.name = kind + '-distant'
  return model
}
