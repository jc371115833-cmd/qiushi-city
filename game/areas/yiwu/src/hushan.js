import * as T from 'three'
import { canvasMap, ellipsoidBatch, PI, random } from '../../../engine/scene/kit.js'
import { drawInscription } from '../../../engine/scene/inscription.ts'

// The campus plan and the dining hall in the background of the photograph
// suggest the Hushan Road side. The exact orientation is an estimate.
export const hushanStone = { x: -188.1, z: -13.58, width: 12.18, height: 1.58, base: .51 }

function gilding(g) {
  const cloud = new Path2D('M-18 4 Q2 21 29 14 C54 9 33 -17 19 -3 C9 5 32 13 31 2 M-20 -5 Q-5 7 11 7 M41 -4 Q54 0 63 9')
  // Shallow, offset strokes catch light on the carved clouds at both ends.
  for (const side of [-1, 1]) {
    g.save()
    g.translate(side > 0 ? 1536 : 0, 0)
    g.scale(-side, 1)
    g.lineWidth = 2.7
    g.lineCap = 'round'
    for (let row = 0; row < 6; row++) {
      for (let i = 0; i < 4; i++) {
        g.save()
        g.translate(i * 63 + (row % 2) * 31, row * 42 - 22)
        g.globalAlpha = .62 - i * .093
        g.strokeStyle = '#725e49'
        g.stroke(cloud)
        g.translate(-1, 2.35)
        g.strokeStyle = '#fffdf4'
        g.stroke(cloud)
        g.restore()
      }
    }
    g.restore()
  }
  g.fillStyle = '#9b5b16'
  g.shadowColor = '#4939219e'
  g.shadowOffsetY = 6
  g.shadowBlur = 7
  drawInscription(g, 499, 111, 118, 178)
  g.shadowColor = 'transparent'
  const gold = g.createLinearGradient(0, 31, 0, 181)
  gold.addColorStop(0, '#ffe69a')
  gold.addColorStop(.38, '#f9c446')
  gold.addColorStop(.54, '#ffdb65')
  gold.addColorStop(1, '#c68523')
  g.fillStyle = gold
  drawInscription(g, 501, 106, 118, 178)
}

function flowers(scene, f) {
  const rng = random(851)
  const beds = ellipsoidBatch('Hushan · flower border')
  const put = (u, y, v, w, h, d, colour) => {
    const [x,z] = f.point(u,v)
    beds.add(x, y, z, w, h, d, colour, f.angle + rng() * .5)
  }
  for (const s of [-1,1]) {
    put(s * 3.54, .54, .62, .64, .55, .58, 0x395124)
    put(s * 3.55, .68, .66, .59, .44, .53, 0x4e692d)
  }
  for (let j = 0; j < 4; j++) {
    for (let i = 0; i < 28; i++) {
      const u = (i - 13.5) * .286 + rng() * .12
      const v = .81 + j * .41 + rng() * .17
      const h = .61 - j * .08 + .12 * rng()
      put(u, h - .24, v, .32, .32, .33, j < 2 ? 0x47642a : 0x64832b)
      if (!j && Math.abs(u) < 3.1) {
        put(u, h + .09, v, .121, .1, .074, 0xfbc33b)
        put(u, h + .09, v + .068, .067, .055, .038, 0x6f331b)
      } else if (j === 3) {
        for (let k = 0; k < 3; k++)
          put(u + k * .1 - .1, h + .092 * rng(), v + .13 * k, .102, .11, .094, k % 2 ? 0xcd2929 : 0xa91921)
      }
    }
  }
  const bed = beds.finish()
  bed.castShadow = false
  scene.add(bed)
}

export function buildHushanStone(kit, scene, frame) {
  const { x, z, width, height, base } = hushanStone
  const f = frame(kit, x, z, -PI / 2)
  const half = width / 2
  const panel = new T.Shape()
  panel.moveTo(-half, 0)
  panel.lineTo(half, 0)
  panel.lineTo(half - .27, height)
  panel.lineTo(.27 - half, height)
  panel.closePath()
  const slab = new T.ExtrudeGeometry(panel, {
    depth: .84, bevelSize: .04, bevelThickness: .04, bevelSegments: 1,
  })
  kit.grouped(slab.translate(0,0,-.42).rotateY(f.angle).translate(x, base, z), kit.stone)
  const map = canvasMap(1536, 208, gilding)
  const foil = new T.MeshPhongMaterial({
    map, emissiveMap: map, emissive: 0x9f8b68, specular: 0x92612c, shininess: 38,
    transparent: true, depthWrite: false, alphaTest: .045,
  })
  const plaque = kit.mesh(new T.PlaneGeometry(11.54, 1.56), foil, false)
  plaque.name = 'Hushan · inscription'
  plaque.rotation.y = f.angle
  plaque.position.set(x - .469, base + height / 2, z)
  f.block(0, .27, 0, 7.39, .53, .83, 0x827569)
  f.block(0, .078, 1.35, 8.56, .125, 2.7, 0x826152)
  // Extend the low bed to the rear face of the stone. With two abutting
  // boxes a returning player could be pushed back into the slab on every tick.
  f.solid(0, 0, width, .92, base + height)
  f.solid(0, 1.12, 8.56, 3.16, .74)
  flowers(scene, f)
}
