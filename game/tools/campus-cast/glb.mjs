import assert from 'node:assert/strict'
import { clamp } from './geometry.mjs'

// Only the two eye patches need morph buffers. Keep body, clothes and
// hair together so the complete outfit draws in two skinned calls.
export function encodeModel(id, rig, parts) {
  const doc = {
    asset: { version: '2.0', generator: 'Qiushi City / campus-cast', copyright: 'Qiushi City contributors · MIT' },
    scene: 0, scenes: [{ nodes: [0] }], nodes: [], skins: [], meshes: [], accessors: [],
    buffers: [{ byteLength: 0 }], bufferViews: [],
    materials: [{ name: 'Campus ink', doubleSided: true,
      pbrMetallicRoughness: { metallicFactor: 0, roughnessFactor: .88 } }],
  }
  const chunks = [], types = { SCALAR: 1, VEC3: 3, VEC4: 4, MAT4: 16 }
  function attribute(values, type, componentType = 5126, options = {}) {
    const data = new ({ 5121: Uint8Array, 5123: Uint16Array, 5126: Float32Array }[componentType])(values)
    const { byteOffset, byteLength } = data, size = (byteLength + 3) & ~3
    const block = Buffer.alloc(size)
    Buffer.from(data.buffer, byteOffset, byteLength).copy(block)
    const bufferView = doc.bufferViews.length
    const target = type === 'MAT4' ? undefined : type === 'SCALAR' ? 34963 : 34962
    doc.bufferViews.push({ buffer: 0, byteOffset: doc.buffers[0].byteLength, byteLength, target })
    chunks.push(block)
    doc.buffers[0].byteLength += size
    const count = data.length / types[type]
    assert.ok(count > 0 && Number.isInteger(count) && data.every(Number.isFinite), id + ' attribute ' + type)
    doc.accessors.push({ componentType, type, count, bufferView, ...options })
    return doc.accessors.length - 1
  }

  // All local joint axes initially coincide with world space in the A pose.
  const joints = [], names = new Map(), inverse = []
  for (const { name, parent, position, extras } of rig) {
    const index = doc.nodes.length
    const node = { name, translation: position.toArray(), extras }
    if (parent) {
      const ref = names.get(parent)
      assert.ok(ref, 'Missing parent: ' + parent)
      node.translation = position.clone().sub(ref.position).toArray()
      ;(doc.nodes[ref.index].children ??= []).push(index)
    }
    doc.nodes.push(node)
    joints.push(index)
    assert.ok(!names.has(name))
    names.set(name, { index, position })
    inverse.push(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -position.x, -position.y, -position.z, 1)
  }
  doc.skins.push({ joints, skeleton: 0, inverseBindMatrices: attribute(inverse, 'MAT4') })
  for (const [name, { geo, colors, bones, blink }] of Object.entries(parts)) {
    const ids = [], weights = []
    assert.ok(bones.length < 65535)
    for (const link of bones) {
      const influences = typeof link === 'string' ? [[link, 1]] : link
      let left = 255
      assert.ok(influences.length > 0 && influences.length <= 4)
      for (let i = 0; i < 4; i++) {
        if (i >= influences.length) { ids.push(0); weights.push(0); continue }
        const [joint, weight] = influences[i]
        const amount = i === influences.length - 1 ? left : Math.min(left, Math.round(255 * clamp(weight)))
        assert.ok(names.has(joint) && amount >= 0, String(joint))
        ids.push(amount ? names.get(joint).index : 0)
        weights.push(amount)
        left -= amount
      }
    }
    const attributes = {
      POSITION: attribute(geo.attributes.position.array, 'VEC3', 5126, {
        min: geo.boundingBox.min.toArray(), max: geo.boundingBox.max.toArray(),
      }),
      NORMAL: attribute(geo.attributes.normal.array, 'VEC3'),
      COLOR_0: attribute(colors.map(x => Math.round(65535 * clamp(x))), 'VEC4', 5123, { normalized: true }),
      JOINTS_0: attribute(ids, 'VEC4', 5121),
      WEIGHTS_0: attribute(weights, 'VEC4', 5121, { normalized: true }),
    }
    const primitive = { attributes, indices: attribute(geo.index.array, 'SCALAR', 5123), material: 0 }
    const mesh = { primitives: [primitive] }
    if (blink) {
      primitive.targets = blink.map(values => {
        const min = [0, 0, 0], max = [0, 0, 0]
        for (const [i, n] of values.entries()) {
          min[i % 3] = Math.min(min[i % 3], n)
          max[i % 3] = Math.max(max[i % 3], n)
        }
        return { POSITION: attribute(values, 'VEC3', 5126, { min, max }) }
      })
      mesh.weights = [0, 0]
      mesh.extras = { targetNames: ['blink_L', 'blink_R'] }
    }
    doc.scenes[0].nodes.push(doc.nodes.length)
    doc.nodes.push({ name: id + '-' + name, mesh: doc.meshes.length, skin: 0 })
    doc.meshes.push(mesh)
  }

  const json = Buffer.from(JSON.stringify(doc)), padding = (4 - json.length % 4) % 4
  const n = json.length + padding, m = doc.buffers[0].byteLength
  const words = (...values) => Buffer.from(new Uint32Array(values).buffer)
  return Buffer.concat([
    words(0x46546c67, 2, n + m + 28, n, 0x4e4f534a),
    json, Buffer.alloc(padding, 32), words(m, 0x004e4942), ...chunks,
  ])
}
