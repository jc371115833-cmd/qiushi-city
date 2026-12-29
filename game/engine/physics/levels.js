// Each collision set can opt into a multi-level footprint. Physics never
// assumes that a low world Y is a basement (e.g. a sunken sports field).
const floors = new WeakMap()
const visible = wall => !wall.toppled

export function registerLevels(walls, levelAt, sameLevel) {
  floors.set(walls, { levelAt, sameLevel })
}

export function solidAt(walls, position) {
  const floorsForScene = floors.get(walls)
  if (!floorsForScene) return visible
  const { levelAt, sameLevel } = floorsForScene
  const level = levelAt(position.x, position.z, position.y)
  return wall => sameLevel(wall, level)
}
