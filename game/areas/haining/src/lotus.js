import * as T from 'three'

// The flowers are based on the university's June 2025 report. These
// pockets are chosen for the playable shoreline, not a survey of the beds.
const pockets = [
  [242.9, 338.8, 2.2, 4.3], [245.3, 329.5, 2.4, 3.5],
  [282.6, 380.8, 3.9, 1.45], [293.5, 380.5, 4.3, 1.7],
  [332.7, 376.5, 3.7, 1.5], [367.4, 326.6, 2.3, 4.4],
]

export function lotusBeds() {
  return pockets.map(([x, z, w, l], row) => Array.from({ length: 48 }, (_, i) => {
    const a = i * 2.39996 + row, r = Math.sqrt((i + 0.5) / 48)
    return {
      x: x + Math.cos(a) * w * r, z: z + Math.sin(a) * l * r,
      radius: 0.174 + 0.065 * Math.cos(7 * a), angle: a,
      height: 0.11 + 0.09 * Math.sin(4 * a),
      flower: i % 8 === 1, bud: i % 8 === 5,
    }
  }))
}

export function painted() {
  const positions = [], colors = []
  const color = new T.Color()
  return {
    triangle(a, b, c, tint, tip = tint) {
      positions.push(...a, ...b, ...c)
      color.setHex(tint)
      colors.push(color.r, color.g, color.b, color.r, color.g, color.b)
      color.setHex(tip)
      colors.push(color.r, color.g, color.b)
    },
    geometry() {
      const geometry = new T.BufferGeometry()
      geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
      geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
      geometry.computeVertexNormals()
      geometry.computeBoundingSphere()
      return geometry
    },
  }
}

const polar = (x, y, z, a, r) => [x + Math.cos(a) * r, y, z + Math.sin(a) * r]

// Two offset whorls. The inner fold rises above the open, wider petals.
function bloom(batch, x, y, z, radius, bud, paper = false) {
  for (let row = 0; row < (bud ? 1 : 2); row++) {
    const count = row ? 6 : 9
    const reach = radius * (bud ? 0.32 : row ? 0.71 : 1)
    const h = radius * (bud ? 1.25 : row ? 1.09 : 0.62)
    const top = paper ? (row ? 0xffffff : 0xffdab4) : bud ? 0xa63255 : row ? 0xffbcca : 0xe0658b
    const base = paper ? 0xfffbde : 0xfff2e6
    for (let i = 0; i < count; i++) {
      const a = 2 * Math.PI * (i + row * 0.41) / count
      const flank = (side) => polar(x, y + h * 0.32, z, a + side * 0.36, reach * 0.78)
      const middle = polar(x, y + h * 0.28, z, a, reach * 0.62)
      const tip = polar(x, y + h, z, a, bud ? reach * 0.34 : reach)
      for (const side of [-1, 1]) {
        batch.triangle([x, y, z], middle, flank(side), base, top)
        batch.triangle(middle, flank(side), tip, base, top)
      }
    }
  }
  if (!bud) {
    const center = y + radius * 0.53
    for (let i = 0; i < 9; i++) {
      const end = (k) => polar(x, center, z, k * 2 * Math.PI / 9, radius * 0.22)
      batch.triangle(end(i), end(i + 1), [x, center + radius * 0.08, z], 0xffca43, 0xffee82)
    }
  }
}

export function paperLotus() {
  const paper = painted()
  bloom(paper, 0, 0, 0, 0.68, false, true)
  return paper.geometry()
}

function bedGeometry(plants) {
  const bed = painted()
  for (const { x, z, radius, angle, height, flower, bud } of plants) {
    const edge = (k) => {
      const a = angle + k * Math.PI / 7
      const h = height + 0.046 + 0.042 * Math.sin(3 * a)
      return polar(x, h, z, a, radius * (1 + 0.08 * Math.cos(5 * a)))
    }
    for (let i = 0; i < 14; i++) {
      const a = edge(i), b = edge(i + 1)
      bed.triangle(a, b, [x, height, z], i % 2 ? 0x568c46 : 0x63934b, 0x97aa58)
      // The central stem ends at the dimple and the veins fan out from it.
      if (i % 2 === 0) {
        const c = [x, height + 0.005, z]
        bed.triangle(c, [a[0], a[1] + 0.003, a[2]], [a[0] + (b[0] - a[0]) * 0.12, a[1] + 0.006, a[2]], 0x98b260)
      }
    }
    bed.triangle([x - 0.013, 0, z], [x + 0.013, 0, z], [x, height, z], 0x446e32)
    bed.triangle([x, 0, z - 0.013], [x, 0, z + 0.013], [x, height, z], 0x446e32)
    if (flower || bud) {
      const cy = height + (flower ? 0.27 : 0.36)
      const cx = x + 0.06 * Math.sin(angle)
      for (const sign of [-1, 1]) {
        bed.triangle([x + sign * 0.015, 0, z], [x, 0, z + 0.012], [cx, cy, z], 0x426a31)
      }
      bloom(bed, cx, cy - 0.016, z, 0.127, bud)
    }
  }
  return bed.geometry()
}

export function plantLotus(parent, mobile) {
  const leaf = new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true })
  const beds = lotusBeds().map((plants) => {
    const mesh = new T.Mesh(bedGeometry(plants), leaf)
    mesh.receiveShadow = true
    parent.add(mesh)
    return mesh
  })
  return (eye) => {
    for (const bed of beds) {
      const bounds = bed.geometry.boundingSphere
      bed.visible = eye.distanceTo(bounds.center) - bounds.radius < (mobile ? 34 : 65)
    }
  }
}
