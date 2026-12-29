import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { PI } from './kit.js'
export function inside(x, z, points) {
  let yes = false
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [a, b] = points[i],
      [c, d] = points[j]
    if (b > z != d > z && x < ((c - a) * (z - b)) / (d - b) + a) yes = !yes
  }
  return yes
}
// Retain the actual walking surfaces in small horizontal cells.
export function makeSurfaceIndex(terrainHeight = () => 0) {
  const cells = new Map()
  const cell = (n) => Math.floor(n / 12)
  function add(geometry) {
    const vertices = geometry.attributes.position,
      ids = geometry.index
    const vertex = (i) => new T.Vector3().fromBufferAttribute(vertices, ids ? ids.getX(i) : i)
    const count = ids ? ids.count : vertices.count
    for (let i = 0; i < count; i += 3) {
      const a = vertex(i),
        b = vertex(i + 1),
        c = vertex(i + 2)
      const ab = b.sub(a),
        ac = c.sub(a)
      const determinant = ab.x * ac.z - ab.z * ac.x
      if (Math.abs(determinant) < 1e-8) continue
      const t = { a, ab, ac, determinant }
      const lowX = cell(a.x + Math.min(0, ab.x, ac.x)),
        highX = cell(a.x + Math.max(0, ab.x, ac.x))
      const lowZ = cell(a.z + Math.min(0, ab.z, ac.z)),
        highZ = cell(a.z + Math.max(0, ab.z, ac.z))
      for (let i = lowX; i <= highX; i++)
        for (let j = lowZ; j <= highZ; j++) {
          const hash = i * 1024 + j
          if (!cells.has(hash)) cells.set(hash, [])
          cells.get(hash).push(t)
        }
    }
  }
  function height(x, z, altitude = 0) {
    const terrain = terrainHeight(x, z, altitude)
    if (terrain < 0) return terrain
    let y = Math.max(-0.008, terrain - 0.01)
    const bucket = cells.get(cell(x) * 1024 + cell(z))
    if (!bucket) return y
    for (const { a, ab, ac, determinant } of bucket) {
      const u = ((x - a.x) * ac.z - (z - a.z) * ac.x) / determinant
      const v = (ab.x * (z - a.z) - ab.z * (x - a.x)) / determinant
      if (u >= -1e-6 && v >= -1e-6 && u + v <= 1.000001) y = Math.max(y, a.y + u * ab.y + v * ac.y)
    }
    return y
  }
  return { add, height }
}
export function createWater(scene, kit, outline, options = {}) {
  const { elevation = 0.072, shores = [outline], close } = options
  const shapes = shores.map((ring) => new T.Shape(ring.map(([x, z]) => new T.Vector2(x, -z))))
  const geo = new T.ShapeGeometry(shapes)
  const lake = new Reflector(geo, { textureWidth: 726, textureHeight: 456, multisample: 0, clipBias: 0.001 })
  lake.rotation.x = -PI / 2
  lake.position.y = elevation
  lake.material.uniforms.t = { value: 0 }
  lake.material.uniforms.isNight = kit.waterNight ??= { value: 0 }
  lake.material.fragmentShader =
    'uniform float t;\nuniform float isNight;\n' +
    lake.material.fragmentShader
      .replace(
        'vec4 base = texture2DProj( tDiffuse, vUv );',
        `
      vec2 p=vUv.xy/vUv.w;
      float waves=sin(p.y*402.+sin(p.x*42.+t)*2.+t*1.7)*sin(715.*p.y-t*1.5);
      p+=vec2(.0018,.005)*waves;
      vec4 base = texture2D(tDiffuse,p);`,
      )
      .replace(
        'blendOverlay( base.rgb, color )',
        'base.rgb*vec3(.37,.53,.50)+mix(vec3(.028,.068,.049)+waves*.013,vec3(.002,.007,.019)+waves*.003,isNight)',
      )
  scene.add(lake)
  const far = new T.Mesh(geo, new T.MeshPhongMaterial({ color: 0x327577, shininess: 76 }))
  far.rotation.x = -PI / 2
  far.position.y = elevation - 0.002
  scene.add(far)
  for (const points of shores)
    for (let i = 0; i < points.length; i++) {
      const [x, z] = points[i],
        [u, v] = points[(i + 1) % points.length]
      const a = Math.atan2(x - u, z - v),
        length = Math.hypot(u - x, v - z)
      kit.box((x + u) / 2, elevation - 0.01, (z + v) / 2, 0.26, 0.21, length + 0.13, 0x837865, a)
      kit.obstacle((x + u) / 2, (z + v) / 2, 0.21, length + 0.17, a, 0.2)
    }
  return (time, camera) => {
    lake.visible = close
      ? close(camera.position)
      : Math.hypot(camera.position.x - 218, camera.position.z - 193, camera.position.y) < 156
    far.visible = !lake.visible
    lake.material.uniforms.t.value = time
  }
}
