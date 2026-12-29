import * as T from 'three'
import { canvasMap, local, PI } from '../../../engine/scene/kit.js'
import { buildCommons } from './commons.js'
import { buildingPanel } from './wayfinding.js'

const ink = 0x253f4e
const brass = 0xc19b62
const cream = 0xf4e9d6
const stone = 0xe8d7bb
const rust = 0x924630
const both = [-1, 1]

// Everything is measured in the same frame. Its positive z axis is the
// exterior normal of a façade, its origin the centre of the building.
function frame(kit, x, z, angle) {
  const point = (u, v) => local(x, z, angle, u, v)
  const block = (u, y, v, w, h, d, mat, tint, cast = true) => {
    const [a, b] = point(u, v)
    kit.box(a, y, b, w, h, d, mat, angle, tint, cast)
  }
  const solid = (u, v, w, d, h) => kit.obstacle(...point(u, v), w, d, angle, h)
  const poster = (u, y, v, w, h, draw) => {
    const [a, b] = point(u, v)
    kit.poster(a, y, b, w, h, angle, draw)
  }
  function label(cn, en, y, v, w, h, light = false) {
    poster(0, y, v, w, h, (g, width, height) => {
      g.fillStyle = light ? '#f4e6c9' : '#163b48'
      g.fillRect(0, 0, width, height)
      g.fillStyle = light ? '#863d27' : '#ffce80'
      g.fillRect(0, 0, width * 0.012, height)
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.font = 'bold ' + Math.min(height * 0.5, width * 0.93 / cn.length) + 'px "Microsoft YaHei", sans-serif'
      g.fillText(cn, width * 0.5, height * 0.365, width * 0.925)
      g.fillStyle = light ? '#643c2d' : '#fcf5de'
      g.font = '600 ' + Math.min(height * 0.225, width * 1.43 / en.length) + 'px Arial'
      g.fillText(en.toUpperCase(), width * 0.5, height * 0.795, width * 0.92)
    })
  }
  return { point, block, solid, poster, label, kit, angle }
}

// Leave a real cutout around each 21.2 m hall. Glazed walls, doors and
// furnished-room furniture are provided by the interior builder.
function plinth(f, b, height, entries) {
  const { block, solid, point, kit } = f
  const { w, d, angle, id, kind, name, en } = b
  function base(u, v, width, depth) {
    if (width <= 0 || depth <= 0) return
    block(u, 2.005, v, width, 4.01, depth, kit.glass)
    solid(u, v, width, depth, height)
  }
  if (kind) {
    const half = 10.6
    const depth = 15.25
    const [x, z] = point(0, d / 2)
    entries.push({ id, name, en, kind, x, z, rot: angle, half, d: depth, base: 0.067 })
    const wing = w / 2 - half
    for (const s of both) base(s * (half + wing / 2), 0, wing, d)
    base(0, -depth / 2, 2 * half, d - depth)
  } else base(0, 0, w, d)
  block(0, 4.08, 0, w + 0.72, 0.14, d + 0.72, brass)
}

function glassLobby(f, w, v, door, tint = cream, spacing = 5.2) {
  const { block, solid, kit } = f
  const n = Math.max(2, Math.round(w / spacing / 2) * 2)
  for (let i = 0; i <= n; i++) {
    const u = (i / n - 0.5) * (w - 0.58)
    if (door && Math.abs(u) < 2.8) continue
    block(u, 2.03, v + 0.09, 0.56, 4.06, 0.65, kit.stone, tint)
    block(u, 0.26, v + 0.105, 0.65, 0.52, 0.71, ink)
    solid(u, v + 0.09, 0.56, 0.65, 4.06)
  }
}

// Covered gateway, green roof and the overlapping red terraces on the
// International Hall. Decorative openings are outside the doorway.
function internationalHall(f, b) {
  const { block, label, kit, point } = f
  const { w, d } = b
  block(0, 6.53, 0, w + 4, 4.82, d + 6, kit.stone, 0xf4dfb6)
  block(0, 4.17, 0, w + 4.1, 0.16, d + 6.2, 0x7d543a)
  block(0, 8.99, 0, w + 4.22, 0.18, d + 6.2, cream)
  block(0, 9.105, 0, w + 3.6, 0.1, d + 5.55, 0x9fba58)
  for (const s of both) {
    block(s * (w * 0.5 - 10), 2.1, 0, 0.62, 4.2, d + 1.37, kit.stone, stone)
    for (let i = -20; i <= 20; i++)
      block(i * 2.09, 6.49, s * (d * 0.5 + 3.014), 0.025, 4.76, 0.032, 0xbbae8f)
  }
  const depth = d / 2 + 3.06
  label('浙江大学“一带一路”国际医学院', 'International School of Medicine, Zhejiang University',
    7.31, depth, 19.82, 2.61, true)
  // Eight overlapping square terraces and a top-lit central skylight.
  for (let i = 0; i < 8; i++) {
    const span = 24 - i * 1.95
    const y = 9.31 + i * 0.346
    for (const side of both)
      block(-15.5 + side * span * 0.32, y, 3.8, span * 0.36, 0.355, span, i % 2 ? 0xae5334 : 0xb35c3e)
    block(-15.5, y, 3.8, span, 0.365, span * 0.66, 0xb55835)
  }
  const [x, z] = point(-15.5, 3.8)
  kit.cylinder(x, 12.08, z, 3.89, 4.07, 0.4, 0x703d29, 32)
  kit.cylinder(x, 12.31, z, 3.47, 3.67, 0.14, 0x729eaa, 32)
  for (const s of both) {
    block(16 + 11.8 * s, 9.315, -2, 0.74, 0.48, 23.8, stone)
    block(16, 9.315, -2 + s * 11.66, 24.23, 0.48, 0.61, stone)
  }
  block(16, 9.211, -2, 23, 0.12, 23, kit.glass)
  for (let i = -5; i <= 5; i++) block(16 + i * 2.18, 9.285, -2, 0.095, 0.12, 23.2, brass)
}

function library(f, b) {
  const { block, kit } = f
  const { w, d } = b
  block(0, 11.9, 0, w - 0.38, 15.5, d - 0.38, kit.glass)
  block(0, 19.63, 0, w + 1.35, 0.61, d + 1.35, cream)
  block(0, 20.99, 0, w - 3.55, 2.3, d - 3.55, kit.glass)
  block(0, 22.27, 0, w - 1.84, 0.35, d - 1.84, ink)
  block(0, 22.53, 0, w - 2.35, 0.2, d - 2.35, rust)
  block(0, 22.74, 0, 24.4, 0.3, 24.4, cream)
  block(0, 22.99, 0, 22.9, 0.28, 22.9, kit.glass)
  for (let i = -5; i <= 5; i++) block(i * 2.01, 23.21, 0, 0.17, 0.26, 22.6, 0x3e555d)
  f.poster(0, 5.15, d * 0.5 + 3.19, 10.75, 1.91, buildingPanel(b))
}

function libraryFace(f, w, v) {
  const { block, kit } = f
  const panels = Math.round(w / 4.3)
  for (let i = 0; i < panels; i++) {
    const span = (w - 0.38) / panels
    const u = span * (i - (panels - 1) * 0.5)
    block(u, 11.75, v - 0.09, span, 15.11, 0.24, kit.glass)
    block(u, 11.71, v + 0.14, 0.093, 14.92, 0.235, ink)
    for (const s of both)
      block(u + s * (span * 0.5 - 0.104), 11.74, v + 0.37, 0.2, 15.46, 1.08, 0xd0ab7a)
    for (let j = 0; j < 3; j++) {
      block(u, 8.12 + 3.85 * j, v + 0.02, span - 0.15, 0.26, 0.13, 0x45616b)
      block(u, 7.47 + 3.85 * j, v + 0.032, span - 0.15, 0.091, 0.14, 0x37474f)
    }
    block(u, 4.43, v + 0.18, span, 0.54, 1.41, brass)
    block(u, 19.09, v + 0.18, span, 0.5, 1.41, brass)
  }
}

// The lake elevation has a tapered gold cap, recessed balcony and a round
// detail. Use a glazed oculus, not a replica of the college's insignia.
function tower(f, b, {lamps,arch,rib}) {
  const { block, kit } = f
  const { x, z, w, d } = b
  block(0, 46.5, 0, w - 1, 84.8, d - 1, ink)
  block(0, 11.4, 0, w + 1.7, 1.04, d + 1.7, 0xefdbba)
  block(0, 88.71, 0, w + 1.84, 0.67, d + 1.84, 0xe4be81)
  const edge = Math.cos(PI/8)
  for (const [y,h,lower,upper,mat] of [
    [90.9,3.8,17.6,14.4,arch],[92.89,.22,14.55,14.55,rib],
  ]) {
    const body = new T.CylinderGeometry(upper/edge,lower/edge,h,8).rotateY(PI/8)
    kit.grouped(body.translate(x,y,z),mat)
  }
  const tilt = -Math.atan2(3.2,3.8)
  for (let n=0;n<8;n++) {
    const angle = PI*n/4
    const place = (shape,u,v,mat) => {
      const [a,c] = local(x,z,angle,u,v)
      kit.grouped(shape.rotateX(tilt).rotateY(angle).translate(a,90.9,c),mat,false)
    }
    for (let i=-4;i<=4;i++) {
      if (n%4===0 && Math.abs(i)<2) continue
      place(new T.BoxGeometry(.16,4.97,.21),i*1.45,16.08,lamps)
    }
    if (n%4===0) {
      place(new T.CircleGeometry(1.84,32),0,16.18,rib)
      place(new T.TorusGeometry(1.89,.19,6,32),0,16.3,lamps)
      for (let i=0;i<4;i++) place(new T.BoxGeometry(.11,3.56,.09).rotateZ(i*PI/4),0,16.32,lamps)
    }
  }
  for (const s of both) block(s * 3.45, 7.54, d * 0.5 + 1.07, 0.21, 1.68, 1.16, brass)
  block(0, 7.54, d * 0.5 + 1.57, 10.16, 2.01, 0.16, ink)
  f.poster(0, 7.54, d * 0.5 + 1.66, 10.1, 1.95, buildingPanel(b))
}

function arches(f, w, v, y, material, count) {
  for (let i = 0; i < count; i++) {
    const per = (w - 0.75) / count
    const [x, z] = f.point((i - (count - 1) * 0.5) * per, v + 0.21)
    const geo = new T.TorusGeometry(per * 0.5, 0.44, 6, 20, PI)
    f.kit.grouped(geo.rotateY(f.angle).translate(x, y, z), material)
  }
}

function towerFace(f, w, v, material, lamps) {
  const { block, kit } = f
  const n = 10
  block(0, 7.8, v - 0.29, w - 0.5, 7.43, 0.52, kit.glass)
  arches(f, w, v, 6.4, material, 5)
  block(0, 88.27, v + .72, w + .8, .22, .32, lamps)
  block(0, 10.92, v + .69, w + .8, .18, .33, lamps)
  for (let i = 0; i <= n; i++) {
    const span = (w - 0.75) / n
    const x = (i - n / 2) * span
    if (i % 2 === 0) {
      block(x, 5.25, v + .205, .83, 2.65, 1.34, cream)
      block(x, 6.39, v + .28, 1.09, .28, 1.46, brass)
    } else {
      for (const s of both) block(x+s*1.34,6.45,v+.11,.12,4.92,.21,ink)
      block(x,6.42,v+.12,5.4,.16,.27,ink)
      block(x,8.22,v+.12,.12,3.6,.27,ink)
    }
    block(x, 50.48, v, 0.51, 77.53, 1.64, kit.stone, 0xf5e5c5)
    block(x - 0.14, 50.48, v + 0.87, 0.22, 77.45, 0.19, brass)
    if (i === n) continue
    for (let j = 0; j < 17; j++) {
      const y = 14.27 + j * 4.39
      block(x + span / 2, y, v - 0.22, span - 0.37, 3.65, 0.63, kit.glass)
      block(x + span / 2, y, v + 0.17, 0.078, 3.65, 0.18, ink)
      block(x + span / 2, y - 1.85, v + 0.16, span - 0.31, 0.15, 0.48, 0xe2d1af)
    }
    block(x + span / 2, 87.79, v - 0.14, span, 1.32, 1.31, 0xe2d2b6)
  }
}

function upper(f, b, h, rib) {
  const { block, kit } = f
  const { type, w, d } = b
  if (type === 'admin') {
    // The three upper floors project over a sheltered red-brick base.
    block(0, (h+4.15)/2, 0, w+3.16, h-4.15, d+3.16, kit.glass)
    for (const y of [4.29,h-.06]) block(0, y, 0, w+4.21, .55, d+4.21, cream)
    block(0, h+.3, 0, w-1.32, .23, d-1.32, 0x606a6e)
    return
  }
  if (type === 'market') {
    block(0, 4.8, 0, w + 0.62, 1.32, d + 0.63, kit.stone, 0xe8e0d2)
    block(0, 5.63, 0, w + 0.94, 0.41, d + 0.94, cream)
    block(0, 5.91, 0, w, 0.14, d, 0x789261)
    for (let i = 0; i < 5; i++)
      block(19, 6.03, 3.26 * i - 6.52, 26, 0.2, 0.34, 0x60473b)
    return
  }
  if (type === 'court') {
    // Four stone wings around a sunken rooftop court.
    for (const s of both) {
      block(0, (h + 4.15) / 2, s * (d / 2 - 7.6), w, h - 4.15, 15.2, kit.stone, stone)
      block(s * (w / 2 - 7.6), (h + 4.15) / 2, 0, 15.2, h - 4.15, d - 30.4, kit.stone, stone)
      kit.roof(...roofArgs(f, 0, h, s * (d / 2 - 7.6), w + 1.35, 16.35, 3.52))
      kit.roof(...roofArgs(f, s * (w / 2 - 7.6), h, 0, 16.27, d + 1.32, 3.47))
    }
    block(0, 4.28, 0, w - 30, 0.21, d - 30, 0x63955a)
    return
  }
  if (type === 'arena') {
    block(0, 11.25, 0, w, 14.25, d, kit.glass)
    // Sawtooth ridges and a row of north-facing clerestories.
    for (let i = 0; i < 12; i++) {
      const span = w / 12
      const u = (i - 5.5) * span
      const [x,z] = f.point(u, 0)
      const roof = new T.BoxGeometry(span * 1.17, 0.31, d + 4.4)
        .rotateZ(-0.49).rotateY(f.angle).translate(x,20.39,z)
      kit.grouped(roof, rib)
      block(u - span / 2, 19.97, 0, 0.25, 3.43, d + 1.75, kit.glass)
      block(u - span / 2, 21.86, 0, 0.35, 0.27, d + 4.26, cream)
    }
    return
  }
  if (type === 'screen') {
    block(0, (h + 4.15) / 2, 0, w, h - 4.15, d, kit.glass)
    for (let i = -5; i <= 5; i++)
      block(i * w / 11, h + 0.11, 0, 3.18, 0.33, d, 0x4b5654)
    for (let i = -27; i <= 27; i++)
      block(0, h + 0.43, i * d / 55, w, 0.45, 0.41, 0xa9745c)
    return
  }
  const stoneBuilding = ['home','forum','academy','training'].includes(type)
  const mat = stoneBuilding ? kit.stone : kit.glass
  block(0, (h + 4.15) / 2, 0, w, h - 4.15, d, mat)
  if (type === 'forum' || type === 'training') {
    kit.roof(b.x, h, b.z, w + 1.21, d + 1.21, type === 'forum' ? 5.32 : 2.62, f.angle)
    block(0, h - 0.02, 0, w + 1.5, 0.57, d + 1.5, cream)
    return
  }
  if (type === 'home') {
    const top = (h - 4.15) / (b.floors - 1)
    block(0, h - top / 2, 0, w + 0.1, top, d + 0.1, 0x5c646f)
    block(0, h + 0.06, 0, w + 0.44, 0.27, d + 0.44, 0x404855)
    return
  }
  block(0, h + 0.11, 0, w + 1.68, 0.48, d + 1.68, type === 'street' ? 0x422f2c : cream)
  block(0, h + 0.38, 0, w + 0.92, 0.14, d + 0.92, 0x637578)
  if (type === 'academy') return
  block(2, h + 1.47, -3, w * 0.26, 2.16, d * 0.32, 0x9eaaa8)
  for (const s of both)
    for (let n = 0; n < 4; n++)
      block(-9 + n * 6, h + 0.75, s * 0.33 * d, 4.9, 0.42, 3.2, 0x33515e)
}

function roofArgs(f, u, y, v, w, d, rise) {
  const [x, z] = f.point(u, v)
  return [x, y, z, w, d, rise, f.angle]
}

// Tilt steel supports around the local Z axis before rotating into the
// building frame. The splayed bays give the sports hall its sail profile.
function arenaFace(f, w, v, rib, door) {
  const { block, kit } = f
  const n = Math.round(w / 8)
  const span = w / n
  block(0, 18.55, v + 0.53, w + 2.52, 1.18, 2.93, 0xbcc6c4)
  block(0, 17.26, v + 0.96, w, 0.85, 0.49, navySteel)
  for (let i = 0; i < n; i++) {
    const u = span * (i - (n - 1) * 0.5)
    const middle = door && Math.abs(u) < 17
    const height = middle ? 10.1 : 13.45
    const y = middle ? 10.24 : 10.69
    block(u, y, v + 0.145, span, height, 0.21, 0x73301e)
    for (let j = -7; j <= 7; j++)
      block(u + span * j / 15, y, v + 0.51, 0.215, height, 0.67, j % 2 ? 0xc46643 : 0xad5134)
    if (middle) {
      block(u, 16.97, v + 0.89, span, 0.61, 0.42, cream)
      continue
    }
    for (const s of both) {
      const [x,z] = f.point(u + s * span / 4, v + 1.27)
      const geo = new T.BoxGeometry(0.69, Math.hypot(17.98, span / 2), 1.26)
        .rotateZ(-s * Math.atan2(span / 2,17.98)).rotateY(f.angle).translate(x,9.02,z)
      kit.grouped(geo,rib)
    }
    f.solid(u, v + 0.88, 0.67, 1.74, 18)
  }
}

const navySteel = 0x495866

// The perforations are drawn once on an opaque backing. Separate columns
// and alternating brick rows preserve relief at walking distance.
function brickScreen() {
  const map = canvasMap(288, 192, (g) => {
    g.fillStyle = '#38272b'
    g.fillRect(0,0,288,192)
    for (let j = 0; j < 12; j++) {
      for (let i = 0; i < 3; i++) {
        const u = i * 96 + j % 2 * 33
        g.fillStyle = ['#c66d53','#af5641','#984732'][(i + j) % 3]
        g.fillRect(u, j * 16, 62, 14)
        g.fillStyle = '#e29876'
        g.fillRect(u, j * 16, 62, 2)
      }
    }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(2.85,1.85)
  return new T.MeshLambertMaterial({ map })
}

function administrativeFace(f,w,v,h,door) {
  const {block,kit} = f
  const piers = Math.round(w/10.4)*2
  for (let i=0;i<piers;i++) {
    const span = (w-.58)/piers
    const u = span*(i-(piers-1)/2)
    if (door && Math.abs(u)<12) continue
    for (const side of both) {
      block(u+span*.347*side,2.03,v+.08,span*.223,4.06,.2,kit.brick,0xbc7057)
      block(u+span*.218*side,2.03,v+.16,.14,4.06,.24,0x573c33)
    }
    block(u,3.73,v+.19,span-.46,.65,.42,0x692d25)
  }
  const n = Math.round((w+3)/3.56)
  const span = (w+3.45)/n
  for (let i=0;i<=n;i++) {
    const u = span*(i-n/2)
    block(u,(h+4.1)/2,v+1.69,.13,h-4.1,.41,0x83909a)
    for (let j=0;j<3;j++) {
      const height = (h-4.25)/3
      const shift = j%2 && i<n ? span*.36 : 0
      block(u+shift,4.24+(j+.5)*height,v+1.88,.19,height*.88,.34,cream)
    }
  }
  for (let j=1;j<3;j++) {
    const y = 4.2+j*(h-4.2)/3
    block(0,y,v+1.7,w+3.74,.18,.31,0x556479)
    block(0,y+.17,v+1.77,w+3.81,.12,.33,cream)
  }
}

// Long recessed ribbons of glass, interrupted by offset bronze screens.
// The solid ground floor still uses the existing colonnade and room door.
function galleryFace(f,w,v,h) {
  const {block} = f
  const n = Math.round(w/18)
  const span = (w+1.2)/n
  for (let i=0;i<n;i++) {
    const u = span*(i-(n-1)/2)
    const offset = [0,.82,-.25,.44][i%4]
    const a = 7.26+offset, b = 12.7-offset*.8
    for (const [low,high,tint] of [[4.15,a-.7,0x533a33],[a+.7,b-.7,0x76554a],[b+.7,h,0x4a3731]]) {
      block(u,(low+high)/2,v+.32,span,high-low,.87,tint)
      block(u,low+.08,v+.63,span,.16,.35,0x392f2d)
      block(u,high-.06,v+.65,span,.11,.29,0xad7952)
    }
    const panels = Math.round(span/2.36)
    for (let j=0;j<panels;j++) {
      const x = u + span*((j+.5)/panels-.5)
      block(x, (4.15+h)/2, v+.12, .15, h-4.15, .36, ink)
      block(x, (a+b)/2, v+.76, .08, b-a-1.55, .12, 0x573b33)
    }
  }
}

function facade(f, w, v, type, floors, h, materials, door) {
  const { arch, screen, rib } = materials
  const { block, kit } = f
  if (type === 'hall') return
  if (type === 'admin') return administrativeFace(f,w,v,h,door)
  if (type === 'street') return galleryFace(f,w,v,h)
  if (type === 'tower') return towerFace(f, w, v, arch, materials.lamps)
  if (type === 'library') return libraryFace(f, w, v)
  if (type === 'arena') return arenaFace(f, w, v, rib, door)
  if (type === 'market') {
    const n = Math.round(w / 4)
    for (let k = 0; k < n; k++) {
      const u = w / n * (k - (n-1)/2)
      if (door && Math.abs(u) < 12) continue
      block(u, 2.1, v + 0.23, w/n - 0.15, 3.95, 0.53, screen)
      block(u - w / n / 2, 2.1, v + 0.33, 0.21, 4.09, 0.46, navySteel)
    }
    block(0, 4.33, v, w + 1.22, 0.51, 1.27, 0xb2a592)
    return
  }
  if (type === 'dining') {
    const n = Math.round(w / 7.1)
    arches(f, w, v, 3.34, arch, n)
    for (let i = 0; i <= n; i++) {
      const u = (i/n - 0.5) * (w - 0.75)
      block(u, h/2 + 2.1, v + 0.19, 1.66, h-4.15, 0.66, kit.brick)
      for (const s of both)
        block(u + s * 0.97, h/2 + 3.18, v + 0.51, 0.25, h-6.28, 0.65, rust)
    }
    block(0, h - 0.45, v + 0.34, w + 1.99, 0.91, 1.71, rust)
    return
  }
  if (type === 'screen') {
    for (let i = 0; i < 5; i++)
      block(0, 5.37 + i * 3.91, v + 0.3, w + 1.22, 2.7, 1.04, i % 2 ? 0x9a563e : 0xad6747)
    return
  }
  if (['court','home','forum','academy','training'].includes(type)) {
    const n = Math.round(w / (type === 'home' ? 4.72 : 4.2))
    const span = (w - 1.69) / n
    const floorHeight = (h - 4.15) / (floors - 1)
    if (type === 'court') {
      arches(f, w, v, 2.86, arch, Math.round(w / 8))
      block(0, h - 0.21, v + 0.37, w + 0.92, 0.55, 0.77, cream)
    }
    if (type === 'forum' || type === 'training') {
      for (const s of both) {
        block(s*(w/2 - 0.5), h/2, v + 0.34, 1.38, h, 0.72, kit.stone, cream)
        block(s*(w/2 - 0.5), 0.37, v + 0.39, 1.81, 0.74, 0.82, stone)
      }
      for (const y of [4.56,h-1.13]) block(0, y, v + 0.22, w + 0.8, 0.39, 1.17, brass)
    }
    if (type === 'academy' && w > 32) {
      arches(f, w, v, 4.36, arch, Math.round(w / 8))
      block(0, 9.11, v + 0.34, w + 0.15, 0.62, 0.85, cream)
    }
    for (let i = 0; i < n; i++) {
      const u = (i - (n - 1) / 2) * span
      block(u - span / 2, (h + 4.12) / 2, v + 0.14, 0.27, h - 4.12, 0.39, stone)
      for (let j = 1; j < floors; j++) {
        const y = 4.15 + (j - 0.5) * floorHeight
        const windowHeight = floorHeight * (type === 'home' ? 0.79 : 0.7)
        const width = span * (type === 'home' ? 0.81 : 0.64)
        block(u, y, v + 0.073, width, windowHeight, 0.18, kit.glass)
        block(u, y, v + 0.204, 0.095, windowHeight, 0.12, ink)
        block(u, y - windowHeight / 2, v + 0.23, width + 0.25, 0.16, 0.55, cream)
      }
    }
    return
  }
  const n = Math.round(w / 4.2)
  for (let i = 0; i <= n; i++) {
    const u = (i / n - 0.5) * (w - 0.43)
    const width = 0.16
    block(u, (h + 4.1) / 2, v + 0.27, width, h - 4.1, 0.64, cream)
  }
  for (let j = 1; j < floors; j++) {
    block(0, 4.54 + (j - 1) * (h - 4.15) / (floors - 1), v + 0.31, w + 0.6, 0.55, 0.81, cream)
  }
}

function doorway(f, b) {
  const { w, d, en, type } = b
  const v = d / 2
  const { block, solid } = f
  const span = Math.min(26, w - 1.2)
  block(0, 4.31, v + 1.36, span, 0.45, 3.54, type === 'street' ? 0x533d35 : ink)
  block(0, 4.57, v + 1.38, span + 0.09, 0.12, 3.56, brass)
  for (const side of both) {
    block(side * (span / 2 - 0.71), 2.13, v + 2.26, 0.38, 4.26, 0.38, ink)
    solid(side * (span / 2 - 0.71), v + 2.26, 0.44, 0.44, 4.26)
  }
  if (['library', 'tower'].includes(type)) return
  f.poster(0, 5.11, v + 3.19, Math.max(10.2, en.length*.61+1.8), type==='hall' ? 1.68 : 1.9, buildingPanel(b))
}

export function buildDistrict(kit, scene, campus) {
  const entries = []
  const materials = {
    lamps: new T.MeshPhongMaterial({ color: 0xfffae1, emissive: 0xffbd5c }),
    arch: new T.MeshLambertMaterial({ color: 0xe8d7b5 }),
    rib: new T.MeshLambertMaterial({ color: 0xc0cbd0 }),
    screen: brickScreen(),
  }
  function wing(b, extension = false) {
    const { x, z, angle, w, d, type, floors, kind, height } = b
    const f = frame(kit, x, z, angle)
    const roofRise = { court: 3.52, forum: 5.32, training: 2.62, home: 0.21, market: 0, arena: 0 }[type] ?? 0.45
    const cornice = height - roofRise
    plinth(f, b, height, entries)
    if (type === 'hall') internationalHall(f, b)
    else if (type === 'library') library(f, b)
    else if (type === 'tower') tower(f, b, materials)
    else upper(f, b, cornice, materials.rib)
    for (let i = 0; i < 4; i++) {
      if (extension && i === 2) continue
      const side = frame(kit, x, z, angle + PI * i / 2)
      const width = i % 2 ? d : w
      const front = (i % 2 ? w : d) / 2
      const door = i === 0 && kind
      glassLobby(side, width, front, door, cream,
        type === 'court' ? 8 : type === 'tower' ? 7.2 : 5.2)
      facade(side, width, front, type, floors, cornice, materials, door)
    }
    if (!extension) doorway(f, b)
  }
  for (const b of campus.data.buildings) {
    if (!b.court) {
      wing(b)
      continue
    }
    const f = frame(kit, b.x, b.z, b.angle)
    const { wing: width, recess } = b.court
    const [x, z] = f.point(0, -recess / 2)
    wing({ ...b, x, z, d: b.d - recess })
    for (const sign of both) {
      const [x, z] = f.point(sign * (b.w - width) / 2, (b.d - recess) / 2)
      wing({ ...b, x, z, kind: null, w: width, d: recess }, true)
    }
  }
  const commons = buildCommons(kit, scene, campus, frame, materials.lamps)
  return { entries, commons }
}
