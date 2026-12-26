import * as T from 'three'

// Units are metres. Local +Z is the nose, local +X is the driver's left.
export type V = [number, number, number]
export type Slice = [z: number, y: number, halfWidth: number, halfHeight: number, x?: number]
export const PI = Math.PI, TAU = 2 * PI
export const sides = [-1, 1] as const
export const black = 0x151a22, tire = 0x22252c, trim = 0x303846, dark = 0x10151c
export const chrome = 0xcbd4d9, alloy = 0x8492a1, cream = 0xf8f3de, amber = 0xff981f
export const white = 0xf5f7f7, red = 0xe3222b, glass = 0x405f75
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const shade = (c: number, f: number) => new T.Color(c).multiplyScalar(f).getHex()
const weights = new Map<number, T.Color>()
function color(c: number) {
  let value = weights.get(c)
  if (!value) weights.set(c, value = new T.Color(c))
  return value
}
const vector = new T.Vector3(), normal = new T.Vector3()
const up = new T.Vector3(0, 1, 0), q = new T.Quaternion(), angles = new T.Euler()
const cube = new T.BoxGeometry(), bevelCube = new T.BoxGeometry(1, 1, 1, 3, 3, 3)
const sphere = new T.SphereGeometry(1, 14, 9)
const cylinders = new Map<number, T.CylinderGeometry>()
const origin: V = [0, 0, 0]

/** One indexed mesh per material and moving part. All small fittings are baked in. */
export class Batch {
  private positions: number[] = []
  private normals: number[] = []
  private colors: number[] = []
  private indices: number[] = []
  private uvs: number[] = []
  get count() { return this.positions.length / 3 }

  private push(x: number, y: number, z: number, nx: number, ny: number, nz: number, c: number, value = 1) {
    const rgb = color(c)
    this.positions.push(x, y, z)
    this.normals.push(nx, ny, nz)
    this.colors.push(rgb.r * value, rgb.g * value, rgb.b * value)
  }

  private addIndices(g: T.BufferGeometry, offset: number) {
    const index = g.index
    if (index) {
      for (let i = 0; i < index.count; i++) this.indices.push(index.getX(i) + offset)
    } else {
      for (let i = 0; i < g.attributes.position.count; i++) this.indices.push(i + offset)
    }
  }

  merge(g: T.BufferGeometry, transform: T.Matrix4) {
    const { position: p, normal: n, color: c, uv } = g.attributes
    const start = this.count
    const nm = new T.Matrix3().getNormalMatrix(transform)
    for (let i = 0; i < p.count; i++) {
      vector.fromBufferAttribute(p, i).applyMatrix4(transform)
      normal.fromBufferAttribute(n, i).applyNormalMatrix(nm)
      this.positions.push(vector.x, vector.y, vector.z)
      this.normals.push(normal.x, normal.y, normal.z)
      this.colors.push(c.getX(i), c.getY(i), c.getZ(i))
      if (uv) this.uvs.push(uv.getX(i), uv.getY(i))
    }
    this.addIndices(g, start)
  }

  private form(g: T.BufferGeometry, pos: V, size: V, c: number, rotation: V | T.Quaternion, radius = 0) {
    const { position: p, normal: n } = g.attributes
    const start = this.count
    const rot = rotation instanceof T.Quaternion ? rotation : q.setFromEuler(angles.set(...rotation, 'XYZ'))
    for (let i = 0; i < p.count; i++) {
      vector.fromBufferAttribute(p, i)
      if (radius > 0) {
        // Map each 3x3 face grid to an inset box and a rounded outer normal.
        for (let axis = 0; axis < 3; axis++) {
          const v = vector.getComponent(axis)
          normal.setComponent(axis, Math.abs(v) > .4 ? Math.sign(v) : 0)
          vector.setComponent(axis, Math.sign(v) * (size[axis] / 2 - radius))
        }
        normal.normalize()
        vector.addScaledVector(normal, radius)
      } else {
        vector.set(vector.x * size[0], vector.y * size[1], vector.z * size[2])
        normal.set(n.getX(i) / size[0], n.getY(i) / size[1], n.getZ(i) / size[2]).normalize()
      }
      vector.applyQuaternion(rot)
      normal.applyQuaternion(rot)
      this.push(vector.x + pos[0], vector.y + pos[1], vector.z + pos[2], normal.x, normal.y, normal.z, c)
    }
    this.addIndices(g, start)
  }

  box(pos: V, size: V, c: number, round = 0, rot: V = origin) {
    this.form(round > 0 ? bevelCube : cube, pos, size, c, rot, Math.min(round, Math.min(...size) * .49))
  }

  oval(pos: V, radii: V, c: number, rot: V = origin) { this.form(sphere, pos, radii, c, rot) }

  rod(a: V, b: V, radius: number, c: number, n = 8, cap = true) {
    vector.set(b[0] - a[0], b[1] - a[1], b[2] - a[2])
    const length = vector.length()
    if (length < 1e-6) return
    const key = cap ? n : -n
    let cylinder = cylinders.get(key)
    if (!cylinder) cylinders.set(key, cylinder = new T.CylinderGeometry(1, 1, 1, n, 1, !cap))
    q.setFromUnitVectors(up, vector.normalize())
    this.form(cylinder, [(a[0] + b[0]) * .5, (a[1] + b[1]) * .5, (a[2] + b[2]) * .5], [radius, length, radius], c, q)
  }

  path(nodes: V[], radius: number, c: number, n = 6) {
    if (nodes.length < 2) return
    if (nodes.length === 2) {
      this.rod(nodes[0], nodes[1], radius, c, n, radius > .013)
      return
    }
    // Transport a shared cross-section down each bend, avoiding open seams
    // between adjacent tubes. This also removes duplicate rings at every joint.
    const line = nodes.map(p => new T.Vector3(...p))
    const closed = line[0].distanceToSquared(line[line.length - 1]) < 1e-9
    const tangents = line.map((p, i) => {
      const before = line[i - 1] ?? (closed ? line[line.length - 2] : p)
      const after = line[i + 1] ?? (closed ? line[1] : p)
      const a = p.clone().sub(before).normalize(), d = after.clone().sub(p).normalize()
      const t = a.add(d)
      return t.lengthSq() < 1e-10 ? d : t.normalize()
    })
    const first = tangents[0]
    const across = new T.Vector3().crossVectors(first, Math.abs(first.y) < .96 ? up : new T.Vector3(1, 0, 0)).normalize()
    const around = new T.Vector3()
    const rings = line.map((p, i) => {
      const t = tangents[i]
      if (i) across.applyQuaternion(q.setFromUnitVectors(tangents[i - 1], t))
      around.crossVectors(t, across).normalize()
      return Array.from({length: n}, (_, j): V => {
        const a = TAU * j / n
        return vector.copy(p).addScaledVector(across, radius * Math.cos(a)).addScaledVector(around, radius * Math.sin(a)).toArray()
      })
    })
    this.skin(rings, c, false, true)
    if (!closed && radius > .011) {
      for (const i of [0, line.length - 1]) {
        const start = this.count, t = tangents[i], s = i ? 1 : -1
        for (const p of rings[i]) this.push(...p, t.x * s, t.y * s, t.z * s, c)
        for (let j = 1; j < n - 1; j++) this.indices.push(start, start + j + (i ? 0 : 1), start + j + (i ? 1 : 0))
      }
    }
  }

  /** Adjacent rows form quads. Winding is across a row, then down a column. */
  skin(rows: V[][], c: number, flip = false, wrap = false, tones?: number[]) {
    const start = this.count, cols = rows[0].length
    for (let y = 0; y < rows.length; y++) {
      for (let x = 0; x < cols; x++) {
        const p = rows[y][x]
        this.push(...p, 0, 0, 0, c, tones?.[x])
      }
    }
    const add = (a: number, b: number, d: number) => {
      this.indices.push(a, b, d)
      const P = this.positions, N = this.normals
      const A = 3 * a, B = 3 * b, D = 3 * d
      const ux = P[B] - P[A], uy = P[B + 1] - P[A + 1], uz = P[B + 2] - P[A + 2]
      const vx = P[D] - P[A], vy = P[D + 1] - P[A + 1], vz = P[D + 2] - P[A + 2]
      normal.set(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx).normalize()
      for (const idx of [A, B, D]) {
        N[idx] += normal.x
        N[idx + 1] += normal.y
        N[idx + 2] += normal.z
      }
    }
    for (let row = 1; row < rows.length; row++) {
      for (let x = 0; x < cols - (wrap ? 0 : 1); x++) {
        const base = start + (row - 1) * cols
        const a = base + x, b = base + (x + 1) % cols
        if (flip) { add(a, a + cols, b); add(b, a + cols, b + cols) }
        else { add(a, b, a + cols); add(b, b + cols, a + cols) }
      }
    }
    for (let i = start * 3; i < this.normals.length; i += 3) {
      normal.fromArray(this.normals, i).normalize().toArray(this.normals, i)
    }
  }

  /** Closed smooth cross sections along Z. An exponent below one creates a squircle. */
  loft(slices: Slice[], c: number, exponent = .6, n = 16) {
    const power = (v: number) => Math.sign(v) * Math.pow(Math.abs(v), exponent)
    const rings = slices.map(([z, y, w, h, x = 0]) =>
      Array.from({ length: n }, (_, j): V => [x + w * power(Math.cos(j * TAU / n)), y + h * power(Math.sin(j * TAU / n)), z]))
    this.skin(rings, c, false, true)
    this.cap(rings[0], c, -1)
    this.cap(rings[rings.length - 1], c, 1)
  }

  cap(ring: V[], c: number, side: 1 | -1) {
    const base = this.count
    for (const p of ring) this.push(...p, 0, 0, side, c)
    for (let i = 1; i < ring.length - 1; i++) {
      if (side > 0) this.indices.push(base, base + i, base + i + 1)
      else this.indices.push(base, base + i + 1, base + i)
    }
  }

  ring(center: V, radius: number, thickness: number, c: number, axis: 'x' | 'y' | 'z' = 'x', n = 24, m = 6) {
    const rows: V[][] = []
    for (let i = 0; i <= n; i++) {
      const a = TAU * i / n
      const row: V[] = []
      for (let j = 0; j < m; j++) {
        const b = TAU * j / m, r = radius + Math.cos(b) * thickness
        const z = Math.sin(b) * thickness, x = Math.cos(a) * r, y = Math.sin(a) * r
        const [dx, dy, dz] = axis === 'x' ? [z, x, y] : axis === 'y' ? [y, z, x] : [x, y, z]
        row.push([center[0] + dx, center[1] + dy, center[2] + dz])
      }
      rows.push(row)
    }
    this.skin(rows, c, true, true)
  }

  /** A rolled section around the X axle, e.g. lipped rims and grooved tyre walls. */
  revolve(profile: [x: number, radius: number][], c: number, n = 32, start = 0, end = TAU) {
    const rows = profile.map(([x, r]) =>
      Array.from({ length: n + 1 }, (_, j): V => {
        const a = mix(start, end, j / n)
        return [x, r * Math.cos(a), r * Math.sin(a)]
      }))
    this.skin(rows, c)
  }

  label(id: number, pos: V, w: number, h: number, yaw = 0, pitch = 0, roll = 0) {
    const start = this.count
    q.setFromEuler(angles.set(pitch, yaw, roll, 'YXZ'))
    normal.set(0, 0, 1).applyQuaternion(q)
    const u = (id % 2) / 2, v = 1 - (Math.floor(id / 2) + 1) / 8
    for (const [x, y] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
      vector.set(w * (x - .5), h * (y - .5), 0).applyQuaternion(q)
      this.push(vector.x + pos[0], vector.y + pos[1], vector.z + pos[2], normal.x, normal.y, normal.z, white)
      this.uvs.push(u + .002 + .496 * x, v + .002 + .121 * y)
    }
    this.indices.push(start, start + 1, start + 2, start, start + 2, start + 3)
  }

  geometry() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.positions, 3))
    g.setAttribute('normal', new T.Float32BufferAttribute(this.normals, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3))
    if (this.uvs.length) g.setAttribute('uv', new T.Float32BufferAttribute(this.uvs, 2))
    g.setIndex(this.indices)
    g.computeBoundingBox()
    g.computeBoundingSphere()
    return g
  }
}

// All markings are fictional and share one texture. No photographs or remote fonts.
let decal: T.MeshStandardMaterial | undefined
function decalMaterial() {
  if (decal) return decal
  decal = new T.MeshStandardMaterial({ alphaTest: .42, roughness: .58 })
  if (typeof document === 'undefined') { decal.visible = false; return decal }
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1024
  const ctx = canvas.getContext('2d')
  if (!ctx) { decal.visible = false; return decal }
  function text(id: number, s: string, fg: string, bg: string, size = 77, narrow = false) {
    if (!ctx) return
    const x = (id % 2) * 512, y = Math.floor(id / 2) * 128
    if (bg) {
      ctx.fillStyle = bg
      ctx.fillRect(x, y, 512, 128)
      ctx.strokeStyle = fg
      ctx.lineWidth = 3
      ctx.strokeRect(x + 9, y + 9, 494, 110)
    }
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = (narrow ? 'italic 900 ' : 'bold ') + size + 'px "Arial", "Microsoft YaHei", sans-serif'
    ctx.fillStyle = fg
    ctx.fillText(s, x + 256, y + 70, 480)
  }
  text(0, '浙Ｕ·１８９７', '#fff', '#18499c')
  text(1, '玉泉  038', '#20363c', '#7ce5ae', 87)
  text(2, '校 园 接 驳 车', '#164b80', '', 89)
  text(3, '玉泉  ·  紫金港', '#ffd469', '#0c1c28', 76)
  text(4, '校 园 巡 查', '#fff', '#144c77', 88)
  text(5, '求是速递', '#123e68', '', 106, true)
  text(6, 'QIUSHI EXPRESS', '#fff', '', 75, true)
  text(7, 'Q S   /   0 1 1', '#194f91', '', 90)
  text(8, '同 学 借 过', '#ffe579', '#213249', 87)
  text(9, 'R  38', '#e8eff0', '', 102, true)
  text(10, 'Q S    1 8 9 7', '#fff', '', 84, true)
  text(11, '校内  005', '#172b3c', '#ffbd3d', 88)
  text(12, '小白 · 011', '#1f394f', '#f2f6f5', 82)
  text(13, '校 园 巡 查', '#ffdd72', '#0d2637', 86)
  text(14, '求是  012', '#223938', '#c3edb2', 83)
  text(15, '玉 泉', '#fff', '', 108)
  decal.map = new T.CanvasTexture(canvas)
  decal.map.colorSpace = T.SRGBColorSpace
  decal.map.anisotropy = 4
  return decal
}

const chassis = new T.MeshStandardMaterial({ vertexColors: true, roughness: .39, metalness: .17 })
const windows = new T.MeshStandardMaterial({
  vertexColors: true, roughness: .16, metalness: .15, transparent: true, opacity: .62, depthWrite: false, side: T.DoubleSide,
})
windows.forceSinglePass = true
function bulb(emissive: number, intensity: number) {
  return new T.MeshStandardMaterial({ vertexColors: true, roughness: .22, emissive, emissiveIntensity: intensity })
}
const lens = bulb(0, 0)
export const lampMaterials = {
  off: lens, front: bulb(0xfff4cb, 2.6), tail: bulb(0xef1007, .50), brake: bulb(0xff1304, 2.8),
  beacon: bulb(0xffa011, 2.9), beaconDim: bulb(0xff6504, .14),
}

/** Hierarchical moving parts with a shared set of paint, glass and lens materials. */
export class Rig {
  body = new Batch()
  window = new Batch()
  head = new Batch()
  tail = new Batch()
  beaconA = new Batch()
  beaconB = new Batch()
  decals = new Batch()
  root = new T.Group()
  private subs: Rig[] = []

  joint(name: string, p: V, factor = 1) {
    const part = new Rig()
    part.root.name = name
    part.root.position.set(...p)
    part.root.userData.factor = factor
    this.subs.push(part)
    return part
  }

  finish() {
    for (const part of this.subs) {
      if (part.root.name !== 'arch' && part.root.name !== 'mudguard') continue
      part.root.updateMatrix()
      this.body.merge(part.body.geometry(), part.root.matrix)
    }
    const attach = (batch: Batch, mat: T.Material, name: string, shadow = true) => {
      if (!batch.count) return
      const mesh = new T.Mesh(batch.geometry(), mat)
      mesh.name = name
      mesh.castShadow = mesh.receiveShadow = shadow
      this.root.add(mesh)
    }
    attach(this.body, chassis, 'body')
    attach(this.window, windows, 'glass', false)
    attach(this.head, lens, 'head', false)
    attach(this.tail, lens, 'tail', false)
    attach(this.beaconA, lampMaterials.beacon, 'amberA', false)
    attach(this.beaconB, lampMaterials.beaconDim, 'amberB', false)
    if (this.decals.count) attach(this.decals, decalMaterial(), 'decals', false)
    for (const child of this.subs) {
      if (child.root.name !== 'arch' && child.root.name !== 'mudguard') this.root.add(child.finish())
    }
    return this.root
  }
}

/** Parked variants fold all joints and non-illuminated lenses into a rigid shell. */
export function bakeParking(source: T.Group) {
  const rig = new Rig()
  source.updateMatrixWorld(true)
  source.traverse(obj => {
    if (!(obj instanceof T.Mesh)) return
    const batch = obj.name === 'decals' ? rig.decals : obj.name === 'glass' ? rig.window : rig.body
    batch.merge(obj.geometry, obj.matrixWorld)
  })
  if (source.name === 'bike' || source.name === 'scooter') {
    const z = source.name === 'bike' ? -.21 : -.319
    for (const s of sides) {
      rig.body.rod([s * .082, .264, z + .061], [s * .171, .014, z - .049], .012, trim, 6)
      rig.body.box([s * .171, .007, z - .049], [.043, .014, .063], black)
    }
  }
  return rig.finish()
}

// Cheap static occlusion for the undersides of roof rails, the seat seams and inner
// trim. Rasterise the original model once per silhouette. A change of paint can
// reuse exactly the same per-vertex visibility values, with no extra shader pass.
const ambient = new Map<string, Uint8Array>()
export function shadeFittings(model: T.Group) {
  const body = model.getObjectByName('body') as T.Mesh | undefined
  if (!body) return
  const geometry = body.geometry as T.BufferGeometry
  const { position, normal, color } = geometry.attributes
  let factors = ambient.get(model.name)
  if (!factors || factors.length !== position.count) {
    const bounds = geometry.boundingBox!
    const sx = bounds.max.x - bounds.min.x, sy = bounds.max.y - bounds.min.y, sz = bounds.max.z - bounds.min.z
    const k = 90 / Math.max(sx, sy, sz)
    const nx = Math.ceil(sx * k) + 14, ny = Math.ceil(sy * k) + 14, nz = Math.ceil(sz * k) + 14
    const plane = nx * ny
    const voxels = new Uint8Array(plane * nz)
    const points = new Float32Array(3 * position.count)
    for (let i = 0, j = 0; i < position.count; i++, j += 3) {
      points[j] = 7 + (position.getX(i) - bounds.min.x) * k
      points[j + 1] = 7 + (position.getY(i) - bounds.min.y) * k
      points[j + 2] = 7 + (position.getZ(i) - bounds.min.z) * k
    }
    const indices = geometry.index!.array
    for (let j = 0; j < indices.length; j += 3) {
      const a = 3 * indices[j], b = 3 * indices[j + 1], c = 3 * indices[j + 2]
      const x = points[a], y = points[a + 1], z = points[a + 2]
      const ux = points[b] - x, uy = points[b + 1] - y, uz = points[b + 2] - z
      const vx = points[c] - x, vy = points[c + 1] - y, vz = points[c + 2] - z
      const n = Math.max(1, Math.ceil(1.37 * Math.max(Math.abs(ux), Math.abs(uy), Math.abs(uz), Math.abs(vx), Math.abs(vy), Math.abs(vz))))
      for (let i = 0; i <= n; i++) for (let l = 0; l <= n - i; l++) {
        const px = (x + (i * ux + l * vx) / n) | 0
        const py = (y + (i * uy + l * vy) / n) | 0
        const pz = (z + (i * uz + l * vz) / n) | 0
        voxels[px + nx * py + plane * pz] = 1
      }
    }
    const occupied = (x: number, y: number, z: number) => voxels[(x | 0) + nx * (y | 0) + plane * (z | 0)]
    factors = new Uint8Array(position.count)
    const n = new T.Vector3(), tangent = new T.Vector3(), other = new T.Vector3(), axis = new T.Vector3(1, 0, 0)
    for (let i = 0, j = 0; i < position.count; i++, j += 3) {
      n.fromBufferAttribute(normal, i)
      tangent.crossVectors(n, Math.abs(n.y) > .87 ? axis : up).normalize()
      other.crossVectors(n, tangent)
      const x = points[j], y = points[j + 1], z = points[j + 2]
      let occluded = 0
      for (let d = 0; d < 5; d++) {
        const u = d === 0 ? 1 : d === 1 ? -1 : 0
        const v = d === 2 ? 1 : d === 3 ? -1 : 0
        const dx = n.x + u * tangent.x + v * other.x
        const dy = n.y + u * tangent.y + v * other.y
        const dz = n.z + u * tangent.z + v * other.z
        if (occupied(x + 1.57 * dx, y + 1.57 * dy, z + 1.57 * dz)) occluded += 1
        else if (occupied(x + 2.57 * dx, y + 2.57 * dy, z + 2.57 * dz)) occluded += .66
        else if (occupied(x + 3.82 * dx, y + 3.82 * dy, z + 3.82 * dz)) occluded += .35
      }
      factors[i] = Math.round(255 * (1 - .089 * occluded))
    }
    ambient.set(model.name, factors)
  }
  for (let i = 0; i < color.count; i++) {
    const ao = factors[i] / 255
    color.setXYZ(i, color.getX(i) * ao, color.getY(i) * ao, color.getZ(i) * ao)
  }
}
