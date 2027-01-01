import assert from 'node:assert/strict'
import test from 'node:test'
import { withScene } from './navigationScene.js'
import { stopLookup } from '../engine/scene/stops.js'
import * as zhoushan from '../areas/zhoushan/src/locations.js'
import * as xixi from '../areas/xixi/src/locations.js'
import * as huajiachi from '../areas/huajiachi/src/locations.js'
import { branchTraffic as southLoop } from '../areas/xixi/src/routes.js'
import { branchTraffic as eastLoop } from '../areas/huajiachi/src/routes.js'
import { furnish as literature } from '../areas/xixi/src/furniture.js'
import { furnish as agriculture } from '../areas/huajiachi/src/furniture.js'
import { furnish as marine } from '../areas/zhoushan/src/furniture.js'
import { furnish as international } from '../areas/yiwu/src/furniture.js'

test('漫游校区保留到访编号，重叠区域只登记最近站点，等距时沿用原顺序', () => {
  const nearest = stopLookup([['甲', 0, 0], ['乙', 10, 0]])
  assert.equal(nearest(5, 0), 0)
  assert.equal(nearest(5.01, 0), 1)
  assert.equal(nearest(-11.99, 0), 0)
  assert.equal(nearest(-12, 0), -1)
  for (const { stops, nearbyStop } of [zhoushan, xixi, huajiachi]) {
    stops.forEach(([name, x, z], i) => assert.equal(nearbyStop(x, z), i, name))
  }
})

test('各校车位、单车和环线独立，重新开局不继承上一次的车队位置', () => {
  for (const [build, campus, name, firstBay, bike, length] of [
    [southLoop, xixi.campus, '南园环线', [20.6, 368, 0.025], '南门', 17],
    [eastLoop, huajiachi.campus, '华池东路', [-392, -167.9, 1.258], '西门', 10],
  ]) {
    const routes = build(campus)
    assert.deepEqual(routes.parking[0].slice(3), firstBay)
    assert.equal(routes.bikes[0][0], bike + ' · 明黄单车')
    const [line] = routes.lines
    assert.equal(line.name, name)
    assert.equal(line.path.length, length)
    assert.notDeepEqual(line.path[0], line.path.at(-1))
    line.path.pop()
    line.fleet[0][0] = 1
    routes.parking[0].pop()
    const fresh = build(campus)
    assert.equal(fresh.lines[0].path.length, length)
    assert.equal(fresh.lines[0].fleet[0][0], 0.02)
    assert.deepEqual(fresh.parking[0].slice(3), firstBay)
  }
})

// Exercise the poster callbacks too. A room with intact collision bounds can
// still display another campus's coursework, artwork or cafeteria menu.
function interior(furnish, { library = 'library', dorm = 'dorm4', gallery = 'history' } = {}) {
  const labels = new Set(), walls = [], exhibits = new Set()
  const brush = new Proxy({}, {
    get: (_, key) => key === 'fillText' ? text => labels.add(text) : () => brush,
  })
  const kit = {
    cylinder() {},
    box(_x, y, _z, width, _h, _d, color) {
      if (y === 1.01 && width === 1.26 && color === 0x865438) exhibits.add('书架')
      if (y === 1.012 && width === 1.39 && color === 0x468b87) exhibits.add('试验田')
    },
    obstacle(...args) { walls.push(args) },
    poster(_x, _y, _z, w, h, _rot, draw) { draw(brush, 512, 512 * h / w) },
  }
  // Let rooms build texture atlases and meshes just as in the navigation
  // tests, while still recording every poster and obstacle in creation order.
  withScene((_scene, renderer) => {
    const capture = { ...renderer, ...kit }
    for (const kind of ['teaching', 'lab', library, 'student', dorm, 'canteen', gallery]) {
      for (const side of [-1, 1]) furnish(capture, kind, side)
    }
  })
  return { labels, walls, exhibits }
}

function exclusive(here, other, titles) {
  for (const title of titles) assert.ok(here.labels.has(title) && !other.labels.has(title), title)
}

test('共用陈设保留各校课程、食堂、宿舍和展品，换主题不改变通行空间', () => {
  const a = interior(literature), b = interior(agriculture)
  exclusive(a, b, ['诗与江南', '古籍修复', '文史阅览室', '西溪诗会', '听雨寝室', '东坡肉', '文史典藏'])
  exclusive(b, a, ['植物与光', '植物形态', '农学阅览室', '田野写生', '听荷寝室', '葱油鸡', '农学春秋'])
  assert.deepEqual([...a.exhibits], ['书架'])
  assert.deepEqual([...b.exhibits], ['试验田'])
  assert.ok(a.walls.length > 0)
  assert.deepEqual(a.walls, b.walls)
})

test('舟山的海洋课程和义乌的四城展览分别绘制，等价房型保留相同通行空间', () => {
  const islands = interior(marine, { dorm: 'dorm2' })
  const cities = interior(international, { library: 'reading', dorm: 'dorm2', gallery: 'exchange' })
  exclusive(islands, cities, ['波动与海洋', '海洋观测实验室', '海洋文献阅览室', '红烧带鱼', '海洋学科'])
  exclusive(cities, islands, ['国际医学讲堂', 'International Hall', '光学互动室', '期刊阅览室', '世界问候展', '伙伴城市展'])
  exclusive(cities, islands, ['NAIROBI', 'TASHKENT', 'BANGKOK', 'YIWU'])
  assert.ok(cities.walls.length > 0)
  assert.deepEqual(cities.walls, islands.walls)
})
