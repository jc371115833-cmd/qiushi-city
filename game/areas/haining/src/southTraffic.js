import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { southGate } from './southGate.js'

// The long boulevard's bounding sphere contains the campus. Instead test
// the most southerly ray of the current camera, leaving room for shadows
// from the bridge railing, lamps and distant buildings at low sun angles.
export function seesSouth(camera, sun, metres) {
  const { position, target } = sun
  const slope = Math.max(0, position.z - target.position.z) / Math.max(0.01, position.y - target.position.y)
  const north = Math.min(566 - slope, 572 - 3.7 * slope, 590 - 4.4 * slope, 669 - 34 * slope)
  if (camera.position.z >= north * metres || camera.view?.enabled) return true
  camera.updateWorldMatrix(true, false)
  const m = camera.matrixWorld.elements, p = camera.projectionMatrix.elements
  return -m[10] + Math.abs(m[2] / p[0]) + Math.abs(m[6] / p[5]) >= 0
}

// Single instanced silhouette at least 60 metres from any walkable point.
// No driver, collision, audible engine or registration in the campus fleet.
function silhouette() {
  const parts = []
  function box(x, y, z, length, height, width, tint, taper = 1) {
    const shape = new T.BoxGeometry(length, height, width)
    const p = shape.attributes.position, colour = new T.Color(tint)
    const colors = new Float32Array(p.count * 3)
    for (let i = 0; i < p.count; i++) {
      if (p.getY(i) > 0) p.setX(i, p.getX(i) * taper)
      colour.toArray(colors, i * 3)
    }
    shape.setAttribute('color', new T.BufferAttribute(colors, 3))
    shape.computeVertexNormals()
    parts.push(shape.translate(x, y, z))
  }
  box(0, 0.03, 0, 2.1, 0.04, 0.84, 0x272b30)
  box(0, 0.31, 0, 2.25, 0.37, 0.91, 0xfdfdfd, 0.94)
  box(-0.1, 0.59, 0, 1.52, 0.27, 0.83, 0x425468, 0.62)
  box(-0.1, 0.74, 0, 0.96, 0.045, 0.84, 0xfdfdfd)
  for (const s of [-1, 1]) {
    box(s * 0.73, 0.15, 0, 0.3, 0.28, 0.94, 0x272c34)
    box(1.05, 0.395, 0.39 * s, 0.17, 0.09, 0.15, 0xfff9cd)
    box(-1.05, 0.395, 0.39 * s, 0.17, 0.12, 0.15, 0xff4234)
  }
  return mergeGeometries(parts)
}

export function passingCars(group, material) {
  const paint = [0xafcacf, 0xfef9ed, 0x6b8794, 0xb24a3e, 0x414a5a, 0xe2dcca, 0x506378, 0xe7ddc8]
  const mesh = new T.InstancedMesh(silhouette(), material, paint.length)
  const shift = [-41, -29, 17, 26, 132, 203, 378, 415]
  const matrix = new T.Matrix4()
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  // Cover the whole loop, not just the vehicles in the very first frame.
  mesh.boundingSphere = new T.Sphere(new T.Vector3(southGate.x, 0, 600), 363)
  paint.forEach((tint, i) => mesh.setColorAt(i, new T.Color(tint)))
  group.add(mesh)
  return time => {
    for (let i = 0; i < paint.length; i++) {
      const s = i % 2 ? 1 : -1
      const x = (shift[i] + 360 + time * (5.1 + 0.42 * s)) % 720 - 360
      matrix.makeScale(s * (i % 3 ? 1 : 1.11), i % 3 ? 1 : 1.21, s)
      matrix.setPosition(southGate.x + s * x, 0.06, 600 + s * 3.84)
      mesh.setMatrixAt(i, matrix)
    }
    mesh.instanceMatrix.needsUpdate = true
  }
}
