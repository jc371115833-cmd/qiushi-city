import { PI } from '../../../engine/scene/kit.js'
import {
  fitRoom as fitPair, insideEntry as insideCorridor, insideFloor, pairName, roomShell,
} from '../../../engine/scene/rooms.js'
import { donghaiPrograms, furnishDonghai } from './donghai.js'
import { buildHall } from './halls.js'
import { furnishLab } from './labRooms.js'
import { furnish } from './furniture.js'
import { buildMarket } from './market.js'
export { pointAt, relative } from '../../../engine/scene/rooms.js'

// Coordinates in each entry are relative to its threshold. Negative Z leads in.
export const labs = {
  engineering: ['自循环水槽', '深海压力筒', 'MARINE ENGINEERING', 0x264c69],
  harbor: ['港口沙盘', '海岸波浪水槽', 'COASTAL ENGINEERING', 0x2c6c74],
  science: ['海洋地质', '海洋观测仪器', 'OCEAN SCIENCE', 0x315c69],
  robot: ['水下机器人', '无人艇工坊', 'OCEAN ROBOTICS', 0x275678],
  workshop: ['模型加工', '仪器标定', 'MODEL WORKSHOP', 0x784e34],
  fluid: ['地球物理流体转台', '流场观测室', 'FLUID MECHANICS', 0x175958],
}
export const programs = {
  ...labs,
  ...donghaiPrograms,
  round: ['操纵性水池', '回转桥观测区', 'MANOEUVRING BASIN', 0x0e5177],
  acoustic: ['消声水池', '水听器测量区', 'ACOUSTIC TANK', 0x2d4364],
  coastal: ['大型断面水槽', '环形水槽', 'COASTAL FLUMES', 0x1b635e],
  library: ['海洋文献阅览室', '开架书库', 'LIBRARY', 0x235362],
  teaching: ['海洋物理教室', '教学研讨室', 'LEARNING', 0x255877],
  lab: ['海洋观测实验室', '海洋工程实验室', 'RESEARCH', 0x21666b],
  student: ['社团活动室', '文创工坊', 'STUDENT CENTRE', 0x28676b],
  dorm2: ['晨曦寝室', '宿舍自习室', 'RESIDENCE', 0x6d5648],
  dorm3: ['拾光寝室', '交流休闲室', 'RESIDENCE', 0x31596b],
  dorm4: ['望海寝室', '自助洗衣房', 'RESIDENCE', 0x486456],
  dorm: ['听潮寝室', '追风寝室', 'RESIDENCE', 0x804b3f],
  canteen: ['家常风味', '面点小食', 'DINING', 0x345c4a],
  office: ['服务大厅', '综合办公室', 'ADMINISTRATION', 0x305065],
  history: ['校史展厅', '海洋学科展厅', 'EXHIBITION', 0x7c4034],
  medical: ['接待处', '校区医务室', 'HEALTH SERVICES', 0x217476],
  hotel: ['酒店前台', '标准客房', 'HOSPITALITY', 0x77513e],
  sport: ['体能训练室', '乒乓球室', 'SPORTS', 0x2e4e74],
  link: ['连廊休息区', '', 'LOUNGE', 0x255366],
  engineeringSide: ['海工楼庭院通道', '', 'MARINE ENGINEERING', 0x264c69],
  market: ['零食饮料', '文具日用', 'CAMPUS MARKET', 0x096553],
  gate: ['门房值班室', '', 'SOUTH GATE', 0x325269],
  tower: ['塔内门厅', '观景台', 'QIZHEN TOWER', 0x255366],
}

export function insideEntry(entry, x, z) {
  if (entry.hall || entry.kind === 'market' || entry.kind === 'engineeringSide') return insideFloor(entry, x, z)
  if (entry.kind === 'tower') return Math.hypot(x, z + 4) < 4.05
  return insideCorridor(entry, x, z)
}
export function roomName(e, x, z, deck = false) {
  if (e.kind === 'engineeringSide') return programs.engineeringSide[0]
  if (e.kind === 'market') {
    if (z < -11.9) return '冷藏饮品'
    if (z > -4.75) return x < -1.5 ? '收银区' : x > 2 ? '鲜果面包' : '入口'
    return programs.market[Number(x > 0)]
  }
  if (e.hall)
    return programs[e.kind][
      +(e.kind === 'coastal' ? x > 8 && z > -11 : e.kind === 'round' ? z < -e.d * 0.54 : x > 14)
    ]
  if (e.kind === 'tower') return programs.tower[+deck]
  if (e.kind === 'gate' || e.kind === 'link') return programs[e.kind][0]
  return pairName(programs[e.kind], x, z)
}

export function fitRoom(k, e, m) {
  const { kind, half: H, d: D } = e
  const program = programs[kind]
  const gate = kind === 'gate'
  const link = kind === 'link' || kind === 'engineeringSide'
  const depth = e.passage || gate || kind === 'market' ? D : 15.25
  if (!e.hall && !gate && !link && kind !== 'market' && kind !== 'tower') {
    const finish = labs[kind] ? 'lab' : kind
    return fitPair(k, e, m, { program, depth, finish, lining: finish === 'lab' ? 0xd0e2df : undefined })
  }

  const { box: B, cylinder: C, obstacle: hit } = k
  const [, , en, accent] = program
  const oak = m.wood, lamp = m.lit, both = [-1, 1]
  const { entrance, lobby, wall, line, plant, lightPanel, brass, edge, ivory } = roomShell(k, e, m, program)
  if (kind === 'tower') {
    const step = PI / 12
    for (let i = 1; i < 23; i++) {
      const a = (i + 0.5) * step
      const x = 3.94 * Math.sin(a),
        z = -4 + 3.94 * Math.cos(a)
      B(x, 1.8, z, 1.093, 3.6, 0.31, k.stone, a)
      for (const y of [0.34, 3.2]) B(x, y, z, 1.124, 0.22, 0.408, brass, a)
      hit(x, z, 1.1, 0.31, a, 3.6)
    }
    C(0, -0.067, -4, 4.13, 4.14, 0.134, 0xb7aca0, 48)
    C(0, 3.39, -4, 3.99, 3.99, 0.17, 0xdacdb6, 48)
    for (let j = 0; j < 12; j++) {
      const a = (j * PI) / 6
      B(Math.sin(a) * 2.9, 3.27, -4 + Math.cos(a) * 2.9, 0.86, 0.09, 0.105, lamp, a)
    }
    wall(0, -6.66, 3.42, 0.7, oak, 3.3)
    for (const s of both) {
      B(s * 1.028, 1.33, -6.19, 0.145, 2.66, 0.31, edge)
      B(s * 0.486, 1.276, -6.185, 0.95, 2.55, 0.13, 0x8798a2)
      B(s * 1.045, 1.46, -0.164, 0.12, 2.92, 0.25, edge)
    }
    lightPanel(0, 2.83, -6.06, 2.25, 0.48, '观景台 ↑', 'OBSERVATION DECK')
    lightPanel(0, 3, 0.031, 2.36, 0.59, '启真塔', en)
    B(0, 3, -0.085, 2.39, 0.62, 0.217, edge)
    plant(-2.49, -4.74)
    plant(2.49, -4.74)
    return
  }
  if (e.hall) {
    entrance(10.6, 1.91, 3.86)
    return buildHall(k, e, m)
  }
  const high = lobby(depth, gate)
  if (kind === 'market') {
    wall(0, -D + 0.09, H * 2, 0.18)
    buildMarket(k, m, e)
    return
  }
  if (gate) {
    wall(0, -D + 0.1, H * 2, 0.22, k.brick, high)
    B(0, 3.48, -2.37, 2.4, 0.08, 0.39, lamp)
    B(0, 0.49, -3.55, 4.1, 0.98, 0.59, oak)
    B(0, 1.03, -3.55, 4.26, 0.111, 0.71, ivory)
    hit(0, -3.55, 4.2, 0.7, 0, 1.2)
    for (let s of both) {
      B(s * 0.97, 1.25, -3.56, 0.08, 0.41, 0.09, edge)
      B(s * 0.97, 1.46, -3.56, 0.81, 0.47, 0.115, edge)
      B(s * 0.97, 1.46, -3.491, 0.73, 0.4, 0.017, 0x5a969d)
    }
    lightPanel(0, 2.21, -D + 0.23, 3.51, 0.89, '浙江大学舟山校区', 'ZHEJIANG UNIVERSITY  /  ZHOUSHAN')
    plant(-2.62, -2.39)
    return
  }
  // The remaining two layouts are the covered links through the campus.
  const signs = kind === 'engineeringSide' ? ['海洋工程', '深海探测', '流体力学'] : ['山 海', '求 是', '逐 浪']
  for (let i = 0; i < signs.length; i++) {
    for (let s of both) {
      const z = -2.57 - i * 3.7
      B(s * 3.91, 0.426, z, 0.77, 0.184, 2.53, oak)
      B(s * 4.27, 0.7, z, 0.12, 0.61, 2.5, accent)
      for (let j of both) B(s * 3.95, 0.19, z + j * 0.95, 0.58, 0.38, 0.16, edge)
      hit(s * 4.06, z, 0.89, 2.55, 0, 0.98)
      B(s * 4.58, 2.14, z, 0.15, 1.7, 2.6, oak)
      lightPanel(s * 4.494, 2.14, z, 2.44, 1.5, signs[i], 'ZHOUSHAN', (-s * PI) / 2)
    }
    line(0, -2.57 - i * 3.7, 3.71, 0.18)
  }
  for (let s of both) wall(s * 3.37, -D + 0.12, 2.81, 0.19)
  if (kind === 'engineeringSide') {
    for (const z of [-13.8, -17.15]) line(0, z, 3.71, 0.18)
    B(0, 3.38, -D + 0.075, 4.2, 0.94, 0.18, accent)
    lightPanel(0, 3.38, -D + 0.189, 3.74, 0.73, '海工楼庭院 ↑', 'COURTYARD', 0, accent)
    lightPanel(0, 3.38, -D - 0.046, 3.74, 0.73, e.name, 'EXIT', PI, 0x256d58)
  } else lightPanel(0, 3.17, -D + 0.16, 2, 0.47, '出口', 'EXIT', 0, 0x256d58)
}

export function furnishedRoom(k, kind, s) {
  if (donghaiPrograms[kind]) return furnishDonghai(k, kind, s)
  if (labs[kind]) return furnishLab(k, kind, s)
  furnish(k, kind, s)
}
