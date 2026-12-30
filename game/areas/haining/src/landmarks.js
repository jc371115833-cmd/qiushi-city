import * as T from 'three'
import { drawInscription } from '../../../engine/scene/inscription.ts'
import { southGate } from './southGate.js'
import { canvasMap } from '../../../engine/scene/kit.js'
import { bridgeHeight, metres } from './model.js'
import { verses } from './festival.js'
import { byId } from './places.js'

// The stone frieze is part of the gate. Only the raised bronze strokes and
// their contact shadow sit on the transparent plane, even before fonts load.
function gateLetters(parent) {
  const map = canvasMap(1280, 192, (c) => {
    c.fillStyle = '#744435'
    c.shadowColor = '#38190ca8'
    c.shadowOffsetY = 6
    c.shadowBlur = 5
    drawInscription(c, 189, 98, 128, 300)
    c.shadowColor = 'transparent'
    const metal = c.createLinearGradient(0, 30, 0, 165)
    metal.addColorStop(0, '#c3864a')
    metal.addColorStop(0.43, '#8a4d29')
    metal.addColorStop(1, '#613119')
    c.fillStyle = metal
    drawInscription(c, 191, 94, 128, 300)
  })
  const letters = new T.Mesh(new T.PlaneGeometry(4.55, 0.6825),
    new T.MeshLambertMaterial({ map, transparent: true, depthWrite: false, alphaTest: 0.04 }))
  letters.position.set(southGate.x, southGate.inscriptionY, southGate.inscriptionZ)
  parent.add(letters)
}

function nameplate(parent, x, y, z, width, zh, en) {
  const map = canvasMap(1024, 168, (c) => {
    c.fillStyle = '#193b43'
    c.fillRect(0, 0, 1024, 168)
    c.strokeStyle = '#eac995'
    c.lineWidth = 4
    c.strokeRect(6, 6, 1012, 156)
    c.fillStyle = '#ffebbc'
    c.textAlign = 'center'
    c.font = 'bold 75px STSong, SimSun, serif'
    c.fillText(zh, 512, 90, 952)
    c.font = '30px Georgia, serif'
    c.fillText(en, 512, 136)
  })
  const mesh = new T.Mesh(new T.PlaneGeometry(width, width * 168 / 1024), new T.MeshBasicMaterial({ map }))
  mesh.position.set(x, y, z)
  parent.add(mesh)
}

function hands(parent) {
  const lit = new T.MeshBasicMaterial({ color: 0xffddb0 })
  const clocks = []
  // The bronze rim of Clock_Dress has radius 1.255 × 0.72. Keep the
  // inner tick marks and both moving hands clear of the light.
  const trim = new T.RingGeometry(0.879, 0.926, 60)
  const rim = new T.MeshBasicMaterial({ color: verses[1].color, toneMapped: false })
  for (let i = 0; i < 4; i++) {
    const face = new T.Group()
    face.rotation.y = i * Math.PI / 2
    face.position.set(382, 12.94 + (16.81 - 14.9) * 0.92, 324)
    face.translateZ(2.13)
    face.add(new T.Mesh(trim, rim))
    parent.add(face)
    clocks.push([0.49, 0.71].map((length, index) => {
      const hand = new T.Mesh(new T.BoxGeometry(index ? 0.036 : 0.056, length, 0.018).translate(0, length * 0.4, 0), lit)
      hand.position.z = 0.024 * index
      face.add(hand)
      return hand
    }))
  }
  let last = -1
  return (minute, night, solved) => {
    rim.visible = solved
    lit.color.set(night ? 0x26323c : 0xffddb0)
    if (!Number.isFinite(minute) || last === minute) return
    last = minute
    for (const [h, m] of clocks) {
      h.rotation.z = -minute * Math.PI / 360
      m.rotation.z = -minute * Math.PI / 30
    }
  }
}

const sites = [[309, bridgeHeight(-2) + 1.47, 320], [388.5, 1.42, 343], [456.5, 1.42, 290]]

function lanterns(parent, kit) {
  const trim = new T.MeshStandardMaterial({ color: 0x9f642d, metalness: 0.52, roughness: 0.6 })
  const lamp = new T.SphereGeometry(0.239, 32, 18)
  const ribs = []
  for (let i = 0; i < 12; i++) {
    const longitude = i * Math.PI / 6
    const point = (angle) => [
      0.243 * Math.cos(angle) * Math.cos(longitude),
      0.309 * Math.sin(angle),
      0.243 * Math.cos(angle) * Math.sin(longitude),
    ]
    for (let j = -6; j < 6; j++) ribs.push(...point(j / 6), ...point((j + 1) / 6))
  }
  const frame = new T.BufferGeometry()
  frame.setAttribute('position', new T.Float32BufferAttribute(ribs, 3))
  const wire = new T.LineBasicMaterial({ color: 0x85301c })
  const stem = new T.CylinderGeometry(0.013, 0.013, 0.14, 6)
  // Bronze arm bolted to the east parapet, with a clear walking lane below.
  const pole = new T.Mesh(new T.CylinderGeometry(0.035, 0.058, 1.4, 9), trim)
  pole.position.set(309, bridgeHeight(-2) + 1.3, 319.58)
  const arm = new T.Mesh(new T.BoxGeometry(0.084, 0.084, 0.57), trim)
  arm.position.set(309, bridgeHeight(-2) + 1.91, 319.81)
  parent.add(pole, arm)
  const collar = new T.CylinderGeometry(0.137, 0.134, 0.056, 20)
  const tassel = new T.CylinderGeometry(0.014, 0.045, 0.203, 7)
  return sites.map(([x, y, z]) => {
    const group = new T.Group()
    group.position.set(x, y, z)
    const silk = new T.MeshStandardMaterial({ color: 0xe25d36, roughness: 0.7, emissive: 0xff5d15 })
    const body = new T.Mesh(lamp, silk)
    body.scale.y = 1.28
    const line = new T.Mesh(stem, trim)
    line.position.y = 0.35
    group.add(body, line, new T.LineSegments(frame, wire))
    for (const sign of [-1, 1]) {
      const rim = new T.Mesh(collar, trim)
      rim.position.y = sign * 0.268
      group.add(rim)
    }
    const end = new T.Mesh(tassel, trim)
    end.position.y = -0.389
    group.add(end)
    parent.add(group)
    kit.trailLights.push({
      x: x * metres, y: y * metres, z: z * metres, size: 4.6, diameter: 5.8,
      base: (x === 309 ? bridgeHeight(-2) + 0.015 : 0.142) * metres,
    })
    return { group, silk }
  })
}

function bridgeChain(parent) {
  const dots = new T.InstancedMesh(new T.SphereGeometry(0.093, 8, 6),
    new T.MeshBasicMaterial({ color: 0xffce75, toneMapped: false }), 42)
  const matrix = new T.Matrix4()
  const lamps = new T.Group()
  const rails = []
  for (let i = 0; i < 42; i++) {
    const z = (i % 21 - 10) * 5
    const x = i < 21 ? 305 : 309
    dots.setMatrixAt(i, matrix.makeTranslation(x, bridgeHeight(z) + 0.927, 322 + z))
    for (let k = 0; k < 5 && z < 50; k++) {
      const t = z + k
      rails.push(x, bridgeHeight(t) + 0.642, 322 + t, x, bridgeHeight(t + 1) + 0.642, 323 + t)
    }
  }
  const line = new T.BufferGeometry()
  line.setAttribute('position', new T.Float32BufferAttribute(rails, 3))
  lamps.add(dots, new T.LineSegments(line, new T.LineBasicMaterial({ color: 0xffce75, toneMapped: false })))
  parent.add(lamps)
  return lamps
}

function celebration(parent, runs) {
  const colors = [0xeff2cb, 0xdd714b, 0x60adac, 0xe1af43]
  const positions = [], tints = [], strings = [], bulbs = []
  const college = byId('college')
  for (const { x, z, span, y } of runs) {
    const line = (u, dip = 0) => [x + u * span, y - 1.84 * (1 - u * u) - dip, z]
    const count = Math.round(span * 2)
    for (let j = 0; j < count; j++) {
      const a = j * 2 / count - 1, b = (j + 1) * 2 / count - 1
      positions.push(...line(a), ...line(b), ...line((a + b) / 2, 0.64))
      strings.push(...line(a), ...line(b))
      if (x === college.x && j % 2 === 1) bulbs.push(line(a))
      const tint = new T.Color(colors[j % colors.length])
      for (let k = 0; k < 3; k++) tints.push(tint.r, tint.g, tint.b)
    }
  }
  const geometry = new T.BufferGeometry()
  const cloth = new T.Float32BufferAttribute(positions, 3).setUsage(T.DynamicDrawUsage)
  geometry.setAttribute('position', cloth)
  geometry.setAttribute('color', new T.Float32BufferAttribute(tints, 3))
  const flags = new T.Mesh(geometry, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }))
  const cord = new T.BufferGeometry()
  cord.setAttribute('position', new T.Float32BufferAttribute(strings, 3))
  const lights = new T.InstancedMesh(new T.SphereGeometry(0.072, 8, 6),
    new T.MeshBasicMaterial({ color: verses[2].color, toneMapped: false }), bulbs.length)
  const matrix = new T.Matrix4()
  bulbs.forEach(([x, y, z], i) => lights.setMatrixAt(i, matrix.makeTranslation(x, y, z)))
  parent.add(lights, flags, new T.LineSegments(cord, new T.LineBasicMaterial({ color: 0x583e2e })))
  // Keep the two upper corners of every pennant attached to the cord.
  return (t, solved) => {
    lights.visible = solved
    if (!flags.visible) return
    for (let i = 2; i < cloth.count; i += 3) {
      cloth.setZ(i, positions[i * 3 + 2] + 0.14 * Math.sin(2.6 * t + i * 0.24))
    }
    cloth.needsUpdate = true
  }
}

export function landmarks(parent, kit, runs) {
  gateLetters(parent)
  for (const [x, z, zh, en] of [[458, 306.5, '惟学书院', 'WEIXUE'], [515, 306.5, '来同书院', 'LAITONG'], [500, 380.5, '观通书院', 'GUANTONG']]) {
    nameplate(parent, x, 2.68, z + 0.25, 3.69, zh, en)
  }
  const clock = hands(parent), chain = bridgeChain(parent), lamps = lanterns(parent, kit), flags = celebration(parent, runs)
  return (minute, t, best, night) => {
    clock(minute, night, !!best[1])
    chain.visible = best.every(Boolean)
    flags(t, !!best[2])
    for (const [i, { group, silk }] of lamps.entries()) {
      group.rotation.z = Math.sin(t * 1.6 + i) * 0.077
      silk.color.set(best[i] ? verses[i].color : 0xdb4529)
      silk.emissive.set(best[i] ? verses[i].color : 0xff5d15)
      silk.emissiveIntensity = best[i] ? 1.25 : night ? 0.73 : 0.23
    }
  }
}
