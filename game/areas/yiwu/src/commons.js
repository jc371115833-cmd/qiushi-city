import * as T from 'three'
import { canvasMap, local, PI } from '../../../engine/scene/kit.js'
import { exhibit, destinations, yiwu } from './cities.js'
import { exchangeSphere } from './earth.js'
import { buildFestival } from './festival.js'
import { partners } from './gameRules.js'
import { trailStuds } from './promenade.js'

const both = [-1, 1]
const navy = 0x173b4c
const gold = 0xe8b973
const jade = 0x11837f
const signal = [0x20a796, 0xf27d55, 0xedc067, 0x427acc]
const silk = ['#158884', '#d85c3e', '#205077', '#4172ab']
export const plazaLamp = { x:364, y:5.16, z:-73.65 }

// A fictional exhibition. Its ribbons correspond to the stamps in the
// player's passport. All three share the same update path after a reload.
function globe(kit, scene) {
  const { x,z } = exhibit
  const sphere = new T.Group()
  sphere.position.set(x, 4.58, z)
  scene.add(sphere)
  const earth = exchangeSphere(sphere)
  const rings = new T.Group()
  sphere.add(rings)
  const ribbons = signal.slice(0, 3).map((color, i) => {
    const material = new T.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.1 })
    const loop = new T.Mesh(new T.TorusGeometry(3.17 + i * 0.39, 0.063, 8, 86), material)
    loop.rotation.x = PI / 2
    loop.rotation.z = i * PI / 3
    loop.rotation.y = -0.59 + i * 0.64
    const node = new T.Mesh(new T.SphereGeometry(0.265, 10, 8), material)
    loop.add(node)
    rings.add(loop)
    return { material, loop, node }
  })
  kit.cylinder(x, 0.18, z, 4.02, 4.25, 0.36, navy, 40)
  kit.cylinder(x, 0.41, z, 3.45, 3.92, 0.15, gold, 40)
  kit.cylinder(x, 0.65, z, 2.06, 3.48, 0.41, navy)
  kit.cylinder(x, 1.38, z, 0.64, 1.36, 1.33, gold)
  for (const a of [0, PI / 4]) kit.obstacle(x, z, 6.3, 6.3, a, 7.9)
  return (time, stamps, night) => {
    earth(time,stamps)
    rings.rotation.y = time * 0.079
    ribbons.forEach(({ material, node }, i) => {
      const t = time * (0.52 - i * 0.083) + i * 1.56
      const r = 3.17 + i * 0.39
      node.position.set(r * Math.cos(t), r * Math.sin(t), 0)
      material.emissiveIntensity = stamps[i] ? 1.2 + Math.sin(t * 3) * 0.18 : night ? 0.43 : 0.08
    })
  }
}

// Original "Hello" banners. A little curve in each panel gives them depth
// in a side view without another animated texture or network request.
function banner(kit, x, z, angle, word, city, index) {
  const h = 5.25, w = 1.65
  const map = canvasMap(256, 768, (g, width, height) => {
    g.fillStyle = silk[index % silk.length]
    g.fillRect(0, 0, width, height)
    g.strokeStyle = '#fff4cf'
    g.lineWidth = 4
    for (let i = 0; i < 4; i++) {
      g.beginPath()
      g.arc(-50, 154, 120 + 24 * i, 0, PI * 2)
      g.stroke()
    }
    g.fillStyle = '#fff4cf'
    g.textAlign = 'center'
    g.font = 'bold 31px Arial'
    g.fillText('ZJU', 128, 586)
    g.font = 'bold 27px Arial'
    g.fillText(city, 128, 679, 218)
    g.save()
    g.translate(130, 347)
    g.rotate(-PI / 2)
    g.fillStyle = '#ffffff'
    g.font = 'bold 77px "Microsoft YaHei", sans-serif'
    g.fillText(word, 0, 28, 315)
    g.restore()
  })
  const g = new T.PlaneGeometry(w, h, 8, 7)
  const pos = g.attributes.position
  for (let i = 0; i < pos.count; i++) pos.setZ(i, Math.sin(pos.getY(i)*1.44 + index) * 0.13 + pos.getX(i) * 0.07)
  const cloth = kit.mesh(g, new T.MeshBasicMaterial({ map, side: T.DoubleSide, toneMapped: false }))
  cloth.position.set(x, 4.07, z)
  cloth.rotation.y = angle
  const [u, v] = local(x, z, angle, -0.91, 0)
  kit.cylinder(u, 3.62, v, 0.06, 0.105, 7.24, navy, 10)
  kit.cylinder(u, 7.29, v, 0.092, 0.14, 0.23, gold, 10)
  kit.box(x, 6.81, z, 2.03, 0.105, 0.11, gold, angle)
  kit.obstacle(u, v, 0.29, 0.29, angle, 7.39)
}

function welcomeGarden(kit, frame, lamps) {
  const f = frame(kit, 322, -69, PI / 2)
  const { block, point } = f
  // The arm lights hang above the paving. Keep the columns outside the
  // ten-metre walk and let the existing lamp batch draw the pools at night.
  const lights = kit.trailLights ??= []
  for (const s of both) {
    const {x,y} = plazaLamp
    const z = -69 + s * 7.1, lampZ = -69 + s * (-69 - plazaLamp.z)
    kit.cylinder(x,2.73,z,.092,.14,5.46,navy,12)
    kit.cylinder(x,.32,z,.19,.27,.64,navy,12)
    kit.cylinder(x,.66,z,.2,.2,.1,gold,12)
    kit.obstacle(x,z,.47,.47,0,5.46)
    kit.box(x,5.35,(z+lampZ)*.5,.17,.16,2.53,navy)
    kit.box(x,5.33,lampZ,.46,.15,.89,navy)
    kit.box(x,y+.04,lampZ,.38,.13,.78,lamps)
    lights.push({x,y,z:lampZ,base:.086,size:3.8,diameter:11.2})
    for(let i=0;i<12;i++){
      const u=330.2+i*3.28, v=-69+s*6.23
      kit.box(u,.075,v,.4,.027,.22,lamps,0,0xffffff,false)
      lights.push({x:u,y:.106,z:v,base:.085,size:.94,diameter:2.8})
    }
    for(let i=0;i<4;i++){
      const u=324.15, v=-69+s*(4.35+i*5.72)
      kit.box(u,4.02,v,.91,.11,.91,lamps)
      lights.push({x:u,y:3.94,z:v,base:.085,size:2.7,diameter:7.4})
    }
  }
  // Inlaid bands converge on the doorway.
  for (let i = -8; i <= 8; i++)
    block(0, 0.039, 32.3 + i * 3.034, 86, 0.032, i % 4 ? 0.095 : 0.49, i % 4 ? 0x897260 : 0x99523e)
  for (const side of both) {
    block(side * 6.25, 0.045, 30.41, 0.25, 0.04, 47, gold)
    block(side * 6.83, 0.045, 30.41, 0.77, 0.04, 47, 0x9e593e)
  }
  // A separate bilingual marker and a cut-through path flank the globe.
  const sign = frame(kit, 343, -79.6, PI / 2)
  sign.block(0, 1.27, 0, 7, 2.54, 0.82, navy)
  sign.block(0, 2.6, 0, 7.04, 0.13, 0.84, gold)
  sign.solid(0, 0, 7.04, 0.84, 2.7)
  sign.label('国际迎新广场', 'Welcome to Yiwu', 1.52, 0.42, 6.47, 1.62)
  const greetings = [yiwu,...destinations].map(p=>[p.greeting.replace('!',''),p.cityEn.toUpperCase()])
  for (const side of both) {
    for (let i = 0; i < 4; i++) {
      const j = side === 1 ? i : 3 - i
      const lane = side < 0 ? [13.7, 14.8, 14.1, 11.25] : [13.7, 12.4, 7.7, 11.25]
      const [x, z] = point(side * lane[i], i === 0 ? 9.37 : 4.5 + 7.82 * i)
      banner(kit, x, z, PI / 2 + 0.28 * side, ...greetings[j], j)
    }
  }
  // Arrival inscription on a backdrop to the east, legible on the return journey.
  const back = frame(kit, 377, -69, -PI / 2)
  back.block(0, 2.44, 0, 16, 4.88, 0.73, navy)
  back.solid(0, 0, 16, 0.73, 4.88)
  back.label('你好，义乌', 'Greetings from Yiwu', 2.4, 0.39, 14.8, 3.52)
}

// Hushan Road is the secondary, road-facing arrival. Low markers are
// deliberately clear of the inner ring road and both sidewalks.
function roadEntry(kit, frame, lamps) {
  for (const side of both) {
    const { block, solid, label } = frame(kit, -189.4, side * 11.63, -PI / 2)
    block(0, 1.56, 0, 8.8, 3.12, 0.86, 0xa45841)
    block(0, 3.19, 0, 8.98, 0.14, 1.05, lamps)
    block(0, 3.39, 0, 9.3, 0.28, 1.26, cream)
    block(0, 0.22, 0, 9.21, 0.44, 1.26, navy)
    for (const s of both) block(4.16 * s, 1.85, 0, 0.33, 3.12, 1.21, 0xbc8b59)
    label(side < 0 ? '浙江大学' : '国际医学院',side < 0 ? 'Zhejiang University' : 'International School of Medicine',
      1.86, 0.444, 7.77, 1.84, true)
    solid(0,0,9.3,1.26,3.54)
    banner(kit, -190, side * 17.31, -PI / 2, side < 0 ? '你好' : 'Welcome', 'YIWU', side + 1)
  }
}

function bridge(kit, deck, lamps) {
  const { center: [x,z], w,d,y } = deck
  kit.box(x, y - 0.3, z, w, 0.57, d, 0x63534b)
  for (let i = 0; i < 164; i++)
    kit.box(x + i - 81.5, y - 0.035, z, 0.982, 0.07, d, i % 5 ? 0x997156 : 0xb08662, 0, undefined, false)
  for (const side of both) {
    const v = z + side * (d / 2 - 0.19)
    // Split both the collision wall and its balustrade at the wing.
    const spans = side < 0 ? [[x,w]] : [[78.5,13],[171.5,129]]
    for (const [u,width] of spans) {
      kit.box(u, y + 0.13, v, width, 0.29, 0.38, cream)
      kit.box(u, y + 1.02, v, width, 0.12, 0.17, navy)
      kit.obstacle(u, v, width, 0.38, 0, 1.35)
      for (let i = 1; i <= 4; i++) kit.box(u, y + 0.19 + i * 0.155, v, width, 0.027, 0.025, gold)
    }
    for (let i = 0; i <= 41; i++) {
      const u = x + i * 4 - 82
      if (side > 0 && u > 85 && u < 107) continue
      kit.box(u, y + 0.54, v, 0.17, 1.1, 0.22, navy)
      if (i % 4 !== 1) continue
      kit.box(u, y + 1.26, v, 0.28, 0.34, 0.28, lamps)
      kit.box(u, y + 1.45, v, 0.35, 0.09, 0.35, gold)
    }
  }
}

const cream = 0xf4e9d6

// Two stepped colonnades follow the paved shore. The opening between them
// keeps the lake and tower unobstructed at the photographic stop.
function waterside(kit, frame, lamps) {
  for (const [x, z, dx, dz, count] of [[111, -171, 25, 5, 5], [160, -177, 25, -3.22, 5]]) {
    const span = Math.hypot(dx,dz)
    const bay = span / count
    const { block, solid } = frame(kit, x, z, -Math.atan2(dz,dx))
    const mid = span / 2
    block(mid, 4.29, 0, span + 1.54, 0.31, 6.42, cream)
    block(mid, 4.53, 0, span + 1.61, 0.17, 6.51, navy)
    block(mid, 4.68, 0, span + 1.15, 0.15, 6.06, 0x728b75)
    for (let i = 0; i <= count; i++) {
      const u = bay * i
      for (const s of both) {
        block(u, 2.06, s * 2.39, 0.41, 4.12, 0.41, 0xb25b43)
        block(u, 0.27, s * 2.39, 0.57, 0.54, 0.57, cream)
        block(u, 3.73, s * 2.39, 0.67, 0.32, 0.56, gold)
        solid(u, s * 2.39, 0.57, 0.57, 4.14)
      }
      block(u, 3.99, 0, 0.32, 0.32, 5.72, 0x633f31)
      if (i === count) continue
      const centre = u + bay / 2
      for (let n = 0; n < 8; n++) block(u + (n + 0.5) * bay / 8, 4.06, 0, 0.22, 0.15, 5.87, 0xb7885f)
      block(centre, 3.94, 0, 2.08, 0.13, 0.25, lamps)
      if (i % 2 === 0) {
        for (let j = -1; j <= 1; j++) block(centre, 0.48, -2.13 + j * 0.17, 2.97, 0.14, 0.149, 0xa8653b)
        for (const s of both) block(centre + s * 1.02, 0.24, -2.13, 0.18, 0.47, 0.48, navy)
        solid(centre, -2.13, 3, 0.54, 0.55)
      }
    }
  }
}

export function buildCommons(kit, scene, campus, frame, lamps) {
  const rotate = globe(kit, scene)
  welcomeGarden(kit, frame, lamps)
  roadEntry(kit, frame, lamps)
  bridge(kit, campus.decks[0], lamps)
  waterside(kit, frame, lamps)
  trailStuds(kit,campus.data,lamps)
  const festival = buildFestival(kit, scene, frame, lamps, campus.data.water)
  // A sheltered walk on the lake side of the central lawn.
  for (const side of both) {
    const x = side * 39
    for (let i = 0; i < 16; i++) {
      const z = -39 + i * 5
      if (Math.abs(z) < 9) continue
      for (const s of both) {
        kit.box(x + 2.45 * s, 2.02, z, 0.34, 4.04, 0.34, 0xa2563f)
        kit.obstacle(x + 2.45 * s, z, 0.34, 0.34, 0, 4.1)
      }
      kit.box(x, 4.05, z, 6.9, 0.29, 5.12, cream)
      kit.box(x, 4.27, z, 6.6, 0.21, 5.05, 0x4c5d62)
      kit.box(x, 3.89, z, 2.41, 0.07, 0.21, lamps)
    }
  }
  // Bilingual wayfinding on the three passport stops and at each approach.
  for (const [x, z, a, slug, color, index] of [
    [335, -72.95, PI / 2, 'hall', jade, 0],
    [7.9, -22.7, 0, 'library', 0xbe613f, 1],
    [206, 70.2, PI, 'tower', 0x315a8b, 2],
    [242, -8, PI / 2, 'bridge', jade],
    [56, 9, -PI / 2, 'hall', jade],
    [-172, -9, -PI / 2, 'street', 0xbe613f],
    [62, 185, PI, 'track', 0xbe613f],
  ]) {
    const f = frame(kit, x, z, a)
    f.block(0, 1.63, 0, 2.53, 3.26, 0.31, color)
    f.block(0, 3.22, 0, 2.54, 0.12, 0.33, lamps)
    f.solid(0, 0, 2.53, 0.31, 3.3)
    const i = campus.stops.findIndex(s=>s[6]===slug)
    if (index===undefined) {
      f.label(campus.stops[i][0], campus.stops[i][7], 2.49, .171, 2.38, 1.12)
      f.label('校园地图 '+String(i+1).padStart(2,'0'), 'Campus map', .68, .171, 2.38, .78, true)
    } else {
      const partner = partners[index]
      f.label('0'+(index+1)+'   '+partner.task, partner.en, 2.49, .171, 2.38, 1.12)
      f.label(partner.greeting, partner.name+' · '+partner.cityEn, .98, .171, 2.38, 1.24, true)
    }
  }
  const ribbons = signal.slice(0,3).map((color) => new T.MeshStandardMaterial({ color, emissive: color }))
  kit.box(0, 22.52, -87, 65, 0.21, 56.42, ribbons[1])
  for (const s of both) {
    kit.box(322 + 3.23, 9.06, -69 + s * 19.56, 0.26, 0.26, 41.12, ribbons[0])
    kit.box(190 + s * 17.86, 50.04, 82.63, 0.27, 78.26, 0.28, ribbons[2])
  }
  return {
    festival,
    update(time, night, stamps) {
      festival.update(time)
      lamps.emissiveIntensity = night ? 1.22 : 0.09
      ribbons.forEach((m, i) => {
        m.emissiveIntensity = stamps[i] ? 1.29 + 0.19 * Math.sin(2 * time) : 0.08
      })
      rotate(time, stamps, night)
    },
  }
}
