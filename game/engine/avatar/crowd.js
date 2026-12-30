import { BufferGeometry } from 'three'

const faces = new WeakMap()

// The shared face atlas is in millimetres. Collapse sub-pixel triangles to
// existing vertices, keeping mouth, UV islands and all expression targets.
// Only the index differs. Never rewrite the artist's arrays or a player's fit.
function distantSkin(source) {
  if (faces.has(source)) return faces.get(source)
  const { position, uv, color } = source.attributes
  const cells = new Map(), vertex = new Uint32Array(position.count)
  for (let i = 0; i < position.count; i++) {
    const x = Math.round(position.getX(i) / 9)
    const y = Math.round(position.getY(i) / 9)
    const z = Math.round(position.getZ(i) / 9)
    const area = Math.floor(uv.getX(i) * 8) + 16 * Math.floor(uv.getY(i) * 8)
    const mouth = color.getX(i) < 0.1 ? 1 : 0
    const key = ((x + y * 128 + z * 16384) * 256 + area) * 2 + mouth
    if (!cells.has(key)) cells.set(key, i)
    vertex[i] = cells.get(key)
  }
  const indices = [], triangles = source.index.array
  for (let i = 0; i < triangles.length; i += 3) {
    const a = vertex[triangles[i]], b = vertex[triangles[i + 1]], c = vertex[triangles[i + 2]]
    if (a !== b && b !== c && a !== c) indices.push(a, b, c)
  }
  const reduced = new BufferGeometry()
  for (const [name, attribute] of Object.entries(source.attributes)) reduced.setAttribute(name, attribute)
  reduced.morphAttributes = source.morphAttributes
  reduced.morphTargetsRelative = source.morphTargetsRelative
  reduced.setIndex(indices)
  faces.set(source, reduced)
  return reduced
}

// Shared meshes, independent changes of detail per pedestrian. The projected
// head height (about 24 cm) accounts for the current lens. Hysteresis prevents
// flicker on a walkway as the follow camera bobs around the switch distance.
export function portraitDetail(head, lightHair) {
  const skin = head.getObjectByName('Skin'), hair = head.getObjectByName('Hair')
  if (!skin || !hair) return () => {}
  const full = { skin: skin.geometry, hair: hair.geometry }
  let distant = false
  return (distanceSquared, lens) => {
    const threshold = distant ? 0.015 : 0.011
    const next = distanceSquared * threshold ** 2 > (0.12 * lens) ** 2
    if (next === distant) return
    distant = next
    skin.geometry = distant ? distantSkin(full.skin) : full.skin
    hair.geometry = distant ? lightHair() : full.hair
  }
}
