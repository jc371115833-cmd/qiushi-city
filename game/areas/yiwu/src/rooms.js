import { language, tr } from './language.js'
import { PI, local } from '../../../engine/scene/kit.js'
import { furnish } from './furniture.js'
import { buildingPanel, galleryPanel } from './wayfinding.js'
export const programs = {
  teaching: ['国际医学讲堂', '教学研讨室', 'TEACHING', 0x1f6f78],
  exchange: ['世界问候展', '伙伴城市展', 'GLOBAL COMMONS', 0x285574],
  lab: ['光学互动室', '数字影像室', 'IMAGING', 0x137270],
  student: ['社团活动室', '文创工坊', 'STUDENT SQUARE', 0xb45635],
  dorm2: ['晨曦寝室', '宿舍自习室', 'STUDENT RESIDENCE E', 0x317a62],
  reading: ['期刊阅览室', '开架书库', 'LIBRARY', 0x235362],
  canteen: ['家常风味', '面点小食', 'DINING', 0x345c4a],
  office: ['访客接待', '综合办公室', 'ADMINISTRATION', 0x305065],
  hotel: ['交流中心前台', '标准客房', 'HOSPITALITY', 0x77513e],
  sport: ['体能训练室', '乒乓球室', 'SPORTS', 0x2e4e74],
}
export const programsEn = {
  teaching: ['Lecture Hall', 'Seminar Room'],
  exchange: ['World Greetings', 'Partner Cities'],
  lab: ['Optics Studio', 'Digital Imaging'],
  student: ['Club Room', 'Craft Studio'],
  dorm2: ['Sunrise Room', 'Study Room'],
  reading: ['Periodicals', 'Open Stacks'],
  canteen: ['Home Cooking', 'Snack Bar'],
  office: ['Reception', 'Main Office'],
  hotel: ['Front Desk', 'Guest Room'],
  sport: ['Fitness Room', 'Table Tennis'],
}
export const doorNumbers = ['101','102']
export const roomLabels = kind => language.english ? programsEn[kind] : programs[kind]

// Some visitors use literal English translations of the Chinese signs.
// Search accepts those, as well as the titles in the school’s English map.
const alternatives = {
  2: ['Sports Center', 'Gym'], 5: ['Dining Hall', 'Cafeteria'],
  6: ['Student Street'], 12: ['Hospitality'], 13: ['Training Center'],
  14: ['IT Center', 'Information Center'], 15: ['Administration'], 16: ['Global Commons'],
  20: ['Research Avenue'],
}
export function entryAliases(entry) {
  const aliases = [entry.name, entry.en, ...(alternatives[entry.id] ?? [])]
  if (entry.kind) aliases.push(...programs[entry.kind].slice(0, 2), ...programsEn[entry.kind])
  const residence = entry.en.match(/^Student Residence ([A-E])$/)
  if (residence) aliases.push('Residence Hall ' + residence[1], 'Dorm ' + residence[1])
  const lab = entry.en.match(/^Research Lab ([A-D])$/)
  if (lab) aliases.push('Research Building ' + lab[1])
  return aliases
}
const normalize = value => value.normalize('NFKC').toLowerCase().replace(/\s+/g, '')
export function matchesEntry(entry, query) {
  const input = normalize(query)
  // The college's map numbers skip sites without playable interiors. Match
  // a whole number first so that searching for 1 cannot also return 12–19.
  const number = input.match(/^(?:#|no\.?|building|bldg\.?|校图)?(\d+)(?:号楼?|[·,])?/)
  if (number && Number(number[1]) !== entry.id) return false
  const needle = number ? input.slice(number[0].length) : input
  if (!needle) return true
  return entryAliases(entry).some(alias => normalize(alias).includes(needle))
}

export function pointAt(entry, x, z) {
  return local(entry.x, entry.z, entry.rot, x, z)
}
export function relative(entry, x, z) {
  return local(0, 0, -entry.rot, x - entry.x, z - entry.z)
}
export function insideEntry(entry, x, z) {
  return z <= 0 && z >= -entry.d && Math.abs(x) < entry.half
}
export function roomName(e, x, z) {
  if (z < -5 && Math.abs(x) > 2.3) return roomLabels(e.kind)[Number(x > 0)]
  return z < -5 ? tr('走廊','Hallway') : tr('一层门厅','Lobby')
}

// The same local coordinates drive the mesh and its walking boundaries.
export function fitRoom(k, e, m) {
  const { box: B, cylinder: C, obstacle: hit, poster: print } = k
  const { kind, half: H, d: D } = e
  const [left, right, , accent] = programs[kind]
  const entrancePanel = buildingPanel(e,'#'+accent.toString(16).padStart(6,'0'))
  const brass = 0xbd955d,
    edge = 0x27363d,
    ivory = m.plaster || 0xf1ede5,
    pane = 0xf9f7f2
  const oak = m.wood,
    lamp = m.lit
  const both = [-1, 1]
  function wall(x, z, w, d, color = ivory, h = 3.86) {
    B(x, h / 2, z, w, h, d, color)
    hit(x, z, w, d, 0, h)
  }
  function trim(x, z, w, d, rot = 0) {
    B(x, 0.078, z, w, 0.156, d, edge, rot)
    B(x, 0.17, z, w, 0.018, d, brass, rot)
  }
  function line(x, z, w, d) {
    B(x, 3.785, z, w + 0.095, 0.08, d + 0.1, edge)
    B(x, 3.733, z, w, 0.035, d, lamp)
  }
  function bench(x, z) {
    B(x, 0.42, z, 2.55, 0.14, 0.58, oak)
    B(x, 0.78, z - 0.235, 2.55, 0.58, 0.085, oak)
    B(x, 0.55, z + 0.035, 2.42, 0.14, 0.45, accent)
    for (const s of both) B(x + s * 1.02, 0.19, z, 0.13, 0.38, 0.48, edge)
    hit(x, z, 2.62, 0.66, 0, 1.07)
  }
  function plant(x, z) {
    C(x, 0.31, z, 0.285, 0.227, 0.62, 0xb5b2a4, 12)
    C(x, 0.63, z, 0.288, 0.295, 0.06, 0x655448, 12)
    for (let i = 0; i < 11; i++) {
      const a = i * 2.4,
        h = 0.59 + 0.19 * Math.sin(i)
      C(x + Math.cos(a) * 0.13, 0.63 + h / 2, z + Math.sin(a) * 0.13, 0.046, 0.024, h, 0x425f34, 5)
      C(
        x + Math.cos(a) * 0.21,
        0.67 + h,
        z + Math.sin(a) * 0.21,
        0.019,
        0.125,
        0.43,
        0.5 < Math.sin(i * 3) ? 0x71934b : 0x476c39,
        6,
      )
    }
    hit(x, z, 0.51, 0.5, 0, 1.25)
  }
  function lightPanel(x, y, z, w, h, title, caption, rot = 0, color = accent) {
    print(x, y, z, w, h, rot, (g, W, L) => {
      g.fillStyle = '#' + color.toString(16).padStart(6, '0')
      g.fillRect(0, 0, W, L)
      g.fillStyle = '#edbf79'
      g.fillRect(0, 0, W * 0.018, L)
      g.textBaseline = 'middle'
      g.textAlign = 'center'
      g.fillStyle = '#fff'
      const size = Math.min(L * 0.49, (W * 0.83) / title.length)
      g.font = '600 ' + size + 'px Microsoft YaHei, sans-serif'
      g.fillText(title, W * 0.508, L * 0.365)
      g.fillStyle = '#e8dcc8'
      g.font = '500 ' + Math.min(L * 0.206, (1.48 * W) / caption.length) + 'px Arial'
      g.fillText(caption, W * 0.508, L * 0.77)
    })
  }
  // Glazed entry front. Moving glass leaves and frames use the separate door group.
  function entrance(half, opening, high) {
    const span = half - opening,
      count = Math.max(1, Math.round(span / 1.66))
    for (let s of both) {
      const u = (half + opening) * 0.5 * s
      wall(u, -0.045, span, 0.15, m.window, high)
      B(u, 0.244, -0.046, span, 0.49, 0.242, k.stone)
      B(u, 0.518, -0.045, span, 0.065, 0.28, edge)
      for (let j = 0; j <= count; j++)
        B(s * (opening + (j * span) / count), high / 2, -0.046, 0.095, high, 0.23, edge)
      for (let y of [1.08, 2.93, 3.52]) B(u, y, -0.047, span, 0.073, 0.21, edge)
      B(u, 1.215, -0.046, span, 0.078, 0.157, m.frost)
    }
    B(0, (high + 2.87) / 2, 0, 2 * opening + 0.22, high - 2.87, 0.22, edge)
    B(0, 2.91, 0.126, 2 * opening + 0.32, 0.063, 0.065, brass)
    B(0, 2.87, -0.04, 2 * opening, 0.055, 0.25, lamp)
    print(0, 3.24, 0.12, 2 * opening, 0.56, 0, entrancePanel)
    lightPanel(0, 3.24, -0.12, 2 * opening, 0.56, '出口', 'EXIT', PI, 0x256d58)
    B(0, 0.009, -0.87, opening * 2.1, 0.016, 1.49, 0x41535a)
    for (let i = 0; i < 14; i++) B(0, 0.022, -0.23 - i * 0.095, opening * 2.03, 0.006, 0.018, 0x56676a)
  }
  const depth = D,
    high = 3.86
  B(0, -0.039, -depth / 2, 2 * H, 0.078, depth, m.tile)
  B(0, high + 0.059, -depth / 2, 2 * H, 0.11, depth, pane)
  entrance(H, 1.91, high)
  for (let s of both) {
    const x = s * (H - 0.09)
    wall(x, -depth / 2, 0.18, depth, ivory, high)
    trim(x - s * 0.113, -depth / 2, 0.09, depth)
  }
  // Room modules use the wall planes at ±4 and ±5 m as their references.
  for (const s of both) {
    const x = 6.4 * s
    const woodwork = kind.startsWith('dorm') || ['student', 'reading', 'exchange', 'hotel'].includes(kind)
    const lining = woodwork ? oak : 0xe4e2da
    const rail = woodwork ? brass : accent
    // A pair of real windows into the corridor leaves room for display boards.
    const glazed = ['student', 'teaching', 'lab', 'reading', 'office', 'sport', 'canteen'].includes(kind)
    if (glazed) {
      const u = s * 2.31
      hit(u, -10.13, 0.18, 10.22, 0, 3.86)
      B(u, 0.51, -10.13, 0.18, 1.02, 10.22, ivory)
      B(u, 3.3, -10.13, 0.18, 1.12, 10.22, ivory)
      B(u, 1.88, -10.13, 0.18, 1.72, 4.93, ivory)
      for (let j of both) {
        const z = -10.13 + j * 3.79
        B(u, 1.88, z, 0.18, 1.72, 2.64, m.window)
        B(u, 1.44, z, 0.191, 0.108, 2.64, m.frost)
        for (let y of [1.05, 2.33, 2.71]) B(u, y, z, 0.235, 0.073, 2.64, edge)
        for (let col of [-1, 0, 1]) B(u, 1.88, z + col * 1.291, 0.218, 1.72, 0.072, edge)
        B(u, 1, z, 0.308, 0.062, 2.68, rail)
      }
    } else wall(s * 2.31, -10.13, 0.18, 10.22)
    wall(x, -15.195, 8.13, 0.146)
    for (const side of both) {
      const u = x + side * 2.598
      wall(u, -5.025, 2.795, 0.177, ivory)
      trim(u, -4.92, 2.795, 0.075)
      B(x + side * 1.22, 1.42, -5.025, 0.125, 2.85, 0.28, oak)
      for (let j = 0; j < 12; j++) B(u - 0.984 + j * 0.179, 1.52, -4.913, 0.115, 2.7, 0.052, oak)
      B(u, 2.98, -4.91, 2.66, 0.055, 0.075, brass)
    }
    B(x, 3.3, -5.025, 2.5, 1.132, 0.189, ivory)
    B(x, 2.762, -5.025, 2.58, 0.116, 0.297, oak)
    B(x, 3.21, -4.895, 3.85, 0.752, 0.087, edge)
    lightPanel(
      x,
      3.21,
      -4.839,
      3.79,
      0.68,
      s === -1 ? left : right,
      doorNumbers[Number(s > 0)] + '   /   ' + programsEn[kind][Number(s > 0)].toUpperCase(),
    )
    lightPanel(x, 3.144, -5.128, 2, 0.44, '门厅', 'LOBBY', PI, 0x256d58)
    for (let i = 0; i < 5; i++) {
      const a = x + s * (1.74 + i * 0.13)
      B(a, 1.42, -5.182, 0.105, 2.81, 0.048, oak)
    }
    // Dado panels and mouldings, including a continuous return on the back wall.
    B(x, 0.527, -15.112, 8.05, 0.768, 0.04, lining)
    B(x, 0.949, -15.079, 8.05, 0.066, 0.073, rail)
    B(x, 0.888, -15.081, 8.05, 0.021, 0.055, edge)
    for (let j of both) {
      B(x + j * 3.978, 0.528, -10.13, 0.04, 0.765, 9.98, lining)
      B(x + j * 3.946, 0.949, -10.13, 0.067, 0.066, 9.98, rail)
      B(x + j * 3.951, 0.888, -10.13, 0.053, 0.021, 9.98, edge)
      for (let col = 0; col < 9; col++)
        B(x + j * 3.95, 0.516, -5.65 - col * 1.11, 0.025, 0.731, 0.018, woodwork ? 0x684637 : 0xb4b8b1)
      trim(x + j * 3.99, -10.13, 0.05, 9.98)
      for (let i = 0; i < 3; i++) line(x + j * 1.91, -6.91 - i * 3.21, 1.78, 0.4)
      B(x + j * 3.65, 3.63, -10.13, 0.59, 0.43, 10.04, pane)
      B(x + j * 3.326, 3.469, -10.13, 0.08, 0.072, 9.92, lamp)
    }
    trim(x, -15.092, 8.02, 0.068)
    B(x, 0.008, -10.124, 8.02, 0.016, 10.005, kind === 'lab' ? m.tile : oak)
    B(s * 2.191, 1.36, -10.13, 0.05, 2.72, glazed ? 4.93 : 10.13, accent)
    B(s * 2.13, 2.76, -10.11, 0.076, 0.058, 10.13, brass)
    for (let i = glazed ? 1 : 0; i < (glazed ? 3 : 4); i++) {
      const z = -6.55 - i * 2.34
      B(s * 2.11, 1.372, z, 0.11, 1.53, 1.32, ivory)
      B(s * 2.041, 1.372, z, 0.055, 1.37, 1.16, oak)
      galleryPanel(k,e.id,s,i,z)
    }
    // Recessed ventilation cassettes and pale ceiling joints.
    for (let i = 0; i < 9; i++) B(x, 3.855, -5.87 - i * 1.075, 6.73, 0.03, 0.012, 0xb6b0a7)
    for (let i = -2; i <= 2; i++) B(x + i * 1.25, 3.855, -10.13, 0.011, 0.03, 10, 0xb6b0a7)
    for (const z of [-8.26, -12.04]) {
      B(x, 3.794, z, 1.15, 0.117, 0.77, 0xe3dfd9)
      B(x, 3.73, z, 1.055, 0.018, 0.654, 0x747472)
      for (let j = -4; j <= 4; j++) B(x, 3.714, z + j * 0.071, 1.06, 0.032, 0.032, pane)
    }
    B(s * 1.98, 0.014, -depth / 2, 0.05, 0.025, depth, brass)
    line(s * 5.62, -2.53, 7.46, 0.105)
    for (let i = 0; i < 9; i++) B(s * (2.62 + i * 0.824), 3.53, -2.56, 0.116, 0.53, 4.96, oak)
    bench(s * 8.92, -4.254)
    plant(s * 9.83, -1.51)
    plant(s * 3.18, -4.218)
  }
  for (let i = 0; i < 3; i++) line(0, -6.3 - i * 3.58, 0.69, 1.29)
  // Direction blades can be read from the open front door.
  const boardDepth = -4.32, boardY = 2.94, boardWidth = 4.12, boardHeight = 0.68
  for (const s of both) B(s * 1.48, 3.58, boardDepth, 0.034, 0.625, 0.034, edge)
  B(0, boardY, boardDepth, boardWidth, boardHeight, 0.113, accent)
  print(0, boardY, boardDepth + 0.061, boardWidth, boardHeight, 0, (g, w, h) => {
    g.fillStyle = '#' + accent.toString(16).padStart(6, '0')
    g.fillRect(0, 0, w, h)
    // Centre each destination over its English caption. The same names
    // are searchable in Buildings and printed above each classroom door.
    g.textBaseline = 'middle'
    g.textAlign = 'center'
    for (const side of both) {
      const x = w * (0.5 + side * 0.207)
      g.fillStyle = '#fff'
      g.font = 'bold ' + Math.floor(h * 0.35) + 'px Microsoft YaHei, sans-serif'
      g.fillText(side < 0 ? left : right, x, h * 0.31, w * 0.34)
      g.fillStyle = '#f3e1bd'
      g.font = 'bold ' + Math.floor(h * 0.278) + 'px Arial, sans-serif'
      g.fillText(programsEn[kind][Number(side > 0)], x, h * 0.73, w * 0.34)
      g.fillStyle = '#fbd58e'
      g.font = 'bold ' + Math.floor(h * 0.49) + 'px Arial, sans-serif'
      g.fillText(side < 0 ? '←' : '→', w * (0.5 + side * 0.43), h * 0.47)
    }
    g.fillStyle = '#cda969'
    g.fillRect(w * 0.5, h * 0.16, 2, h * 0.68)
  })
  wall(0, -15.16, 4.58, 0.14, oak)
  print(0, 2.07, -15.073, 3.98, 1.18, 0, entrancePanel)
  bench(0, -14.47)
}
export function furnishedRoom(k, kind, s) {
  furnish(k, kind, s)
}
