import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// Little egret in metres. The bill points along +X. Each bird has a single
// skinned draw and shares the flock's geometry. Bone-local coordinates keep
// the small moving parts precise even a kilometre from the world origin.
const white = 0xfffdf2, silver = 0xd6dfec, dark = 0x242632
const { sin, cos } = Math
const { lerp, smoothstep } = T.MathUtils
const sectionCount = 13, ring = 8
const sides = [-1, 1]

function plumage() {
  const shapes = [], names = []
  function part(name, g, tint) {
    const index = names.includes(name) ? names.indexOf(name) : names.push(name) - 1
    const count = g.attributes.position.count, color = new T.Color(tint)
    const colors = new Float32Array(count * 3), joints = new Uint8Array(count * 4), weights = new Uint8Array(count * 4)
    for (let i = 0; i < count; i++) {
      color.toArray(colors, i * 3)
      joints[i * 4] = index
      weights[i * 4] = 1
    }
    g.deleteAttribute('uv')
    g.setAttribute('color', new T.BufferAttribute(colors, 3))
    g.setAttribute('skinIndex', new T.BufferAttribute(joints, 4))
    g.setAttribute('skinWeight', new T.BufferAttribute(weights, 4))
    shapes.push(g)
  }
  function oval(name, tint, x, y, z, rx, ry, rz, tilt = 0, turn = 0, detail = 8) {
    part(name, new T.SphereGeometry(1, detail, detail * .5)
      .scale(rx, ry, rz).rotateZ(tilt).rotateY(turn).translate(x, y, z), tint)
  }
  function taper(name, tint, a, b, root, tip) {
    const start = new T.Vector3(...a), end = new T.Vector3(...b)
    const center = start.clone().lerp(end, .5)
    const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), end.clone().sub(start).normalize())
    part(name, new T.CylinderGeometry(tip, root, start.distanceTo(end), 6, 1, true)
      .applyQuaternion(q).translate(center.x, center.y, center.z), tint)
  }
  oval('chest', white, 0, 0, 0, .143, .075, .067, -.08, 0, 14)
  oval('chest', silver, -.132, .024, 0, .094, .016, .061, -.14)
  oval('chest', white, -.104, .042, 0, .104, .021, .058, -.09)
  oval('head', white, 0, 0, 0, .047, .034, .029, -.08, 0, 14)
  taper('head', dark, [.029, -.003, 0], [.139, -.009, 0], .0115, .0008)
  for (const s of sides) {
    oval('head', 0x9c9948, .028, .001, .017 * s, .021, .007, .006, -.11, s * .44)
    oval('head', 0xf3c645, .0145, .0065, .027 * s, .0066, .0065, .0026)
    oval('head', 0x0e1520, .015, .007, .029 * s, .0041, .0041, .0018)
    oval('head', white, .0163, .0088, .0306 * s, .0011, .0011, .0008)
    taper('head', white, [-.019, .022, .009 * s], [-.132, -.017, .017 * s], .0038, .0004)
    const leg = 'leg' + s, bend = [.002, -.123, 0], heel = [.029, -.265, 0]
    taper(leg, dark, [0, 0, 0], bend, .0084, .0051)
    taper(leg, dark, bend, heel, .0056, .0039)
    oval(leg, dark, ...bend, .007, .008, .006)
    for (const toe of [-1, 0, 1]) taper(leg, 0xf6c02e, heel, [.08 - Math.abs(toe) * .01, -.267, toe * .027], .004, .0016)
    oval('fold', white, -.034, .018, .046 * s, .147, .057, .031, .01, -.09 * s, 12)
    for (let i = 0; i < 5; i++) {
      oval('fold', i % 2 ? 0xe6ecf4 : 0xf9fafb, -.097, .039 - i * .013, s * (.057 + i * .001),
        .115 - i * .008, .013, .012, -.02 - .05 * i, -.1 * s)
    }
    // Coverts overlap the fan at the wrist. The outer primaries separate
    // progressively towards the tips, even at maximum downstroke.
    const arm = 'wing' + s, hand = 'hand' + s
    oval(arm, white, -.012, .008, s * .104, .087, .022, .143)
    oval(hand, white, .008, 0, s * .068, .081, .014, .112, 0, .13 * s)
    for (let i = 0; i < 8; i++) {
      oval(arm, i % 2 ? 0xeff3ff : white, -.072, -.008, s * (.021 + i * .024),
        .108 - i * .002, .008, .021, .1, .22 * s)
    }
    for (let i = 0; i < 10; i++) {
      const a = .31 + i * .158, length = .155 + .06 * sin(i * .31)
      oval(hand, i % 2 ? 0xe5eef5 : 0xf8fbff, -.019 - cos(a) * length * .37, -.006 - .006 * cos(a),
        s * (.053 + sin(a) * length * .43), length * .56, .006, .021, .07, s * a)
    }
  }
  // One cross section per vertebral control point. The same open tube
  // follows the long S neck on the bank, the strike and the retracted neck.
  const p = [], normals = [], indices = []
  for (let i = 0; i < sectionCount; i++) {
    const t = i / (sectionCount - 1), r = .018 + .025 * (1 - t) ** 3 + .004 * t ** 6
    for (let j = 0; j < ring; j++) {
      const a = j * Math.PI * 2 / ring
      p.push(cos(a) * r, 0, sin(a) * r)
      normals.push(cos(a), 0, sin(a))
      if (!i) continue
      const k = i * ring + j, n = i * ring + (j + 1) % ring
      indices.push(k - ring, k, n, k - ring, n, n - ring)
    }
  }
  const neck = new T.BufferGeometry()
  neck.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  neck.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  neck.setIndex(indices)
  part('neck0', neck, white)
  for (let i = 1; i < sectionCount; i++) {
    const index = names.push('neck' + i) - 1
    for (let j = 0; j < ring; j++) neck.attributes.skinIndex.setX(i * ring + j, index)
  }
  return { names, geometry: mergeGeometries(shapes) }
}

export function egretFlock() {
  const { names, geometry } = plumage()
  const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  return () => {
    const bird = new T.SkinnedMesh(geometry, material)
    const rig = Object.fromEntries(names.map(name => [name, new T.Bone()]))
    const bones = Object.values(rig)
    bird.add(...bones)
    for (const s of sides) rig['wing' + s].add(rig['hand' + s])
    bird.bind(new T.Skeleton(bones))
    bird.boundingSphere = new T.Sphere(new T.Vector3(0, .3, 0), .64)
    const neck = Array.from({ length: sectionCount }, (_, i) => rig['neck' + i])
    const pose = (time, dip, spread, bank = 0) => {
      const t = time * 2, tired = .5 + .5 * cos(t * .47)
      const y = .259 - .028 * dip + .007 * sin(t) + spread * .03
      const flap = 16.5 * time
      const fold = 1 - .97 * smoothstep(spread, 0, .51)
      rig.chest.position.y = rig.fold.position.y = y
      rig.chest.rotation.z = -.28 * dip
      rig.fold.scale.setScalar(fold)
      for (const s of sides) {
        const leg = rig['leg' + s], wing = rig['wing' + s], hand = rig['hand' + s]
        leg.position.set(-.036 + s * .011, .254 + .011 * spread, .021 * s)
        leg.rotation.z = -1.55 * spread - .052 * s
        wing.position.set(.007, y + .031, .037 * s)
        wing.rotation.x = -s * (.24 + sin(flap) * .71 + .12 * s * bank)
        wing.scale.setScalar(Math.max(.001, spread))
        hand.position.z = .191 * s
        hand.rotation.x = -s * (sin(flap - 1.28) * .45 - .18)
      }
      for (let i = 0; i < sectionCount; i++) {
        const u = i / (sectionCount - 1), s = sin(u * Math.PI * 2)
        const x = .079 + .061 * s + (.063 - tired * .063) * u + sin(t) * .012 * u
        const h = .249 * u + .025 * u * sin(t * .37)
        neck[i].position.set(
          lerp(lerp(x, .078 + .227 * u + .024 * s, dip), .075 + .069 * u + .042 * s, spread),
          y + lerp(lerp(h, -.103 * u + .03 * sin(Math.PI * u), dip), .104 * u - .033 * s, spread), 0)
      }
      for (let i = 0; i < sectionCount; i++) {
        const a = neck[Math.max(i - 1, 0)].position, b = neck[Math.min(i + 1, sectionCount - 1)].position
        neck[i].rotation.z = Math.atan2(a.x - b.x, b.y - a.y)
      }
      rig.head.position.copy(neck.at(-1).position)
      rig.head.rotation.z = -.08 - dip * 1.17 + .08 * sin(t * 1.1)
      rig.head.rotation.y = .43 * sin(t * .62) * (1 - dip) * (1 - spread)
    }
    return { bird, pose }
  }
}
