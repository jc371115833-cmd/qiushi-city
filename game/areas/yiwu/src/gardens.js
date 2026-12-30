import * as T from 'three'
import { local, random } from '../../../engine/scene/kit.js'
import { branchGrounds as buildGrounds } from '../../../engine/scene/gardens.js'
import { campusLake } from './lake.js'
import { promenade } from './promenade.js'

const PI = Math.PI
const sides = [-1, 1]

// A low band of misted hills beyond the education park. The visible
// skyline is decorative and does not change walking elevations.
function foothills(kit) {
  for (let layer = 0; layer < 2; layer++) {
    const n = 512
    const hill = new T.PlaneGeometry(1, 1, n, 3)
    const pos = hill.attributes.position
    for (let i = 0; i <= n; i++) {
      const t = i * 2 * PI / n
      const a = t + layer * 0.61
      const crest = 76 + 51 * layer + 31 * Math.sin(4 * a) + 19 * Math.cos(9 * a)
        + 10 * Math.sin(24 * a) + 4.9 * Math.cos(67 * a) + 2.3 * Math.sin(102 * a)
      for (let j = 0; j < 4; j++) {
        const r = 891 + 181 * layer + 48 * Math.cos(7 * a + j / 3) - 61 * j
        const y = crest * (1 - j / 3) - 3 * j
        pos.setXYZ(i + j * (n + 1), r * Math.cos(t), y, r * Math.sin(t))
      }
    }
    hill.computeVertexNormals()
    const mat = new T.MeshLambertMaterial({ color: layer ? 0x5e8680 : 0x38564d, side: T.DoubleSide })
    kit.grouped(hill, mat, false)
  }
}

function plantBeds(kit, garden, tree, courts) {
  const beds = random(17)
  const petals = [0xf28769,0xfcdb73,0xfdf2d7].map(color => new T.MeshLambertMaterial({ color }))
  function flowerbed(x, z, w, d, h, kind) {
    kit.box(x, 0.26, z, w, 0.48, d, 0xd9c6b1)
    kit.box(x, 0.48, z, w + 0.1, 0.14, d + 0.1, 0xc0ac93)
    kit.box(x, 0.57, z, w - 0.31, 0.16, d - 0.31, 0x567546)
    kit.obstacle(x, z, w + 0.1, d + 0.1, 0, 0.66)
    if (h) tree(x, z, h, kind)
    for (let i = 0; i < 18; i++) {
      const a = x + (beds() - 0.5) * (w - 0.77)
      const c = z + (beds() - 0.5) * (d - 0.77)
      garden.shrub(a, c, 0.86 + beds() * 0.51, 0.57)
      for (let j = 0; j < 3; j++) {
        const flower = new T.IcosahedronGeometry(0.071 + 0.076 * beds(),0)
        const y = 1.04 + beds() * 0.34
        flower.scale(1.12, 0.81, 1).translate(a + beds()*0.51, y, c + beds()*0.53)
        kit.grouped(flower, petals[i % 3], false)
      }
    }
  }
  for (const side of sides) {
    for (let i = 0; i < 4; i++) {
      const x = 345 + (i % 2) * 13
      const z = -69 + side * (18.2 + 8.25 * i)
      flowerbed(x, z, 4.2, 7.6, 8.62 + i * 0.82, i % 3 ? 'camphor' : 'autumn')
    }
    for (const n of [-1,1]) {
      flowerbed(side*25,-40+n*10,6.85,4.75,7.95 + side*0.89,'camphor')
      flowerbed(side*29,42+n*11,6.85,4.75,8.34,n === 1 ? 'camphor' : 'autumn')
    }
    flowerbed(190 + side*17,78.3,5.21,3.56,7.94,'camphor')
    flowerbed(266, -252 + side*11,5.3,5.31,10.7,'camphor')
    flowerbed(-127 + side*17.5, 8.8, 10.4, 3.1, 7.7, 'camphor')
    for (const b of courts) {
      const { wing, recess } = b.court
      const u = side * (b.w - 2*wing) * 0.263
      const at = (v) => local(b.x,b.z,b.angle,u,b.d / 2 - recess / 2 + v)
      for (const n of [-1,1]) {
        const [x, z] = at(n * 8.12)
        tree(x,z,7.84 + 2.8 * beds(),n === 1 ? 'camphor' : 'autumn')
        for (let i = -2; i <= 2; i++)
          garden.shrub(...at(n * 8.12 + i * 1.08), 1.3)
      }
      const [a, c] = at(0)
      garden.bench(a,c,b.angle)
      kit.obstacle(a,c,1.84,0.63,b.angle,0.93)
    }
  }
}

const layout = {
  seed: 2023,
  attempts: 2500,
  autumn: 0.14,
  // The underside of the lawn would cut across the mirror lake's reflection.
  side: T.FrontSide,
  wetRoads: false,
  hills: foothills,
  lake: campusLake,
  promenade,
  plantBeds,
}

export function branchGrounds(scene, kit, campus, entries, routes) {
  return buildGrounds(scene, kit, campus, entries, routes, layout)
}
