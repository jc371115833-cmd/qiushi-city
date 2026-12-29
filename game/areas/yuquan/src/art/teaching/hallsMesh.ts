import * as T from 'three'
import { Cell, tileSize, uvLeft, uvBottom } from './hallsAtlas'

export type XZ = [number, number]
export type XYZ = [number, number, number]
export type Quality = 0 | 1 | 2
export const white = 0xffffff
export const sandstone = 0xdbd1bf
export const granite = 0xb6b2a7
export const coping = 0xd1caba
export const dark = 0x48494a
const tint = new T.Color()
const a = new T.Vector3(), b = new T.Vector3(), normal = new T.Vector3()

/** A single static indexed mesh per LOD. Points are in world metres until packed. */
export class HallMesh {
  pos: number[] = []
  uv: number[] = []
  normals: number[] = []
  rgb: number[] = []
  idx: number[] = []
  private fired: number[] = []
  private limestone: number[] = []
  constructor(public no: number, public detail: Quality) {}
  get near() { return this.detail === 2 }
  get mid() { return this.detail > 0 }

  quad(p: XYZ, q: XYZ, r: XYZ, s: XYZ | null, color: number, slot: number = Cell.smooth, baseShade = 1, topShade = 1, apexU = .5) {
    const i = this.pos.length / 3
    // Crop one complete roll of tile on each side. At grazing angles the
    // roof uses coarser mip levels where adjoining light stone would bleed.
    const inset = slot === Cell.smooth ? .42 : slot === Cell.barrel ? 1 / 12 : .003
    const u = uvLeft(slot) + inset * tileSize, v = uvBottom(slot) + inset * tileSize
    const range = (1 - inset * 2) * tileSize
    this.pos.push(p[0], p[1], p[2], q[0], q[1], q[2], r[0], r[1], r[2])
    this.uv.push(u, v, u + range, v, u + (s ? range : range * apexU), v + range)
    // Project the masonry in metres so adjacent bays share the same bed
    // joints. Keep the original distant atlas and all its lit window cells.
    const brick = this.mid && (slot === Cell.brick || slot === Cell.paleBrick)
    const stone = this.mid && (slot === Cell.stone || slot === Cell.stoneBase)
    const indices = brick ? this.fired : stone ? this.limestone : this.idx
    indices.push(i, i + 1, i + 2)
    if (s) {
      this.pos.push(s[0], s[1], s[2])
      this.uv.push(u, v + range)
      indices.push(i, i + 2, i + 3)
    }
    a.set(q[0] - p[0], q[1] - p[1], q[2] - p[2])
    b.set(r[0] - p[0], r[1] - p[1], r[2] - p[2])
    normal.crossVectors(a, b).normalize()
    if (brick || stone) {
      const metres = brick ? 2.56 : slot === Cell.stoneBase ? 2.39 : 4.12
      for (let k = i; k < this.pos.length / 3; k++) {
        this.uv[k * 2] = (this.pos[k * 3] * normal.z - this.pos[k * 3 + 2] * normal.x) / metres
        this.uv[k * 2 + 1] = this.pos[k * 3 + 1] / metres
      }
    }
    tint.setHex(color)
    if (brick && slot === Cell.paleBrick) tint.multiplyScalar(1.23)
    for (let k = 0; k < (s ? 4 : 3); k++) {
      const v = k < 2 ? baseShade : topShade
      this.normals.push(normal.x, normal.y, normal.z)
      this.rgb.push(Math.min(255, Math.round(tint.r * v * 255)), Math.min(255, Math.round(tint.g * v * 255)), Math.min(255, Math.round(tint.b * v * 255)))
    }
  }
  roof(corners: XZ[], y: number, color: number) {
    const triangles = T.ShapeUtils.triangulateShape(corners.map(p => new T.Vector2(...p)), [])
    const v = (i: number): XYZ => [corners[i][0], y, corners[i][1]]
    for (const [i, j, k] of triangles) this.quad(v(i), v(k), v(j), null, color)
  }
  /** A short tapered or straight member in arbitrary space. */
  beam(p: XYZ, q: XYZ, width: number, color: number, sides = 6, endWidth = width) {
    const p0 = new T.Vector3(...p), q0 = new T.Vector3(...q)
    const dir = q0.clone().sub(p0).normalize()
    const ref = Math.abs(dir.y) > .95 ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 1, 0)
    const u = ref.cross(dir).normalize(), v = dir.clone().cross(u)
    const ring = (o: T.Vector3, radius: number, k: number): XYZ => {
      const angle = Math.PI * 2 * k / sides
      return o.clone().addScaledVector(u, radius * Math.cos(angle)).addScaledVector(v, radius * Math.sin(angle)).toArray()
    }
    for (let k = 0; k < sides; k++) {
      this.quad(ring(p0, width, k), ring(p0, width, k + 1), ring(q0, endWidth, k + 1), ring(q0, endWidth, k), color)
    }
  }
  finish(x: number, z: number) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3))
    g.setAttribute('normal', new T.Float32BufferAttribute(this.normals, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2))
    g.setAttribute('color', new T.Uint8BufferAttribute(this.rgb, 3, true))
    if (this.mid) {
      g.setIndex(this.idx.concat(this.fired, this.limestone))
      g.addGroup(0, this.idx.length, 0)
      if (this.fired.length) g.addGroup(this.idx.length, this.fired.length, 1)
      if (this.limestone.length) g.addGroup(this.idx.length + this.fired.length, this.limestone.length, 2)
    } else g.setIndex(this.idx)
    g.translate(-x, 0, -z)
    g.computeBoundingSphere(); g.computeBoundingBox()
    return g
  }
}

/** Local façade coordinates, u to the viewer's right and d toward the viewer. */
export class Plane {
  open = false
  constructor(public m: HallMesh, public x: number, public z: number, public sin: number, public cos: number) {}
  p(u: number, y: number, d: number): XYZ { return [this.x + this.cos * u + this.sin * d, y, this.z - this.sin * u + this.cos * d] }
  at(u: number, d = 0) {
    const [x, , z] = this.p(u, 0, d)
    return new Plane(this.m, x, z, this.sin, this.cos)
  }
  face(u: number, y: number, d: number, width: number, height: number, color: number, slot: number = Cell.smooth, bot = 1, top = 1) {
    const l = u - width / 2, r = u + width / 2, b = y - height / 2, t = y + height / 2
    // Cut only the front cladding, including the recessed timber backing.
    // The two leaves are parked inside the vestibule, leaving 2.56 m clear.
    if (this.open && d < .18 && b < 3.8239 && l < 1.2799 && r > -1.2799 && t > .48) {
      if (l < -1.28) this.face((l - 1.28) / 2, y, d, -1.28 - l, height, color, slot, bot, top)
      if (r > 1.28) this.face((r + 1.28) / 2, y, d, r - 1.28, height, color, slot, bot, top)
      const a = Math.max(l, -1.28), z = Math.min(r, 1.28)
      if (t > 3.824) this.face((a + z) / 2, (3.824 + t) / 2, d, z - a, t - 3.824, color, slot, bot, top)
      return
    }
    this.m.quad(this.p(l, b, d), this.p(r, b, d), this.p(r, t, d), this.p(l, t, d), color, slot, bot, top)
  }
  horizontal(u: number, y: number, d: number, w: number, depth: number, col: number, slot: number = Cell.smooth) {
    const l = u - w * .5, r = u + w * .5, f = d + depth * .5, b = d - depth * .5
    this.m.quad(this.p(l, y, f), this.p(r, y, f), this.p(r, y, b), this.p(l, y, b), col, slot)
  }
  /** Extend a trim or lintel from the wall, omitting the buried face. */
  slab(u: number, y: number, d: number, w: number, h: number, depth: number, col: number, slot: number = Cell.smooth, back = false) {
    const l = u - w / 2, r = u + w / 2, b = y - h / 2, t = y + h / 2, f = d + depth / 2, k = d - depth / 2
    const lb = this.p(l, b, f), rb = this.p(r, b, f), rt = this.p(r, t, f), lt = this.p(l, t, f)
    const klb = this.p(l, b, k), krb = this.p(r, b, k), krt = this.p(r, t, k), klt = this.p(l, t, k)
    this.m.quad(lb, rb, rt, lt, col, slot)
    this.m.quad(lt, rt, krt, klt, col)
    this.m.quad(klb, krb, rb, lb, col, Cell.smooth, .49, .77)
    this.m.quad(klb, lb, lt, klt, col, Cell.smooth, .75, .86)
    this.m.quad(rb, krb, krt, rt, col, Cell.smooth, .86, .75)
    if (back) this.m.quad(krb, klb, klt, krt, col)
  }
  /** Texture repetition is cut on metre boundaries to avoid atlas bleed. */
  tiled(u: number, y: number, d: number, w: number, h: number, col: number, slot: number, sx: number, sy: number, shade = 1, top = 1) {
    const nx = Math.max(1, Math.round(w / sx)), ny = Math.max(1, Math.round(h / sy))
    const dx = w / nx, dy = h / ny
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      const yy = y - .5 * h + (j + .5) * dy
      this.face(u - .5 * w + (i + .5) * dx, yy, d, dx, dy, col, slot, j === 0 ? shade : 1, j === ny - 1 ? top : 1)
    }
  }
  cylinder(u: number, low: number, high: number, d: number, radius: number, col: number, n = 10, topRadius = radius) {
    this.m.beam(this.p(u, low, d), this.p(u, high, d), radius, col, n, topRadius)
  }
}
