import * as T from 'three'
import { knit } from './knit.js'

export const { sin, cos, abs, PI } = Math
export const { lerp, smoothstep: ramp, clamp } = T.MathUtils
export const bell = t => Math.exp(-t * t)

// Pattern measurements are millimetres in student.glb's A pose. The
// generated layers use its own inverse binds; there is only one skeleton.
export const seam = (a, b, t) => [a, b, 0, 0, 1 - t, t, 0, 0]
export function torso(y) {
  if (y < 170) return seam(0, 1, ramp(y, 43, 170))
  if (y < 287) return seam(1, 2, ramp(y, 170, 287))
  if (y < 410) return seam(2, 3, ramp(y, 287, 410))
  return seam(3, 4, ramp(y, 430, 662))
}

// Shape-preserving sampled profile, without overshoot near folded cuffs.
export function row(rows, y) {
  let k = 1
  while (k < rows.length - 1 && y > rows[k][0]) k++
  const a = rows[k - 1], b = rows[k]
  const t = clamp((y - a[0]) / (b[0] - a[0]), 0, 1)
  return a.slice(1).map((x, i) => lerp(x, b[i + 1], t))
}

const hues = new Map()
const yarn = new T.MeshStandardMaterial({ vertexColors: true, roughness: .83, side: T.DoubleSide })
knit(yarn)
const skinMaterials = new Map()
export function fabric(tone) {
  if (!skinMaterials.has(tone)) {
    const color = new T.Color(tone).multiplyScalar(.74)
    const skin = new T.MeshStandardMaterial({ vertexColors: true, color, roughness: .64, side: T.DoubleSide })
    skinMaterials.set(tone, [yarn, skin])
  }
  return skinMaterials.get(tone)
}

export class Garment {
  points = []
  colors = []
  joints = []
  weights = []
  grain = []
  triangles = []
  skin = []
  vertex(x, y, z, dye, shade = 1, bind = torso(y)) {
    const i = this.points.length / 3
    this.points.push(x / 1000, y / 1000, z / 1000)
    this.grain.push((x + z * .58) / 125, (y + z * .23) / 125)
    if (!hues.has(dye)) hues.set(dye, new T.Color(dye))
    const c = hues.get(dye)
    this.colors.push(c.r * shade, c.g * shade, c.b * shade)
    this.joints.push(bind[0], bind[1], bind[2], bind[3])
    this.weights.push(bind[4], bind[5], bind[6], bind[7])
    return i
  }

  grid(cols, rows, sample, bare = false, reverse = false) {
    const indices = bare ? this.skin : this.triangles
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) {
      const p = sample(i / cols, j / rows, i, j)
      const b = this.vertex(...p)
      if (i && j) {
        const a = b - cols - 1
        if (reverse) indices.push(a - 1, b, a, b, a - 1, b - 1)
        else indices.push(a - 1, a, b, b, b - 1, a - 1)
      }
    }
  }

  line(points, color, width, steps = 12) {
    const spline = new T.CatmullRomCurve3(points.map(([x, y, z]) => new T.Vector3(x, y, z)))
    const basis = spline.computeFrenetFrames(steps, false)
    const centers = spline.getSpacedPoints(steps)
    this.grid(6, steps, (a, t, i, j) => {
      const p = centers[j].clone()
        .addScaledVector(basis.normals[j], cos(2 * PI * a) * width)
        .addScaledVector(basis.binormals[j], sin(2 * PI * a) * width)
      return [p.x, p.y, p.z, color]
    })
  }

  button([x, y, z], radius, dye, rim = 0x88796c) {
    this.grid(12, 6, (u, v, i, j) => {
      const angle = u * 2 * PI
      const r = radius * [0, 1, 1, .89, .74, .6, 0][j]
      return [x + r * cos(angle), y + r * sin(angle), z + [-3, -2, 1, 2.2, 2.2, 1.5, 1.4][j],
        j < 3 ? rim : dye, .89 + v * .2]
    })
    for (const d of [-1, 1]) this.line([[x + d * 1.4, y - 1, z + 1.65], [x + d * 1.4, y + 1, z + 1.65]], rim, .69, 2)
  }

  finish() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.points, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3))
    g.setAttribute('uv1', new T.Float32BufferAttribute(this.grain, 2))
    g.setAttribute('skinIndex', new T.Uint16BufferAttribute(this.joints, 4))
    g.setAttribute('skinWeight', new T.Float32BufferAttribute(this.weights, 4))
    g.setIndex(this.triangles.concat(this.skin))
    g.addGroup(0, this.triangles.length, 0)
    g.addGroup(this.triangles.length, this.skin.length, 1)
    g.computeVertexNormals()
    return g
  }
}
