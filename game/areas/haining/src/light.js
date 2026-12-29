// Directions are east, south, west, north. A slash maps east to north,
// a backslash maps east to south. Two rays can use opposite faces at once.
export const lamps = [
  {
    place: 'bridge', name: '浮光过桥', columns: 5, rows: 3,
    mirrors: [[1, 2], [1, 0], [3, 0], [3, 2]],
    initial: [0, 1, 1, 0],
    rays: [{ from: [-1, 2, 0], to: [5, 2], panes: [[1, 1], [2, 0], [3, 1]] }],
    clue: '光从左岸出发。翻动斜镜，照亮三枚灯芯，再将光送到右岸。',
    fact: '启尔桥横跨求真湖，十五孔在水面接成一串。向东是钟楼，往南是学术大讲堂。',
  },
  {
    place: 'clock', name: '钟楼星轨', columns: 5, rows: 5,
    mirrors: [[1, 3], [1, 1], [4, 1], [4, 4], [2, 4], [2, 2], [0, 2]],
    initial: [0, 0, 0, 0, 1, 0, 0],
    rays: [{ from: [-1, 3, 0], to: [0, 5], panes: [[1, 2], [3, 1], [4, 3], [3, 4], [2, 3]] }],
    clue: '光线可以交叉。顺着发亮的光路调整斜镜，最后从左下角向下出发。',
    fact: '从钟楼前往北看，湖边的八角形建筑是三层图书馆。切换时间，表盘也会随之走动。',
  },
  {
    place: 'college', name: '书院合灯', columns: 6, rows: 5,
    mirrors: [[3, 1], [3, 3], [1, 3], [1, 0], [3, 4], [5, 4], [5, 2], [0, 2], [0, 4]],
    initial: [1, 0, 0, 0, 1, 1, 0, 1, 0],
    rays: [
      { from: [-1, 1, 0], to: [6, 0], panes: [[2, 1], [2, 3], [4, 0]] },
      { from: [6, 3, 2], to: [-1, 4], panes: [[4, 3], [4, 4], [3, 2], [0, 3]] },
    ],
    clue: '两位同学合作布灯。金色圆灯与青色方灯各照各的灯芯，共用的镜子能两面反光。',
    fact: '惟学、观通、来同三座书院集学习和生活于一体。院落、彩灯与迎新活动是游戏设计。',
  },
]

const steps = [[1, 0], [0, 1], [-1, 0], [0, -1]]
function rayPath(board, angles, ray) {
  let [x, y, direction] = ray.from
  const route = [[x, y]], mirrors = [], lit = new Set(), visited = new Set()
  for (;;) {
    x += steps[direction][0]
    y += steps[direction][1]
    route.push([x, y])
    if (x < 0 || x >= board.columns || y < 0 || y >= board.rows) break
    const state = (y * board.columns + x) * 4 + direction
    if (visited.has(state)) break
    visited.add(state)
    const slot = board.mirrors.findIndex(([u, v]) => u === x && v === y)
    if (slot >= 0) {
      mirrors.push(slot)
      direction ^= angles[slot] ? 3 : 1
    }
    const pane = ray.panes.findIndex(([u, v]) => x === u && y === v)
    if (pane >= 0) lit.add(pane)
  }
  return { route, mirrors, lit, arrived: x === ray.to[0] && y === ray.to[1] }
}

export function trace(board, angles) {
  const paths = board.rays.map((ray) => rayPath(board, angles, ray))
  const done = paths.every((p, i) => p.arrived && p.lit.size === board.rays[i].panes.length)
  return { paths, done }
}

function difference(a, b) {
  return a.reduce((n, angle, i) => n + Number(angle !== b[i]), 0)
}

// The largest board has nine mirrors. Exhaustive search keeps hints tied
// to the actual board and checks solvability without a second route table.
export function solution(board, current = board.initial) {
  let fewest = Infinity, best
  for (let bits = 0; bits < 2 ** current.length; bits++) {
    const candidate = current.map((_, i) => (bits >> i) & 1)
    const cost = difference(candidate, current)
    if (cost < fewest && trace(board, candidate).done) {
      fewest = cost
      best = candidate
    }
  }
  return best
}

export function startLights(index) {
  const board = lamps[index], angles = [...board.initial]
  const ideal = difference(angles, solution(board))
  let state = trace(board, angles), turns = 0
  return {
    board, angles,
    get state() { return state },
    get turns() { return turns },
    get points() { return state.done ? Math.max(40, 100 - (turns - ideal) * 4) : 0 },
    flip(slot) {
      if (state.done || !Number.isInteger(slot) || slot < 0 || slot >= angles.length) return false
      angles[slot] ^= 1
      turns++
      state = trace(board, angles)
      return true
    },
    hint() {
      const target = solution(board, angles)
      return state.paths.flatMap((ray) => ray.mirrors).find((slot) => angles[slot] !== target[slot])
    },
  }
}
