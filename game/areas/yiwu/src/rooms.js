import { fitRoom as fitPair, pairName } from '../../../engine/scene/rooms.js'
import { language, tr } from './language.js'
import { buildingPanel, galleryPanel } from './wayfinding.js'
export { insideFloor as insideEntry, pointAt, relative } from '../../../engine/scene/rooms.js'
export { furnish as furnishedRoom } from './furniture.js'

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
export const doorNumbers = ['101', '102']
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

export function roomName(e, x, z) {
  return pairName(roomLabels(e.kind), x, z, tr('走廊', 'Hallway'), tr('一层门厅', 'Lobby'))
}

function bilingualBoard({ box: B, poster: print }, [left, right, , accent], kind) {
  const both = [-1, 1], edge = 0x27363d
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
}

export function fitRoom(k, e, m) {
  const { kind } = e
  const program = programs[kind]
  const color = '#' + program[3].toString(16).padStart(6, '0')
  return fitPair(k, e, m, {
    program,
    finish: ({ reading: 'library', exchange: 'history' })[kind] ?? kind,
    entrancePanel: buildingPanel(e, color),
    doorCaptions: doorNumbers.map((number, i) => number + '   /   ' + programsEn[kind][i].toUpperCase()),
    galleryPanel,
    directions: bilingualBoard,
  })
}
