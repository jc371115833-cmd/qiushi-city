// Stable handoff and save ids. The overview numbers never depend on a filter.
/** @type {[string, string, number, number, number, string, string][]} */
const landmarks = [
  ['gate', '南门', 307, 558, 0, '穿过拱门，沿中央草坪走向学术大讲堂。', '正门 · South Gate'],
  ['bridge', '启尔桥', 307, 322, 84, '在桥心转向东，循水面望见图书馆与钟楼。', "湖心 · Qi'er Bridge · 十五孔"],
  ['clock', '钟楼', 387, 344, -14, '黄昏时站在广场边缘，观察表针与湖畔的灯影。', '钟楼前 · Clock Tower'],
  ['college', '惟学书院', 458, 292, 0, '穿过南侧门厅，来双院之间布置书院灯会。', '惟学 · Weixue College'],
  ['library', '图书馆', 377, 317, 0, '八角形馆舍临湖而立，绕南侧台阶可看到拱窗。', 'Library'],
  ['hall', '学术大讲堂', 307, 416, 0, '从两侧绕过圆厅可到启尔桥南端。', 'Auditorium'],
  ['lawn', '中央草坪', 307, 491, 0, '从南门向北，中央步道与两侧林荫路在这里相接。', '方院 · Lawn'],
  ['zjui', '浙江大学伊利诺伊大学厄巴纳香槟校区联合学院', 287, 491, -90, '看看下方拱廊、窗列和三角山墙。', 'ZJUI · 浙大伊利诺伊大学厄巴纳香槟校区联合学院'],
  ['zje', '浙江大学爱丁堡大学联合学院', 327, 491, 90, '从草坪东侧走近红砖院落。', 'ZJE · 浙大爱丁堡大学联合学院'],
  ['north', '启尔桥北', 307, 260, 180, '沿缓坡登桥，观察两岸建筑逐渐展开。', '北岸 · Bridge North'],
  ['lakeside', '求真湖西岸', 237, 342, 73, '向东看十五孔启尔桥。三站点亮后在岸边看湖桥映灯。', '湖西 · Qiuzhen Lake'],
  ['south', '求真湖南岸', 287, 387, 18, '沿岸找粉白荷花和未开的花苞，抬头可看见桥面从水中升起。', '湖滨 · Lake South'],
  ['student', '学生中心', 427, 357, -90, '东侧书院和湖畔之间的步行中转站。', 'Student Center'],
  ['laitong', '来同书院', 515, 292, 0, '沿连廊穿过花庭，顺路去看看邻近书院。', '来同 · Laitong College'],
  ['guantong', '观通书院', 500, 366, 0, '从北侧门厅向北可到达书院之间的步道。', '观通 · Guantong College'],
  ['stadium', '田径场', 412, 196, 0, '环形跑道围绕草坪，西侧是体育馆与看台。', '操场 · Stadium'],
  ['east', '书院路口', 423, 316, 90, '向东经过斑马线，沿步道进入书院。', '东路口 · Crossing'],
]
export const places = landmarks.map(([id, name, x, z, angle, note, aliases], index) => ({
  id, name, x, z, yaw: angle * Math.PI / 180, note, aliases, index,
  short: ['zjui', 'zje'].includes(id) ? id.toUpperCase() : name,
}))

export const byId = (id) => places.find((p) => p.id === id) ?? places[0]
export const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
export function nearest(p) {
  let result = places[0]
  for (const place of places) if (distance(place, p) < distance(result, p)) result = place
  return result
}
export const number = (place) => String(place.index + 1).padStart(2, '0')
export function findPlaces(query) {
  const q = query.trim().toLowerCase()
  if (!q) return places
  if (/^#?\d+$/.test(q)) return places.filter((p) => p.index + 1 === Number(q.replace('#', '')))
  return places.filter((p) => (p.name + ' ' + p.aliases).toLowerCase().includes(q))
}
