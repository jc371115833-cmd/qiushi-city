import * as T from 'three'
import { forestMaterial } from '../../../engine/scene/forest.js'
import { createLandscape } from '../../../engine/scene/landscape.js'
import { metres } from './model.js'
import { riverside } from './river.js'

// Plant at the original survey coordinates. Reserve branch geometry and
// moving leaf clusters for the lake walk and the long southern approach.
function kind(x, z, i, mobile) {
  if (x > 427 && x < 484 && z > 499 && z < 559 && i % (mobile ? 4 : 2) === 0)
    return i % 3 ? 'willow' : 'camphor'
  if (x >= 232 && x <= 388 && z >= 248 && z <= 397) {
    if (mobile && i % 2) return null
    const bank = (x < 263 || x > 348 || z < 278 || z > 372) && z > 256
    return bank && i % 3 === 0 ? 'willow' : 'camphor'
  }
  if (x >= 267 && x <= 352 && z >= 435 && z < 548 && (!mobile || i % 3 === 0))
    return i % 5 === 0 ? 'autumn' : 'camphor'
  // Keep the remote belts cheap. Along the campus paths the shared trunk
  // and crown remain recognisable when approached from the opposite bank.
  if (!mobile && x >= 110 && x <= 500 && z >= 122 && z < 475 && i % 3 === 0)
    return i % 4 === 0 ? 'redwood' : 'camphor'
  return null
}

export function plantGroves(scene, trees, mobile, background = []) {
  const near = createLandscape(scene, 711)
  const all = trees.concat(background)
  const crowns = new T.InstancedMesh(new T.PlaneGeometry(), forestMaterial(), all.length)
  const trunks = new T.InstancedMesh(new T.CylinderGeometry(.055, .115, 1, 6, 1, true),
    new T.MeshLambertMaterial({ color: 0x684a37 }), all.length)
  const matrix = new T.Matrix4(), colour = new T.Color()
  let count = 0
  all.forEach(([x, z, radius, height, tint], i) => {
    const species = i < trees.length && kind(x, z, i, mobile)
    const X = x * metres, Z = z * metres, r = radius * metres, h = height * metres
    if (species) {
      near.tree(X, Z, h * .69 + r * 1.24, species, -.12 * metres)
      return
    }
    // A tapered trunk and one painted crown for the outer belts. The
    // shared forest shader expects world metres, including in reflections.
    const top = h * .69, base = -.12 * metres
    trunks.setMatrixAt(count, matrix.makeScale(metres, top - base, metres).setPosition(X, (top + base) / 2, Z))
    crowns.setMatrixAt(count, matrix.makeScale(2.6 * r, 2.95 * r, 2.6 * r).setPosition(X, top, Z))
    crowns.setColorAt(count, colour.setHex(tint).multiplyScalar(1.55))
    count++
  })
  crowns.count = trunks.count = count
  // Cache full bounds before a north-facing first frame hides the last
  // instances. A quick turn must not leave the street outside the sphere.
  crowns.computeBoundingSphere()
  trunks.computeBoundingSphere()
  scene.add(crowns, trunks)
  // Break the horizon behind the reed beds. Leave room to see the water
  // between the stands and keep the approach on the inside bank clear.
  for (let i = 2; i < 37; i++) {
    const { x, z } = riverside(4 + i * 1.38, 8.4 + Math.sin(i * .53) * .9 + Math.cos(i * 3.7))
    near.shrub(x * metres, z * metres, 1.1 + .92 * Math.sin(i * .45) ** 2, -.12 * metres)
  }
  near.finish()
  return (time, camera, outside) => {
    crowns.count = trunks.count = outside ? count : count - background.length
    near.update(time, camera)
  }
}
