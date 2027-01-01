import * as T from 'three'

// Four folds meet at the nose, with two ochre paper tips and a dark keel.
// All faces travel in one draw call. Both kinds of throw share this shape.
export function foldedGlider() {
  const nose = [0, .04, -.54], keel = [0, -.09, .34]
  const vertices = [], colors = []
  function face(a, b, c, tint) {
    vertices.push(...a, ...b, ...c)
    const color = new T.Color(tint).toArray()
    colors.push(...color, ...color, ...color)
  }
  for (const side of [-1, 1]) {
    const fold = [side * .064, .02, .32], tip = [side * .42, .085, .39]
    const edge = [side * .31, .065, .37]
    face(nose, fold, edge, side === 1 ? 0xffedb6 : 0xfff5d4)
    face(nose, edge, tip, 0xffb51a)
    face(nose, keel, fold, 0xd79b27)
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geometry.computeVertexNormals()
  const plane = new T.Mesh(geometry, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }))
  plane.name = '纸飞机'
  plane.visible = false
  return plane
}

// A shallow lob between shoulder heights. A small bank and opposite lateral
// bends make outgoing and incoming flights distinct, even in first person.
export function rallyPlane(scene) {
  const plane = foldedGlider()
  plane.name = '同学的回传'
  // Evaluate the last stretch of the same arc instead of retaining one
  // position per frame. The tapered tail is equally long at 20 and 144 Hz.
  const n = 14, positions = new T.BufferAttribute(new Float32Array(6 * n), 3)
  positions.setUsage(T.DynamicDrawUsage)
  const geometry = new T.BufferGeometry(), colors = [], indices = []
  for (let i = 0; i < n; i++) {
    const fade = 1 - i / (n - 1), k = 2 * i
    colors.push(1, .83, .35, fade, 1, .52, .02, fade)
    if (i) indices.push(k - 2, k - 1, k, k, k - 1, k + 1)
  }
  geometry.setIndex(indices)
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 4))
  geometry.setAttribute('position', positions)
  const trail = new T.Mesh(geometry, new T.MeshBasicMaterial({
    vertexColors: true, side: T.DoubleSide, transparent: true, opacity: .86, depthWrite: false, toneMapped: false,
  }))
  trail.frustumCulled = false
  trail.visible = false
  scene.add(plane, trail)
  const point = new T.Vector3()
  return (rally, player) => {
    const { stage, progress: t, ready } = rally
    plane.visible = rally.playing
    if (!plane.visible) {
      trail.visible = false
      return
    }
    const other = rally.partner.position
    const dx = other.x - player.x, dz = other.z - player.z
    const yaw = Math.atan2(dx, -dz), length = Math.max(.4, Math.hypot(dx, dz))
    const returning = stage === 'back' || stage === 'caught'
    const turn = stage === 'turn' ? t : Number(returning)
    const at = stage === 'out' ? t : stage === 'turn' ? 1 :
      stage === 'caught' ? (1 - rally.catchAt) * (1 - t) : 1 - t
    const lift = Math.min(.82, length * .19)
    const sideX = Math.cos(yaw), sideZ = Math.sin(yaw)
    function arc(p) {
      const rise = Math.sin(p * Math.PI)
      // Return outside the player's shoulder rather than behind their head.
      const lateral = .36 + rise * (returning ? Math.min(.57, length * .16) : -.58)
      return point.set(
        player.x + dx * p + lateral * sideX,
        player.y + 1.42 + (other.y - player.y) * p + lift * rise,
        player.z + dz * p + lateral * sideZ,
      )
    }
    plane.position.copy(arc(at))
    const bank = Math.sin(at * Math.PI) * (returning ? -1 : 1)
    const pitch = Math.atan2(lift * Math.PI * Math.cos(at * Math.PI), length)
    plane.rotation.set(pitch * (1 - 2 * turn), -yaw - turn * Math.PI, -.46 * bank, 'YXZ')
    plane.scale.setScalar(Math.min(.78, length * .38))
    plane.material.emissive.setHex(ready ? 0xffac28 : 0x6b4110)
    trail.visible = stage === 'out' || stage === 'back'
    if (trail.visible) {
      for (let j = 0; j < n; j++) {
        const along = j / (n - 1), u = Math.max(0, t - along * .4)
        const { x, y, z } = arc(returning ? 1 - u : u)
        const w = .038 * (1 - along)
        positions.setXYZ(2 * j, x + sideX * w, y + w, z + sideZ * w)
        positions.setXYZ(2 * j + 1, x - sideX * w, y - w, z - sideZ * w)
      }
      positions.needsUpdate = true
    }
  }
}
