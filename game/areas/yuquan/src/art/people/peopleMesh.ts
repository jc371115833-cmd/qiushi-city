import * as T from 'three'
import {sculptPoint,type Shape} from '../../../../../platform/identity'

export type V = [x: number, y: number, z: number]
export type Tint = number | T.Color
export type Bind = number | [a: number, b: number, weightB: number]
export type Loop = [
  y: number, radiusX: number, radiusZ: number, centerZ?: number, centerX?: number,
  color?: Tint, joint?: Bind, shade?: number,
]
export type Path = [x: number, y: number, z: number, radius: number, depth?: number, shade?: number, joint?: Bind]
type CrossSection = (p: T.Vector3, angle: number, row: number) => number | void
export const TAU = 2 * Math.PI
export const { sin, cos, PI, max, min, abs } = Math
export const clamp = (x: number, a = 0, b = 1) => min(b, max(a, x))
export const blend = (a: Tint, b: Tint, t: number) => new T.Color(a).lerp(new T.Color(b), t)
export const tone = (a: Tint, s: number) => new T.Color(a).multiplyScalar(s)
export const curve = (v: number, pow: number) => Math.sign(v) * Math.pow(abs(v), pow)

const textile = new T.MeshStandardMaterial({
  name: 'Campus • woven fabric',
  vertexColors: true, roughness: .82, metalness: 0,
})
const cache = new Map<string, T.BufferGeometry>()

// Only a custom head has a neutral surface. Start from those coordinates on
// every edit so repeated slider movements never deform the face cumulatively.
type NeutralFace = { start: number, points: number[] }
const neutralFaces = new WeakMap<T.BufferGeometry, NeutralFace>()
function placeFace({start, points}: NeutralFace, out: number[] | T.TypedArray, shape: Shape) {
  const point: V = [0, 0, 0]
  for (let i = 0; i < points.length; i += 3) {
    sculptPoint(points[i] * 1000, points[i+1] * 1000 - 1672, points[i+2] * 1000, shape, point, true)
    out[start+i] = point[0] * .001
    out[start+i+1] = 1.672 + point[1] * .001
    out[start+i+2] = point[2] * .001
  }
}
export function editFace(g: T.BufferGeometry, shape: Shape) {
  const face = neutralFaces.get(g)
  if (!face) return false
  const position = g.getAttribute('position')
  placeFace(face, position.array, shape)
  position.needsUpdate = true
  g.computeVertexNormals()
  g.computeBoundingSphere()
  return true
}

/** One palette-skinned, indexed surface per actor. Bind positions are in metres. */
export class Rig {
  readonly bones: T.Bone[] = []
  private readonly bind: T.Vector3[] = []

  joint(name: string, parent: number | null, x: number, y: number, z = 0) {
    const i = this.bones.length
    const b = new T.Bone()
    b.name = name
    this.bind.push(new T.Vector3(x, y, z))
    b.position.copy(this.bind[i])
    if (parent !== null) {
      b.position.sub(this.bind[parent])
      this.bones[parent].add(b)
    }
    this.bones.push(b)
    return i
  }

  skin(key: string, sculpt: (s: Sculpt) => void, pooled = true) {
    let geom = pooled ? cache.get(key) : undefined
    if (!geom) {
      const s = new Sculpt()
      sculpt(s)
      geom = s.build()
      geom.name = key
      if(pooled)cache.set(key, geom)
    }
    const body = new T.SkinnedMesh(geom, textile)
    body.name = key
    body.add(this.bones[0])
    body.bind(new T.Skeleton(this.bones))
    body.castShadow = body.receiveShadow = true
    body.boundingSphere = geom.boundingSphere!.clone()
    // Leave room for hands, knees and a swaying tail outside the bind pose.
    body.boundingSphere.radius *= 1.48
    const root = new T.Group()
    root.name = key
    root.add(body)
    return root
  }
}

/** The modelling functions emit vertex colours, never create scene objects. */
export class Sculpt {
  private readonly positions: number[] = []
  private readonly colors: number[] = []
  private readonly indices: number[] = []
  private readonly joints: number[] = []
  private readonly weights: number[] = []
  private readonly rgb = new T.Color()
  private readonly p = new T.Vector3()
  private get size() { return this.positions.length / 3 }

  private face?: NeutralFace
  get mark() { return this.positions.length }
  reshapeFace(start: number, shape: Shape) {
    this.face = {start, points: this.positions.slice(start)}
    placeFace(this.face, this.positions, shape)
  }

  private vertex(p: T.Vector3, c: Tint, joint: Bind, shade: number) {
    this.positions.push(p.x, p.y, p.z)
    const rgb = typeof c === 'number' ? this.rgb.setHex(c) : c
    this.colors.push(rgb.r * shade, rgb.g * shade, rgb.b * shade)
    if (typeof joint === 'number') {
      this.joints.push(joint, 0, 0, 0)
      this.weights.push(1, 0, 0, 0)
    } else {
      this.joints.push(joint[0], joint[1], 0, 0)
      this.weights.push(1 - joint[2], joint[2], 0, 0)
    }
  }

  private band(start: number, n: number) {
    for (let i = 0; i < n; ++i) {
      const a = start + i
      const b = start + (i + 1) % n
      this.indices.push(a, b, a + n, b, b + n, a + n)
    }
  }

  private ends(start: number, n: number) {
    const last = this.size - n
    for (let i = 1; i + 1 < n; ++i) {
      this.indices.push(start, start + i + 1, start + i, last, last + i, last + i + 1)
    }
  }

  /** Ellipse cross-sections, bottom to top. Local +Z is the face. */
  loft(joint: Bind, c: Tint, rows: Loop[], n: number, pow = 1, adjust?: CrossSection, cap = true,
    tint?: (angle: number, row: number) => Tint) {
    const start = this.size
    for (let j = 0; j < rows.length; ++j) {
      const [y, rx, rz, z = 0, x = 0, color = c, bind = joint, shade = 1] = rows[j]
      for (let i = 0; i < n; ++i) {
        const a = TAU * i / n
        this.p.set(x + rx * curve(sin(a), pow), y, z + rz * curve(cos(a), pow))
        const v = adjust?.(this.p, a, j) ?? 1
        this.vertex(this.p, tint ? tint(a, j) : color, bind, shade * v)
      }
      if (j) this.band(this.size - 2 * n, n)
    }
    if (cap) this.ends(start, n)
  }

  /** Fitted ellipse with a small underside gradient for contact shading. */
  oval(j: Bind, c: Tint, center: V, r: V, n = 10, rings = 6, rot?: V, pow = 1) {
    const [x, y, z] = center
    const [rx, ry, rz] = r
    const q = rot && new T.Quaternion().setFromEuler(new T.Euler(...rot))
    const rows: Loop[] = []
    for (let k = 0; k <= rings; k++) {
      const a = (k / rings - .5) * (PI - .024)
      const w = curve(cos(a), pow)
      rows.push([curve(sin(a), pow) * ry, rx * w, rz * w, 0, 0, c, j, .92 + .08 * sin(a)])
    }
    this.loft(j, c, rows, n, pow, p => {
      if (q) p.applyQuaternion(q)
      p.x += x
      p.y += y
      p.z += z
    })
  }

  /** Sweep a variable-width strand along a path with a parallel-transported frame. */
  strand(j: Bind, c: Tint, path: Path[], n = 6, axis?: V, colors?: Tint[]) {
    const start = this.size
    const t = new T.Vector3(), u = new T.Vector3(...(axis || [1, 0, 0] as V)), v = new T.Vector3()
    for (let k = 0; k < path.length; ++k) {
      const [x, y, z, rx, rz = rx, shade = 1, bind = j] = path[k]
      const a = path[max(0, k - 1)]
      const b = path[min(path.length - 1, k + 1)]
      t.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize()
      u.addScaledVector(t, -t.dot(u))
      if (u.lengthSq() < .0001) {
        u.set(0, abs(t.y) < .8 ? 1 : 0, abs(t.y) < .8 ? 0 : 1)
        u.addScaledVector(t, -t.dot(u))
      }
      u.normalize()
      v.crossVectors(u, t)
      for (let i = 0; i < n; ++i) {
        const angle = TAU * i / n
        this.p.set(x, y, z).addScaledVector(u, rx * sin(angle)).addScaledVector(v, rz * cos(angle))
        this.vertex(this.p, colors?.[k] ?? c, bind, shade)
      }
      if (k) this.band(this.size - 2 * n, n)
    }
    this.ends(start, n)
  }

  /** A thin graphic, e.g. a stitched fabric patch. Clockwise or counterclockwise. */
  patch(j: Bind, c: Tint, polygon: V[], reverse = false) {
    const start = this.size
    for (const pt of polygon) this.vertex(this.p.set(...pt), c, j, 1)
    for (let i = 1; i + 1 < polygon.length; ++i) {
      if (reverse) this.indices.push(start, start + i + 1, start + i)
      else this.indices.push(start, start + i, start + i + 1)
    }
  }

  build() {
    const g = new T.BufferGeometry()
    if (this.face) neutralFaces.set(g, this.face)
    g.setAttribute('position', new T.Float32BufferAttribute(this.positions, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3))
    g.setAttribute('skinIndex', new T.Uint16BufferAttribute(this.joints, 4))
    g.setAttribute('skinWeight', new T.Float32BufferAttribute(this.weights, 4))
    g.setIndex(this.indices)
    g.computeVertexNormals()
    g.computeBoundingSphere()
    return g
  }
}
