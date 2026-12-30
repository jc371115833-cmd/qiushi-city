import * as T from 'three'
import { random } from '../../../engine/scene/kit.js'
import { forestMaterial } from '../../../engine/scene/forest.js'

export function createForest(scene, heightAt) {
  const rand = random(59227)
  // One jittered sample in each 5 m cell, skipping the campus shadow pass.
  const crown = new T.PlaneGeometry(1, 1)
  const normal = crown.attributes.normal
  for (let i = 0; i < normal.count; i++) normal.setXYZ(i, 0, 1, 0)
  const trees = new T.InstancedMesh(crown, forestMaterial(), 104 * 138)
  const matrix = new T.Matrix4()
  const cool = new T.Color(0x3d6e63),
    warm = new T.Color(0x688b53)
  const tint = new T.Color()
  let count = 0
  for (let i = 0; i < 104; i++) {
    for (let j = 0; j < 138; j++) {
      const x = -500 + 5 * (i + rand()),
        z = -490 + 5 * (j + rand())
      const y = heightAt(x, z)
      if (!(y > 3)) continue
      const patch = Math.sin(0.054 * x + 0.083 * z) * Math.cos(0.039 * z - 0.067 * x)
      const height = 8 + rand() * 4 + patch
      const width = height * (0.85 + rand() * 0.47)
      matrix.makeScale(width, 1.23 * height, width).setPosition(x, y + 0.42 * height, z)
      trees.setMatrixAt(count, matrix)
      tint.lerpColors(cool, warm, 0.28 + patch * 0.26 + rand() * 0.22)
      trees.setColorAt(count++, tint.multiplyScalar(0.78 + 0.42 * rand()))
    }
  }
  trees.count = count
  trees.name = 'landscape/ridge-forest'
  if (count) scene.add(trees)
}
