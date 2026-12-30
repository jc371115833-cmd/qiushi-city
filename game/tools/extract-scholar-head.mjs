// Extract the shared portrait layers without loading the optional costume.
// The source GLB is cclodty's MIT-licensed example (see assets/character/CREDITS.md).
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'

const source = readFileSync(new URL('../expansions/hazumi/hazumi.glb', import.meta.url))
const end = 20 + source.readUInt32LE(12)
const input = JSON.parse(source.subarray(20, end))
const bin = source.subarray(end + 8)
const layers = /^(Head|Eye|Lash|Brow|Iris|Ear|Art(Blush|Nose|Lips|Oral|Glow|Mouth|Ear))/
const nodes = input.nodes.filter(n => layers.test(n.name))
assert.ok(nodes.length && nodes.every(n => !n.children && n.mesh != null))
const output = {
  asset: input.asset, extensionsUsed: input.extensionsUsed, samplers: input.samplers,
  scene: 0, scenes: [{ nodes: nodes.map((_, index) => index) }], nodes,
}
const blocks = []
let size = 0
function remap(key, visit) {
  const ids = new Map(), table = output[key] = []
  return (id) => {
    if (!ids.has(id)) {
      const item = input[key][id]
      visit(item)
      ids.set(id, table.length)
      table.push(item)
    }
    return ids.get(id)
  }
}
const view = remap('bufferViews', v => {
  const offset = v.byteOffset ?? 0, pad = (-v.byteLength) & 3
  blocks.push(bin.subarray(offset, offset + v.byteLength), Buffer.alloc(pad))
  v.byteOffset = size
  size += v.byteLength + pad
})
const image = remap('images', i => { i.bufferView = view(i.bufferView) })
const texture = remap('textures', t => { t.source = image(t.source) })
const material = remap('materials', m => {
  const map = m.pbrMetallicRoughness?.baseColorTexture
  if (map) map.index = texture(map.index)
})
const accessor = remap('accessors', a => {
  if (a.bufferView != null) a.bufferView = view(a.bufferView)
  if (a.sparse) for (const part of [a.sparse.indices, a.sparse.values]) part.bufferView = view(part.bufferView)
})
const mesh = remap('meshes', m => {
  for (const p of m.primitives) {
    p.material = material(p.material)
    if (p.indices != null) p.indices = accessor(p.indices)
    // scholarFace.editable reads only position deltas. Retaining the
    // unused normal deltas would more than double the download.
    for (const target of p.targets ?? []) delete target.NORMAL
    for (const set of [p.attributes, ...(p.targets ?? [])]) {
      for (const key of Object.keys(set)) set[key] = accessor(set[key])
    }
  }
})
for (const node of nodes) node.mesh = mesh(node.mesh)
output.buffers = [{ byteLength: size }]
const raw = Buffer.from(JSON.stringify(output))
const json = Buffer.concat([raw, Buffer.alloc((-raw.length) & 3, 32)])
const header = Buffer.from(source.subarray(0, 20))
header.writeUInt32LE(28 + json.length + size, 8)
header.writeUInt32LE(json.length, 12)
const chunk = Buffer.from(source.subarray(end, end + 8))
chunk.writeUInt32LE(size, 0)
writeFileSync(new URL('../assets/character/scholar-head.glb', import.meta.url), Buffer.concat([header, json, chunk, ...blocks]))
