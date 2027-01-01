// Build-time only. Keep the six outfits as independent GLBs without a
// runtime procedural dependency. All shapes are drawn in metres, +Z forward.
import { BufferGeometry, CatmullRomCurve3, Color, Float32BufferAttribute, Vector3 } from 'three'

export const tau = 2 * Math.PI
export const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z)
export const mix = (a, b, k) => new Color(a).lerp(new Color(b), k)
export const lerp = (a, b, k) => a + (b - a) * k
export const clamp = x => Math.max(0, Math.min(1, x))
export const smooth = k => clamp(k) ** 2 * (3 - 2 * clamp(k))
export const weight = (a, b, k) => k <= 0 ? a : k >= 1 ? b : [[a, 1 - k], [b, k]]
const use = (fn, ...args) => typeof fn === 'function' ? fn(...args) : fn
const { sin, cos } = Math

// A shared surface connects neighbouring rings without splitting seams.
// Coordinates and binding are continuous across the shoulder, elbow and knee.
export function surface() {
  const positions = [], colors = [], bones = [], indices = []
  const blink = [[], []]
  let animated = false, transform
  function space(map) { transform = map }
  function patch(columns, rows, vertex, wrap = true, reverse = false) {
    const base = bones.length
    const width = wrap ? columns : columns + 1
    for (let j = 0; j <= rows; j++) {
      for (let i = 0; i < width; i++) {
        const [p, tint, joint, lid] = vertex(i / columns, j / rows, i, j)
        const point = transform ? transform(p.x, p.y, p.z) : p
        positions.push(point.x, point.y, point.z)
        const color = new Color(tint)
        colors.push(color.r, color.g, color.b, 1)
        bones.push(joint)
        if (lid) animated = true
        for (let side = 0; side < 2; side++) {
          if (lid?.side === side) blink[side].push(lid.delta.x, lid.delta.y, lid.delta.z)
          else blink[side].push(0, 0, 0)
        }
        if (!j || i === columns) continue
        const a = base + width * (j - 1) + i, b = a + (i + 1 === width ? 1 - width : 1)
        if (reverse) indices.push(a, a + width, b, b, a + width, b + width)
        else indices.push(a, b, a + width, b, b + width, a + width)
      }
    }
  }

  // Horizontal cross-sections from bottom to top. Custom relief is used
  // for hair ridges, stitched hems, folded fabric and the facial profile.
  function loft(rings, tint, joint, n = 24, relief) {
    patch(n, rings.length - 1, (u, v, i, j) => {
      const [y, w, d, z = 0, x = 0] = rings[j]
      const a = u * tau
      const p = V(x + w * sin(a), y, z + d * cos(a))
      if (relief) relief(p, a, j)
      return [p, use(tint, p, a, j), use(joint, p, a, j)]
    })
  }

  function oval(center, radii, tint, joint, n = 12, m = 8, tilt = 0) {
    const [x, y, z] = center, [w, h, d] = radii
    patch(n, m, (u, v) => {
      const a = tau * u, b = (v - .5) * Math.PI
      const dx = w * cos(b) * sin(a), dy = h * sin(b)
      const p = V(x + dx * cos(tilt) - dy * sin(tilt), y + dx * sin(tilt) + dy * cos(tilt), z + d * cos(b) * cos(a))
      return [p, use(tint, p, u, v), use(joint, p, u, v)]
    })
  }

  // An elliptical sweep with an explicit facing, so that wide ribbons
  // follow a curve without twisting across inflections. The optional fourth
  // and fifth coordinates are per-knot half width and half thickness.
  function strand(path, width, tint, joint, options = {}) {
    const { sides = 7, steps = (path.length - 1) * 2, front = [0, 0, 1] } = options
    const curve = new CatmullRomCurve3(path.map(([x, y, z]) => V(x, y, z)))
    let center, right, normal, w, d
    patch(sides, steps, (u, v, i) => {
      if (!i) {
        center = curve.getPoint(v)
        const tangent = curve.getTangent(v)
        const outward = V(...use(front, center, v))
        right = V().crossVectors(tangent, outward)
        if (right.lengthSq() < 1e-7) right.crossVectors(tangent, V(1, 0, 0))
        if (right.lengthSq() < 1e-7) right.crossVectors(tangent, V(0, 1, 0))
        right.normalize()
        normal = V().crossVectors(right, tangent).normalize()
        const t = v * (path.length - 1), k = Math.min(path.length - 2, Math.floor(t))
        const a = path[k], b = path[k + 1]
        w = lerp(a[3] ?? width, b[3] ?? width, t - k)
        d = lerp(a[4] ?? a[3] ?? width, b[4] ?? b[3] ?? width, t - k)
      }
      const a = u * tau
      const p = center.clone().addScaledVector(right, w * sin(a)).addScaledVector(normal, d * cos(a))
      return [p, use(tint, p, u, v), use(joint, p, u, v)]
    })
  }

  function finish() {
    // Poles and irises clipped by the eyelids can collapse a strip to
    // the same point. Drop those triangles before computing normals and
    // compact every vertex channel together, including the blink deltas.
    const p = new Float32Array(positions), a = V(), b = V(), c = V()
    const kept = [], remap = new Int32Array(bones.length).fill(-1)
    for (let i = 0; i < indices.length; i += 3) {
      a.fromArray(p, 3 * indices[i])
      b.fromArray(p, 3 * indices[i + 1]).sub(a)
      c.fromArray(p, 3 * indices[i + 2]).sub(a)
      if (b.cross(c).lengthSq() < 1e-26) continue
      for (let j = i; j < i + 3; j++) {
        kept.push(indices[j])
        remap[indices[j]] = 0
      }
    }
    // Keep the source vertex order independent of triangle winding.
    let next = 0
    for (let i = 0; i < bones.length; i++) if (remap[i] >= 0) remap[i] = next++
    const compact = (data, stride) => data.filter((_, i) => remap[Math.floor(i / stride)] >= 0)
    const geo = new BufferGeometry()
    geo.setAttribute('position', new Float32BufferAttribute(compact(positions, 3), 3))
    geo.setIndex(kept.map(i => remap[i]))
    geo.computeVertexNormals()
    geo.computeBoundingBox()
    return { geo, colors: compact(colors, 4), bones: compact(bones, 1),
      blink: animated ? blink.map(values => compact(values, 3)) : undefined }
  }
  return { patch, loft, oval, strand, space, finish }
}
