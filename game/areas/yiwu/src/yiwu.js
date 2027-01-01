import { courtFor } from '../../../gameplay/roaming/court.js'
import { local, random } from '../../../engine/scene/kit.js'
import { launches } from './kiteRules.js'

// Original game coordinates. The public campus plan establishes the order
// of the buildings around the lake. See docs/map/yiwu.md for the tradeoffs.
const { PI } = Math
const east = PI / 2, west = -east, north = PI, south = 0

function site(x, z, w, d, angle = 0) {
  const points = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => local(x, z, angle, a * w / 2, b * d / 2))
  return { x, z, w, d, angle, points }
}

// The IDs match the college's 22 numbered sites, from the library through
// Research Lab D. Only a subset of doors have playable interiors.
function house(id, name, en, type, x, z, w, d, angle, floors, height, kind) {
  const b = { id, name, en, type, floors, height, kind, ...site(x, z, w, d, angle) }
  if (type === 'academy' || (type === 'home' && id !== 10)) {
    const wing = type === 'academy' ? 15 : 9
    const recess = d * (type === 'academy' ? 0.59 : 0.57)
    b.court = { wing, recess }
    const side = w / 2 - wing
    const front = d / 2, back = front - recess
    b.points.splice(3, 0, ...[[side, front], [side, back], [-side, back], [-side, front]]
      .map(([u,v]) => local(x,z,angle,u,v)))
  }
  return b
}
const buildings = [
  house(1, '图书馆', 'Library', 'library', 0, -87, 66, 58, south, 4, 23, 'reading'),
  house(2, '体育中心', 'Sports Hall', 'arena', 0, 107, 76, 79, north, 2, 22, 'sport'),
  house(3, '教学楼 B', 'Learning and Teaching Building B', 'academy', -60, -227, 77, 63, south, 4, 19, 'teaching'),
  house(4, '教学楼 A', 'Learning and Teaching Building A', 'academy', -133, -157, 87, 68, east, 4, 19, 'teaching'),
  house(5, '食堂', 'Catered Hall', 'dining', -137, -73, 55, 67, east, 2, 13, 'canteen'),
  house(6, '学生街', 'Student Square', 'market', -127, 26, 66, 27, north, 1, 6, 'student'),
  house(7, '学生公寓 E', 'Student Residence E', 'home', -140, 84, 42, 70, east, 8, 27, 'dorm2'),
  house(8, '学生公寓 D', 'Student Residence D', 'home', -140, 143, 42, 70, east, 11, 36),
  house(9, '学生公寓 C', 'Student Residence C', 'home', -140, 200, 40, 70, east, 12, 39),
  house(10, '学生公寓 B', 'Student Residence B', 'home', -140, 252, 39, 70, east, 5, 18),
  house(11, '学生公寓 A', 'Student Residence A', 'home', -140, 311, 47, 70, east, 8, 31),
  house(12, '学术交流中心', 'Academic Exchange Center', 'forum', 310, -252, 38, 57, west, 10, 48, 'hotel'),
  house(13, '实训中心', 'Practice and Education Center', 'training', 310, -167, 68, 60, west, 3, 18, 'teaching'),
  house(14, '信息中心', 'IT-Center', 'terrace', 191, -263, 72, 37, south, 3, 14),
  house(15, '行政中心', 'Administrative Center', 'admin', 191, -207, 72, 37, south, 4, 19, 'office'),
  house(16, '国际馆', 'International Hall', 'hall', 294, -69, 82, 56, east, 1, 10, 'exchange'),
  house(17, '科研楼 A', 'Research Lab A', 'court', 310, 66, 76, 68, west, 5, 26),
  house(18, '科研楼 B', 'Research Lab B', 'court', 310, 169, 76, 68, west, 5, 26),
  house(19, '科研楼 C', 'Research Lab C', 'tower', 190, 102, 36, 36, north, 19, 93, 'lab'),
  house(20, '公共科研街', 'Science Gallery', 'street', 194, 160, 139, 28, south, 3, 16, 'reading'),
  house(21, '动物中心', 'Laboratory Animal Center', 'screen', 133, 219.5, 67, 64, east, 4, 23),
  house(22, '科研楼 D', 'Research Lab D', 'court', 158, 308, 82, 69, east, 5, 26),
]

const sports = [
  { kind: 'soccer', ...site(6, 267, 92, 152) },
  ...[209, 246, 283, 320].map((z) => ({ kind: 'basketball', ...site(-65, z, 18, 32) })),
  ...[0, 1].map((n) => ({ kind: 'tennis', ...site(-66, 78 + n * 55, 19, 38) })),
]

// Two shorelines leave the central promenade open to walkers and bikes.
// The three inset edges are the footprints of the new walking decks. The
// ground and route checks use these same polygons to keep the piers dry.
const water = [
  [[75,-6],[81,-26],[79,-44],[67,-73],[60,-101],[65,-135],[84,-153],
    [113,-158],[138,-153],[138,-150],[158,-150],[158,-162.17],[162,-164],[192,-168],[225,-165],[240,-150],
    [243,-125],[231,-97],[237,-78],[248,-46],[245,-24],[232,-6]],
  [[75,6],[85,6],[85,16],[107,16],[107,6],[232,6],[242,17],[244,30],[233,44],
    [211,55],[204,54.75],[204,49],[182,49],[182,54.63],[164,66],
    [149,88],[144,113],[132,126],[111,127],[91,112],[88,90],[93,62],[83,31]],
  // The International Hall rises over a reflecting channel. Leave a dry
  // landing and a wide path between the glass doors and welcome garden.
  [[329,-81],[329,-117],[260,-117],[260,-21],[329,-21],[329,-57],
    [323,-57],[323,-27],[265,-27],[265,-111],[323,-111],[323,-81]],
].map((points) => ({ points }))

export const lakeLoop = [
  [256,0],[260,32],[247,53],[216,67],[188,67],[175,74],[161,95],[154,123],
  [136,137],[112,139],[88,129],[75,106],[79,66],[66,23],[61,0],[67,-30],
  [64,-47],[51,-73],[48,-107],[54,-142],[76,-164],[111,-171],[136,-166],
  [160,-177],[191,-181],[229,-177],[252,-157],[257,-126],[245,-95],[250,-77],
  [256,-46],[254,-22],[256,0],
]
const roads = []
function road(id, role, width, ...points) {
  roads.push({ id, role, width, points })
}
road('ring','main',11,[-198,-274],[-177,-306],[351,-306],[384,-278],[384,220],[273,361],
  [87,361],[64,369],[-169,369],[-198,336],[-198,-274])
road('western','main',10,[-86,-184],[-86,346],[-111,369])
road('east','main',10,[384,0],[258,0])
road('west','main',11,[-229,0],[61,0])
road('north','main',10,[-198,-271],[95,-271],[133,-235],[254,-235])
road('administration','main',10,[254,-306],[254,-235],[254,-181])
road('south','main',10,[-86,171],[82,171],[82,361])
road('labs','main',10,[82,261],[269,261],[361,249])
road('science','main',9,[265,0],[265,121],[257,129],[182,129])
road('research','main',9,[267,117],[384,117])
road('lakeside','walk',5.2,...lakeLoop)
road('bridge','walk',11.8,[61,0],[260,0])
road('quad','walk',9,[0,-57.8],[0,67.3])
road('reading','walk',5,[-86,-43],[30,-43],[64,-47])
road('seminar','walk',6,[-86,-157],[-60,-157],[-60,-196])
road('academic','walk',6,[-60,-43],[-60,-167],[52,-167],[76,-164])
road('hall','walk',6,[254,-181],[257,-126],[350,-126],[350,0])
road('entrance','walk',10,[322.2,-69],[384,-69])
road('exchange','walk',6,[280,-252],[253,-252])
road('training','walk',6,[279.8,-167],[254,-167])
road('lab','walk',7,[190,68],[190,83.8])
road('south-front','walk',6,[-86,47],[38,47],[79,66])
road('arena','walk',5,[-46,0],[-46,171])
road('commons','walk',6,[-127,0],[-127,12.3])
road('east-bank','walk',6,[44,48],[44,155],[82,171])
road('east-residences','walk',6,[-100,46],[-100,345],[-86,345])
road('athletics','walk',5,[66,171],[66,358],[-86,358])
road('east-labs','walk',6,[194,261],[194,223],[268,223],[268,128])
road('avenue','walk',6,[82,182],[268,182])
road('dining','walk',6,[-103.3,-73],[-60,-73])
road('dorm','walk',5,[-105,84],[-86,84])
road('conference','walk',6,[191,-181],[191,-188.3])
road('west-gate','walk',5,[-198,-35],[-179,-35],[-179,0])
road('tower-court','walk',5,[151,129],[219,129],[219,67])
road('research-D','walk',6,[192.7,308],[215,308],[215,261])
road('field','walk',5,[-48,168],[-48,355])
for (const [i,start] of [[0,[95,0]],[1,[145,-170.125]],[2,[194,67]]]) {
  const {stop,x,z} = launches[i]
  road('pier-' + stop,'walk',4.2,start,[x,z])
}

// Two paved forecourts join the original doorsteps and loop. Their limits
// are shared by the ground, both maps, tree placement and the walking tests.
const approaches = [
  {stop:'avenue', building:20, ...site(194,201.2,6.4,43.6)},
  {stop:'admin', building:15, ...site(197.8,-178.65,5.3,16.9,.604)},
]

const parking = [
  site(356,-69,54,104), site(325.5,-69,7,24), site(0,-36,85,43), site(0,45,84,46),
  site(192,76,55,15), site(166,0,180,11.8), site(-127,0,90,21), site(-60,-178,47,34),
  site(258,-250,44,48), site(209,236,83,49), site(6,181,94,18),
  site(370,-13,30,14), site(-103,-70,24,25), site(85,340,28,30),
]
const green = [site(0,4,78,49), site(7,-211,46,57), site(137,-217,26,48)]
const boundary = [[-237,-329],[410,-329],[413,231],[289,396],[-212,396],[-237,42]]

// Distant silhouettes represent the wider education park only.
const district = { blocks: [], water: [], roads: [] }
const rng = random(214)
for (let n = 0; n < 15; n++) {
  const x = n * 66 - 391
  district.blocks.push([x, -391 - rng()*40, 39, 54, 0, 4 + Math.floor(5 * rng())])
  district.blocks.push([x, 497 + rng()*44, 46, 30, 0, 2 + Math.floor(5 * rng())])
  if (n < 12) district.blocks.push([504 + rng()*32, x, 51, 49, 0, 3 + Math.floor(7 * rng())])
}
district.roads.push([24,-253,-335,-251,409],[26,430,-344,430,225],[22,-390,-345,430,-345],
  [24,-243,418,307,418],[24,307,418,430,225],[-29,-311,-340,-310,433])
district.water.push([[-782,-289],[-380,-270],[-330,-138],[-370,29],[-618,28]])

// Keep travel IDs, feet and camera pitch stable. Aim a building stop down
// the line to the actual sliding doors, including any recessed courtyard.
function buildingStop(id, x, z, pitch, slug, across = 0) {
  const b = buildings.find(site => site.id === id)
  const [doorX, doorZ] = local(b.x, b.z, b.angle, across, b.d / 2 - (b.court?.recess ?? 0))
  return [b.name, x, z, Math.atan2(doorX - x, z - doorZ), undefined, pitch, slug, b.en]
}

const court = courtFor(sports[1])
const stops = [
  ['国际迎新广场', 361, -69, -east, undefined, 0.036, 'welcome', 'Welcome Plaza'],
  buildingStop(16, 339, -69, .089, 'hall'),
  buildingStop(1, 14, -17, .104, 'library'),
  // Aim one metre inside the left leaf. The perpendicular D shortcut to
  // Rain Garden then clears its bench without moving the pier or doorway.
  buildingStop(19, 206, 65, .19, 'tower', -1),
  ['湖心桥', 86, 0, PI - 0.632, undefined, 0.277, 'bridge', 'Lake Bridge'],
  buildingStop(6, -140, -10, .022, 'street'),
  buildingStop(12, 231, -238, .247, 'forum'),
  buildingStop(3, -72, -166, .092, 'teaching'),
  buildingStop(5, -71, -54, .095, 'dining'),
  buildingStop(7, -94, 84, .169, 'residence'),
  buildingStop(2, -21, 21, .116, 'sports'),
  ['田径场', 6, 184, PI, undefined, -0.07, 'track', 'Running Track'],
  ['篮球场', ...court.start, undefined, -0.095, 'basketball', 'Basketball'],
  // Frame the stone just left of the player, with the dining hall behind.
  ['湖山路口', -215, 0, 1.383, undefined, -.095, 'hushan', 'Hushan Road'],
  buildingStop(20, 194, 200, .1, 'avenue'),
  buildingStop(15, 201, -174, .225, 'admin'),
  ['湖畔长廊', 145, -169, PI - 0.28, undefined, 0.087, 'shore', 'Lakeside Walk'],
]
export const yiwu = {
  id: 'yiwu',
  name: '一带一路国际医学院',
  data: { meta: { unit: 'm', rotationDegrees: 0 }, boundary, buildings, water, green, roads, sports, approaches, parking, district },
  stops,
  clearings: [[0,4,36],[345,-69,45],[168,0,48],[190,80,28], [123,-168,16],[175,-179,19], [-189,0,18], ...stops.map(([,x,z])=>[x,z,10]),
    ...launches.map(({x,z})=>[x,z,15])],
  decks: [{ center: [154,0], w: 164, d: 11.8, y: 0.215, angle: 0 }, ...launches.map(c=>c.deck)],
}
