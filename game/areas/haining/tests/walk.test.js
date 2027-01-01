import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { buildCampus, archCentres, metres } from '../src/model.js'
import { bridgeHeight, lakeFinish } from '../src/bridge.js'
import { auditorium } from '../src/auditorium.js'
import { createFlightSpace } from '../../../engine/flight/roamingSpace.ts'
import { buildGround, campusAirspace, pinLanding } from '../src/ground.js'
import { readBook } from '../src/book.js'
import { egretAt } from '../src/birdwatch.js'
import { places, byId, distance } from '../src/places.js'
import { bikeSurface, createRoutes, routeLabel } from '../src/routes.js'
import { stands, walks, fleet, localPoint } from '../src/streets.js'
import { visitor } from '../src/player.js'
import { directoryRows, groups, searchStops, journey, waypoint, photoStops, position } from '../src/navigation.js'
import { lengthOf } from '../../../gameplay/navigation/guidance.ts'
import { campusInfo, campusName, landingIndex } from '../../../gameplay/campuses.ts'
import { frameCamera } from '../../../engine/camera/roaming.ts'
import { driverFov } from '../../../engine/camera/views.ts'
import { incline, walkStep } from '../../../engine/physics/walking.ts'
import { SIM_STEP } from '../../../engine/timing.ts'

const model = buildCampus(), ground = buildGround(model), route = createRoutes(ground)
test('18 个稳定站点可落脚，四个旅行入口及未知名称回退均正确', () => {
  assert.equal(places.length, 18)
  assert.equal(byId('bay').index, 17)
  assert.deepEqual(places.slice(0, 4).map((p) => p.id), ['gate', 'bridge', 'clock', 'college'])
  assert.equal(byId('unknown').id, 'gate')
  assert.equal(new Set(places.map((p) => p.id)).size, places.length)
  for (const p of places) {
    assert.equal(ground.can(p.x, p.z), true, p.name)
    const eye = { ...p, y: ground.height(p.x, p.z) + 0.72 }
    const aim = { x: p.x - 3 * Math.sin(p.yaw), z: p.z + 3 * Math.cos(p.yaw), y: eye.y + 0.77 }
    assert.equal(ground.tether(eye, aim), 1, p.name)
  }
})

test('凌霄机甲按米处理南门拱顶和求真湖，桥上可降落，水面仅可飞越', () => {
  const terrain = campusAirspace(model, ground, metres, [])
  const sky = createFlightSpace(terrain)
  for (const p of places) {
    const x = p.x * metres, z = p.z * metres, y = sky.groundY(x, z)
    assert.ok(terrain.airspace(x, z) && terrain.permitted(x, z), p.name)
    assert.equal(sky.ceiling(x, z, y + 1.6, y + 5), Infinity, p.name)
  }
  const x = 307 * metres, z = 322 * metres
  assert.ok(sky.ceiling(x, 548 * metres, 1.6, 5) < 5)
  assert.ok(terrain.permitted(x, z))
  assert.ok(terrain.airspace(x - 30, z) && !terrain.permitted(x - 30, z))
  assert.ok(!terrain.airspace(x, 566 * metres))
})

test('海宁南门五孔都能穿行，柱脚实心，摄像机按实际拱顶依次降低', () => {
  for (const side of [-1, 1]) {
    let previous = 1
    for (const offset of [0, 7.02, 12.83]) {
      const x = 307 + side * offset
      const a = { x, y: 0.81, z: 543 }, b = { x, y: 0.81, z: 553 }
      assert.ok(ground.clear(a, b, 0.36), String(x))
      assert.equal(ground.tether(a, b), 1)
      const ceiling = ground.tether({ x, y: 1, z: 548 }, { x, y: 6, z: 548 })
      assert.ok(ceiling > 0.26 && ceiling < previous)
      previous = ceiling
    }
    for (const offset of [3.9, 10.24, 15.85]) {
      const x = 307 + side * offset
      assert.equal(ground.can(x, 548), false)
      assert.ok(ground.tether({ x, y: 1, z: 552 }, { x, y: 1, z: 546 }) < 0.5)
    }
  }
})

test('海宁旧南门柱脚、灯柱和分类桶的存点在附近落脚，保留原坐标、朝向及灯影成绩', () => {
  const player = visitor(new T.Scene(), { colliders: [] }, ground, { root: new T.Group() },
    { ride() {} }, route, assert.fail, assert.fail)
  const saved = { version: 1, best: [96, 0, 0], anchor: 'gate', visited: ['gate', 'lawn'] }
  // These sample coordinates are walkable on the v3.0.0 south forecourt.
  for (const side of [-1, 1]) {
    for (const [u, z] of [[4.375, 548], [10.75, 548], [16.375, 548], [3.875, 545.875], [9.875, 554.375], [10.75, 554.375]]) {
      const pin = { x: 307 + side * u, z, yaw: -0.72 }
      assert.equal(ground.can(pin.x, pin.z), false, JSON.stringify(pin))
      const { book } = readBook(JSON.stringify({ ...saved, pin }), ground)
      player.travel(book.pin)
      assert.ok(ground.can(player.x, player.z))
      assert.ok(Math.hypot(player.x - pin.x, player.z - pin.z) <= 1)
      assert.equal(player.yaw, pin.yaw)
      assert.deepEqual(book, { ...saved, pin })
    }
  }
  assert.equal(pinLanding(byId('gate'), ground), byId('gate'))
  for (const pin of [{ x: 325, z: 321, yaw: 0 }, { x: 307, z: 558, yaw: NaN }, { x: Infinity, z: 548, yaw: 0 }]) {
    assert.equal(pinLanding(pin, ground), undefined)
    assert.equal(readBook(JSON.stringify({ pin }), ground).book.pin, undefined)
  }
})

test('横屏到南门能拍全五孔，起步后平滑回到跟随镜头且保留手动缩放', () => {
  const actor = new T.Group(), camera = new T.PerspectiveCamera(56, 1.6)
  const kit = { colliders: [], mobile: false }
  const player = visitor(new T.Scene(), kit, ground, { root: actor, update() {} },
    { ride() {} }, route, () => {}, assert.fail)
  player.social.update = () => {}
  for (const [aspect, mobile] of [[1.6, false], [16 / 9, false], [4 / 3, true], [667 / 375, true], [844 / 390, true]]) {
    kit.mobile = mobile
    camera.aspect = aspect
    player.travel(byId('gate'), aspect)
    player.draw(0, camera)
    const first = camera.fov
    assert.ok(first > 52 && first <= 90)
    for (const x of [290.2, 323.8]) {
      const upper = new T.Vector3(x, 5.8, 550.1).multiplyScalar(metres).project(camera)
      assert.ok(Math.abs(upper.x) < 1 && Math.abs(upper.y) < 1)
    }
    if (mobile && aspect > 1.7) {
      const lamp = new T.Vector3(297.05, 3.3, 554.46).multiplyScalar(metres).project(camera)
      assert.ok(lamp.x > -0.72 && lamp.x < 0)
    }
    player.tick(SIM_STEP, { x: 0, forward: 0 })
    player.draw(0, camera)
    assert.equal(camera.fov, first)
    player.tick(SIM_STEP, { x: 0, forward: 1 })
    player.zoom(-100)
    const zoom = player.distance
    for (let i = 0; i < Math.ceil(0.7 / SIM_STEP); i++) player.tick(SIM_STEP, { x: 0, forward: 0 })
    player.draw(0, camera)
    assert.ok(camera.fov < first && camera.fov > 52)
    for (let i = 0; i < Math.ceil(0.8 / SIM_STEP); i++) player.tick(SIM_STEP, { x: 0, forward: 0 })
    player.draw(0, camera)
    assert.equal(camera.fov, 52)
    assert.ok(Math.abs(camera.position.distanceTo(actor.position) - zoom) < 0.5)
    assert.equal(player.distance, zoom)
  }
})

test('启尔桥十五孔，桥面抬升，栏杆、湖面、钟楼和长椅挡住穿越', () => {
  assert.equal(archCentres.length, 15)
  assert.equal(archCentres[7], 322)
  assert.ok(model.groups.some((g) => g.name === '求真湖 · 启尔桥'))
  assert.ok(ground.clear(byId('north'), { x: 307, z: 385 }))
  assert.equal(ground.height(307, 322), 5.39)
  assert.equal(ground.can(325, 321), false)
  assert.equal(ground.can(382, 324), false)
  assert.equal(ground.can(285, 386.3), false)
  const p = { x: 307, z: 322 }
  ground.move(p, 80, 0)
  assert.ok(p.x > 308 && p.x < 309)
  assert.ok(ground.tether({ x: 386, y: 1, z: 324 }, { x: 382, y: 2, z: 324 }) < 1)
  assert.ok(ground.clear({ x: 458, z: 248 }, { x: 458, z: 317 }))
})

test('十五孔拱腹与灯位成对，桥墩不露出可步行的坡面', () => {
  const { groups, vertices: v } = model
  const group = groups.findIndex((g) => g.name === '求真湖 · 启尔桥')
  assert.ok(group >= 0)
  const crowns = new Set(), lights = new Set(), deck = new Set()
  for (let j = groups[group].start * 5; j < groups[group + 1].start * 5; j += 15) {
    const finish = v[j + 4]
    const across = Math.min(v[j], v[j + 5], v[j + 10]) < 307 && Math.max(v[j], v[j + 5], v[j + 10]) > 307
    for (let k = j; k < j + 15; k += 5) {
      const x = v[k], y = v[k + 1], z = v[k + 2]
      if (Math.abs(z - 322) > 50) continue
      const delta = y - bridgeHeight(z - 322)
      if (across) assert.ok(delta < 0.001, 'pier at ' + z)
      if (finish === lakeFinish.deck && Number.isInteger(z)) {
        assert.ok(Math.abs(delta) < 0.001)
        deck.add(z)
      }
      if (finish === lakeFinish.vault || (finish === 10 && Math.abs(x - 307) < 1.95 && y < 0.23)) {
        const i = archCentres.findIndex((c) => Math.abs(z - c) < 2.7)
        assert.ok(i >= 0)
        if (finish === 10) lights.add([i, Math.sign(x - 307), Math.sign(z - archCentres[i])].join('/'))
        else if (Math.abs(z - archCentres[i]) < 0.001 && y > 1.9) crowns.add(i)
      }
    }
  }
  for (const z of [261, 382.4]) {
    assert.ok(ground.can(307, z))
    assert.ok(!ground.can(305, z) && !ground.can(309, z))
  }
  assert.equal(deck.size, 101)
  assert.equal(crowns.size, 15)
  assert.equal(lights.size, 15 * 2 * 2)
})

test('东南河湾两条飞行路线不越岸，树位变化只校正当次落脚', () => {
  const old = buildGround({ cells: model.cells, solids: model.solids.filter(s => !s.riverTree) })
  const trees = model.solids.filter(s => s.riverTree)
  assert.ok(trees.length > 20)
  for (const { x, z } of trees) {
    if (!old.can(x, z)) continue
    const saved = { x, z, yaw: 1 }
    const { book } = readBook(JSON.stringify({ pin: saved }), ground)
    const landing = pinLanding(book.pin, ground)
    assert.ok(ground.can(landing.x, landing.z))
    assert.ok(distance(saved, landing) * metres < 1.5)
    assert.deepEqual(book.pin, saved)
  }
  for (const index of [0, 1]) {
    const states = new Set()
    let previous = egretAt(0, index)
    for (let frame = 0; frame < 60 * 40; frame++) {
      const bird = egretAt(frame / 60, index)
      assert.ok(!ground.dry(bird.x, bird.z))
      assert.ok(bird.height >= 0 && distance(bird, previous) * metres * 60 < 19)
      states.add(bird.pose)
      previous = bird
    }
    assert.deepEqual(states, new Set(['still', 'dip', 'fly']))
  }
})

test('环湖和林带树木的树干与碰撞位置一致', () => {
  const trunk = (s) => s.a === 0.115 && s.b === 0.115
  const terrain = buildGround({ cells: model.cells, solids: model.solids.filter((s) => !trunk(s)) })
  const trunks = new Set(model.solids.filter(trunk).map((s) => s.x + '/' + s.z))
  assert.ok(model.trees.length > 1000)
  for (const [x, z, radius, height, tint] of model.trees) {
    assert.ok(trunks.has(x + '/' + z))
    assert.ok(terrain.can(x, z, 0.115), 'tree in a building, bench or water')
    for (const { p, width } of model.routes) for (let i = 1; i < p.length; i++) {
      const [a, b] = p[i - 1], dx = p[i][0] - a, dz = p[i][1] - b
      const t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1)))
      assert.ok(Math.hypot(x - a - dx * t, z - b - dz * t) > width / 2 + 0.115, 'tree on a road')
    }
    assert.ok(radius > 0 && height > radius && Number.isInteger(tint))
  }
})

test('书院南北门廊、双院横路贯通，花坛的边和角会挡住步行', () => {
  const courts = [[458, 281, 40, 51], [515, 281, 40, 51], [500, 353, 55, 55], [474, 419, 56, 45]]
  for (const [x, z, w, l] of courts) {
    assert.ok(ground.clear({ x, z: z - l / 2 - 0.7 }, { x, z: z + l / 2 + 0.7 }))
    for (const side of [-1, 1]) {
      const lane = z + side * (l / 2 - 5) / 2
      assert.ok(ground.clear({ x: x - w / 2 + 8, z: lane }, { x: x + w / 2 - 8, z: lane }))
      for (const wing of [-1, 1]) {
        const px = x + wing * (w / 2 - 7) / 2
        for (const direction of [-1, 1]) {
          const p = { x: px, z: lane }, center = lane + direction * 2.7
          assert.equal(ground.can(px, center), false)
          assert.equal(ground.can(px + wing * w * 0.095, center + 1.41), false)
          ground.move(p, 0, 3 * direction)
          assert.ok(Math.abs(p.z - center) > 1.41 && Math.abs(p.z - lane) > 0.8)
        }
      }
    }
  }
})

test('六道彩旗两端各有贴墙铜托，悬索位于门廊通道上方', () => {
  const { vertices, flagRuns, buildings } = model
  assert.equal(flagRuns.length, 6)
  for (const { x, y, z, span } of flagRuns) {
    assert.ok(y - 1.84 - 0.64 > 2)
    for (const side of [-1, 1]) {
      const wall = x + (span + 0.32) * side, join = x + span * side
      assert.ok(buildings.some((b) => Math.abs(b.x - side * b.w / 2 - wall) < 0.001 && Math.abs(b.z - z) < b.l / 2))
      let bracket = false, plate = false
      for (let i = 0; i < vertices.length; i += 5) {
        if (Math.abs(vertices[i + 2] - z) > 0.17 || Math.abs(vertices[i + 1] - y) > 0.26) continue
        const point = vertices[i]
        if (vertices[i + 3] === 0xc19a60 && Math.abs(point - join) < 0.05) bracket = true
        if (vertices[i + 3] === 0x574235 && Math.abs(point - wall) < 0.06) plate = true
      }
      assert.ok(bracket && plate)
    }
  }
})

test('18 × 18 校内路径不中断，桥堍与大讲堂台阶连续且不会越过水面', () => {
  for (const a of places) for (const b of places) {
    const line = route(a, b)
    assert.ok(line.length >= 2)
    for (let i = 1; i < line.length; i++) {
      const start = line[i - 1], end = line[i]
      assert.ok(ground.clear(start, end))
      const n = Math.ceil(Math.hypot(end.x - start.x, end.z - start.z) / 0.15)
      let last = ground.height(start.x, start.z)
      for (let k = 1; k <= n; k++) {
        const next = ground.height(start.x + (end.x - start.x) * k / n, start.z + (end.z - start.z) * k / n)
        assert.ok(Math.abs(next - last) <= 0.25)
        last = next
      }
    }
  }
})

test('大讲堂从草坪走完二十级石阶，站台和桥头的层高、骑行与机甲净空分离', () => {
  const { x, z, stair, top } = auditorium
  const start = byId('hall'), door = { x, z: z + 10.24 }
  assert.ok(bikeSurface(ground, x, start.z))
  assert.ok(!bikeSurface(ground, x, z + stair - 0.5))
  assert.ok(ground.clear(start, door))
  let last = ground.height(x, start.z)
  const treads = new Set()
  for (let Z = z + stair - 0.02; Z >= door.z; Z -= 0.05) {
    const y = ground.height(x, Z)
    assert.ok(y >= last && y - last < 0.13)
    treads.add(y)
    last = y
  }
  assert.equal(treads.size, 20)
  assert.equal(last, 2.2)
  assert.ok(!ground.can(x, z + 10))
  assert.ok(ground.clear({ x, z: 382 }, { x, z: z - 10.24 }))
  assert.ok(ground.height(x, z - 11.8) <= 0.38)
  assert.ok(ground.tether({ x, z: z - 11.8, y: 1.16 }, { x, z: z - 11.8, y: 2.6 }) < 0.5)
  const sky = createFlightSpace(campusAirspace(model, ground, metres, []))
  const ceiling = (X, Z, y) => sky.ceiling(X * metres, Z * metres, y * metres, top * metres + 1) / metres
  assert.equal(ceiling(x, z - 11.8, 1.16), 1.91)
  assert.ok(Math.abs(ceiling(x, z + 10.72, 2.66) - 3.5) < 0.001)
  assert.equal(ceiling(x, z + 14, 0), Infinity)
  assert.equal(ceiling(x, z, top + 0.1), Infinity)
})

test('大讲堂旧存点靠扶手或斜撑时只临时避让，保留原记录和灯影分数', () => {
  const { x, z } = auditorium
  for (const side of [-1, 1]) {
    for (const [angle, r] of [[0.23, 15], [0.72, 14], [3 * Math.PI / 20, 10.43]]) {
      const pin = { x: x + side * r * Math.sin(angle), z: z + r * Math.cos(angle), yaw: 1.6 }
      assert.equal(ground.can(pin.x, pin.z), false)
      const { book } = readBook(JSON.stringify({ pin, anchor: 'hall', best: [100, 84, 0] }), ground)
      const p = pinLanding(book.pin, ground)
      assert.ok(p && ground.can(p.x, p.z))
      assert.ok(Math.hypot(p.x - pin.x, p.z - pin.z) * metres < 1)
      assert.equal(p.yaw, pin.yaw)
      assert.deepEqual(book.pin, pin)
      assert.deepEqual(book.best, [100, 84, 0])
      assert.equal(book.anchor, 'hall')
    }
  }
})

test('步行人群沿可通行线路往返，十处载具各有真实下车点', () => {
  for (const [, ...list] of walks) {
    const points = list.map(([x, z]) => ({ x, z }))
    for (let i = 1; i < points.length; i++) assert.ok(ground.clear(points[i - 1], points[i]))
  }
  const { cycles } = fleet(new T.Scene(), { colliders: [] }, ground)
  assert.equal(cycles.bikes.length, stands.length)
  assert.equal(stands.length, 10)
  for (const bike of cycles.bikes) {
    const p = cycles.exit(bike)
    assert.ok(p, bike.name)
    assert.ok(ground.can(p.x / metres, p.z / metres), bike.name)
    assert.ok(ground.clear(localPoint(p), localPoint(bike.position)), bike.name)
  }
  const first = cycles.bikes[0]
  assert.ok(cycles.enter(first))
  const start = first.position.clone()
  for (let i = 0; i < 120; i++) cycles.drive(first, 1 / 60, 1, 0, false, [])
  assert.ok(first.position.distanceTo(start) > 1)
  assert.ok(cycles.exit(first))
})

test('海宁旅行登记与站号、可通行落点及照片短名一致', () => {
  const { anchors, city, vehicles } = campusInfo('haining')
  assert.equal(city, '嘉兴')
  assert.equal(campusName('haining'), '海宁')
  assert.deepEqual(vehicles, ['bike', 'scooter', 'board'])
  assert.deepEqual(anchors.map(a => a.id), ['gate', 'bridge', 'clock', 'college'])
  for (const anchor of anchors) {
    const place = places[landingIndex('haining', anchor.id)]
    assert.equal(place.id, anchor.id)
    assert.equal(place.name, anchor.name)
    assert.ok(ground.can(place.x, place.z))
  }
  assert.equal(landingIndex('haining', 'unknown'), 0)
})

test('共用目录的楼宇、地名别称和可快旅载具都落在室外可通行点', () => {
  const player = visitor(new T.Scene(), { colliders: [] }, ground, { root: new T.Group() },
    { ride() {} }, route, () => {}, () => {})
  player.travel(byId('gate'))
  const book = { best: [84, 0, 0], visited: ['bridge'] }
  const rows = directoryRows(book, player.racks())
  assert.equal(rows.landmark.length, 18)
  assert.equal(rows.fleet.length, 10)
  assert.equal(rows.fleet[0].status, '单车')
  assert.deepEqual(rows.fleet.slice(0, 3).map(row => row.model), ['bike', 'scooter', 'board'])
  const find = (query, group = '全部') => searchStops(rows, query, group, position(player))
  assert.deepEqual(find(''), rows['全部'])
  for (const [query, id] of [['#04', 'college'], ['浙江大学伊利诺伊', 'zjui'], ['浙大爱丁堡', 'zje'],
    ['15', 'guantong'], ['qiUzHen', 'lakeside'], ['观鸟', 'bay'], ['白鹭', 'bay'], ['18', 'bay']]) {
    assert.deepEqual(find(query).map(r => r.site.id), [id])
  }
  assert.deepEqual(find('not a campus'), [])
  for (const group of groups) assert.ok(find('', group).length, group)
  for (const query of ["Qi'er", '#02', '2']) {
    assert.deepEqual(find(query).map(r => r.site.id), ['bridge'])
  }
  assert.deepEqual(find('十五孔').map(r => r.site.id), ['bridge', 'lakeside'])
  assert.equal(find('#02', '楼宇').length, 0)
  assert.equal(find('自行车', '载具').length, 4)
  assert.equal(find('电动车', '载具').length, 3)
  assert.equal(find('滑板', '载具').length, 3)
  assert.deepEqual(rows['灯影'].map((r) => r.site.id), ['bridge', 'clock', 'college', 'lakeside'])
  assert.ok(rows.landmark[1].seen)
  assert.match(rows.landmark[1].hint, /已点亮/)
  assert.ok(rows.building.some((r) => r.site.id === 'college'))
  for (const row of [...rows.building, ...rows.fleet]) {
    assert.ok(ground.can(row.site.x, row.site.z))
    assert.deepEqual(row.at, position(row.site))
  }
  player.mount()
  assert.equal(player.racks().length, 9)
})

test('海宁就地取板不会增加车位，启尔桥上禁止取车', () => {
  const rides = []
  const player = visitor(new T.Scene(), { colliders: [] }, ground, { root: new T.Group() },
    { ride(kind) { rides.push(kind) } }, route, () => {}, () => {})
  player.travel(byId('clock'))
  const { x, z } = player, count = player.bikes.length
  assert.ok(player.canTake() && !player.nearBike())
  player.mount()
  assert.equal(player.bike.kind, 'board')
  assert.deepEqual([player.x, player.z, player.bikes.length], [x, z, count])
  player.mount()
  assert.equal(player.bike, null)
  player.travel(byId('bridge'))
  assert.equal(player.canTake(), false)
  player.mount()
  assert.equal(player.bike, null)
  assert.deepEqual(rides, ['board'])
})

test('海宁从地图落到对应车位，试驾记录按车型区分，长板可起跳', () => {
  const rides = []
  const player = visitor(new T.Scene(), { colliders: [] }, ground, { root: new T.Group() },
    { ride(kind) { rides.push(kind) } }, route, () => {}, () => {})
  for (const rack of player.racks().slice(0, 3)) {
    player.travel(rack)
    player.mount()
    assert.equal(player.bike, rack.bike)
    for (let i = 0; i < 12; i++) player.tick(SIM_STEP, { forward: 0, x: 0, brake: true })
    if (rack.bike.kind === 'board') assert.ok(player.bike.position.y > 0.5 + ground.height(player.x, player.z) * metres)
    else assert.equal(player.bike.cycle.braking, true)
    for (let i = 0; i < 60; i++) player.tick(SIM_STEP, { forward: 0, x: 0, brake: false })
    player.mount()
    assert.equal(player.bike, null)
  }
  assert.deepEqual(rides, ['bike', 'scooter', 'board'])
})

test('海宁导航以米显示，预览不覆盖目标，上下车重排路线，抵达后只提示一次', () => {
  const messages = []
  const player = visitor(new T.Scene(), { colliders: [] }, ground, { root: new T.Group() },
    { ride() {} }, route, () => {}, (m) => messages.push(m))
  const guide = player.navigator
  player.travel(byId('gate'))
  player.guide(byId('bridge'))
  guide.tick(journey(player), 0)
  const foot = guide.route
  assert.ok(foot.complete && guide.info.remaining > 480)
  assert.equal(guide.info.transfer, false)
  assert.ok(guide.preview(journey(player), waypoint(byId('clock'))).complete)
  assert.equal(guide.route, foot)
  assert.equal(player.goal.id, 'bridge')
  player.mount()
  guide.tick(journey(player), 150)
  assert.equal(guide.info.transfer, true)
  const { ride, walk, path } = guide.route
  assert.ok(ride.length > 1 && walk.length > 1)
  assert.deepEqual(ride.at(-1), walk[0])
  assert.deepEqual(path.at(-1), position(byId('bridge')))
  assert.ok(Math.abs(lengthOf(ride) + lengthOf(walk) - guide.info.remaining) < 1e-6)
  for (let i = 1; i < ride.length; i++) assert.ok(route.clear(localPoint(ride[i - 1]), localPoint(ride[i]), true))
  player.mount()
  guide.tick(journey(player), 300)
  assert.equal(guide.info.transfer, false)
  assert.equal(player.goal.id, 'bridge')
  const end = { ...journey(player), pos: position(byId('bridge')) }
  guide.tick(end, 500)
  guide.tick(end, 700)
  assert.equal(player.goal, null)
  assert.equal(guide.route, null)
  assert.deepEqual(messages.filter((m) => m.startsWith('已到达')), ['已到达 · 启尔桥'])
})

test('共用取景识别海宁 18 处机位，人像转向和推拉镜头不改变步行朝向', () => {
  const actor = new T.Group(), camera = new T.PerspectiveCamera(56, 1.6)
  const head = new T.Group()
  head.name = 'head'
  head.position.y = 1.55
  actor.add(head)
  const player = visitor(new T.Scene(), { colliders: [] }, ground, { root: actor, update() {} },
    { ride() {} }, route, () => {}, assert.fail)
  // Use the real camera and colliders without loading the crowd's animated models.
  player.social.update = () => {}
  for (const site of places) {
    player.travel(site)
    player.draw(0, camera)
    assert.ok(camera.position.distanceTo(actor.position) > 2, site.name)
    assert.equal(frameCamera(camera, actor).landmark(photoStops, false), site.short)
  }
  player.travel(byId('gate'), 0.75)
  player.draw(0, camera)
  assert.equal(camera.fov, 68)
  const yaw = player.yaw
  player.selfie()
  player.draw(0, camera)
  const before = camera.fov
  player.turn(0.4, 0.2)
  player.zoom(-100)
  assert.equal(player.yaw, yaw)
  player.draw(0, camera)
  assert.ok(camera.fov < before)
  player.tick(SIM_STEP, { forward: 1, x: 0, brake: false, fast: false })
  assert.equal(player.portrait, null)
  player.draw(0, camera)
  assert.equal(camera.fov, 68)
})

test('海宁按米判定挥手、挥拳和飞踢，第一人称和跟随镜头都使用当前动作', () => {
  for (const [kind, range] of [['wave', 3], ['punch', 1], ['kick', 2.1]]) {
    const root = new T.Group(), camera = new T.PerspectiveCamera(56, 1.6)
    let pose
    const player = visitor(new T.Scene(), { colliders: [] }, ground, {
      root, update(dt, speed, facing, first, gesture) { pose = { first, gesture } },
    }, { ride() {} }, route, () => {}, () => {})
    player.social.update = () => {}
    const host = player.social.volunteer, point = localPoint(host.position)
    player.travel({ ...point, z: point.z + range / metres, yaw: 0 })
    const kick = kind === 'kick'
    player.view = kick ? 1 : 0
    assert.ok(player.canTalk())
    assert.ok(player.perform(kind))
    assert.equal(player.gesture.target, host)
    assert.equal(player.perform(kind), false)
    if (kind !== 'wave') {
      player.jump()
      assert.equal(player.leap.airborne, false)
    }
    const step = () => player.tick(SIM_STEP, { x: 0, forward: 0 })
    while (player.gesture.time + SIM_STEP < player.gesture.contact) step()
    assert.equal(host.action, null)
    step()
    player.draw(SIM_STEP, camera)
    assert.equal(pose.gesture, player.gesture)
    assert.equal(pose.first, kick)
    assert.equal(host.action.kind, kind === 'wave' ? 'wave' : 'fall')
    if (kick) {
      assert.ok(Math.abs(root.position.z - host.position.z - 0.97) < 0.1)
      assert.ok(camera.position.y > root.position.y + 1.9)
    }
    if (kind !== 'wave') assert.equal(player.canTalk(), false)
  }
})

test('动作受南门柱脚阻挡，航拍、骑车、跳跃和快旅不会遗留攻击', () => {
  const player = visitor(new T.Scene(), { colliders: [] }, ground, { root: new T.Group() },
    { ride() {} }, route, () => {}, () => {})
  player.travel({ x: 315.8, z: 548, yaw: Math.PI / 2 })
  const host = player.social.volunteer
  host.position.set(318.4 * metres, ground.height(318.4, 548) * metres, 548 * metres)
  assert.ok(ground.can(318.4, 548))
  assert.ok(player.perform('kick'))
  assert.equal(player.gesture.target, null)
  for (let i = 0; i < 0.6 / SIM_STEP; i++) player.tick(SIM_STEP, { x: 0, forward: 1 })
  assert.ok(player.x > 315.8 && player.x < 315.95)
  assert.equal(host.action, null)
  player.view = 2
  assert.equal(player.gesture, null)
  assert.equal(player.perform('kick'), false)
  player.view = 0
  player.jump()
  assert.equal(player.perform('wave'), false)
  player.travel(byId('gate'))
  assert.ok(player.perform('punch'))
  player.travel(byId('gate'))
  assert.equal(player.gesture, null)
  player.mount()
  assert.ok(player.bike)
  assert.equal(player.perform('punch'), false)
})

function patrolScene(site) {
  const scene = new T.Scene()
  const walker = { root: new T.Group(), clone() { return this.root.clone() }, clips: {
    idle: new T.AnimationClip('idle', 1, []), run: new T.AnimationClip('run', 1, []),
  } }
  const alerts = [], releases = []
  const player = visitor(scene, { colliders: [] }, ground, walker, { ride() {} }, route, () => {}, () => {}, {
    alert: reading => alerts.push(reading), release: () => releases.push(true),
  })
  player.travel(byId(site))
  player.yaw = 0
  const step = (n, forward = 0) => {
    for (let i = 0; i < n; i++) player.tick(SIM_STEP, { x: 0, forward })
  }
  const people = player.social.people
  people.splice(2)
  for (const [i, person] of people.entries()) {
    person.position.copy(walker.root.position)
    person.position.z -= 0.96
    person.position.x += i ? 0.28 : -0.28
  }
  const strike = () => {
    assert.ok(player.perform('punch'))
    const target = player.gesture.target
    assert.ok(target)
    step(40)
    assert.ok(target.action?.kind === 'fall' || target.action?.kind === 'hit')
  }
  return { scene, player, alerts, releases, strike, step }
}

test('海宁就近复位仅回退到走过的一米内，保留导航与坐骑，不能回到上次传送前', () => {
  const { player, step } = patrolScene('gate')
  player.guide(byId('bridge'))
  step(36, 1)
  const z = player.z
  player.view = 2
  player.recover()
  const displacement = (player.z - z) * metres
  assert.ok(displacement > 0 && displacement <= 1)
  assert.equal(player.goal.id, 'bridge')
  assert.equal(player.speed, 0)
  assert.equal(player.view, 0)
  step(30, 1)
  const stop = { x: player.x, z: player.z - 0.02, yaw: 0 }
  player.travel(stop)
  player.recover()
  assert.equal(player.z, stop.z)
  player.travel(player.racks()[0])
  player.mount()
  const bike = player.bike
  bike.speed = 4
  player.recover()
  assert.equal(player.bike, bike)
  assert.equal(player.speed, 0)
})

test('海宁连续两次命中触发巡逻，上车不清状态，拦停后解锁旅行', () => {
  const { scene, player, alerts, releases, strike, step } = patrolScene('gate')
  assert.ok(player.perform('wave'))
  step(20)
  strike()
  assert.ok(!player.patrol.active)
  strike()
  const guard = scene.getObjectByName('校园巡逻员')
  assert.ok(guard?.visible && player.patrol.active)
  assert.ok(ground.clear(player, localPoint(guard.position)))
  assert.ok(alerts.at(-1).bearing !== undefined)
  assert.equal(player.travel(byId('college')), false)
  player.recover()
  assert.ok(player.patrol.active)
  assert.equal(releases.length, 0)
  player.mount()
  assert.ok(player.bike && player.patrol.active)
  for (let i = 0; i < 360 && !player.patrol.stopped; i++) step(1)
  assert.ok(player.patrol.stopped)
  const parked = player.bike.position.clone()
  player.mount()
  step(35, 1)
  assert.ok(player.bike.position.equals(parked))
  assert.equal(releases.length, 1)
  step(100)
  assert.equal(releases.length, 2)
  assert.ok(!player.patrol.active && !guard.visible)
  assert.equal(alerts.at(-1), undefined)
  assert.ok(player.travel(byId('college')))
})

test('三处灯影站与映灯岸边不触发巡逻，活动仍可进入', () => {
  for (const [i, site] of ['bridge', 'clock', 'college', 'lakeside'].entries()) {
    const { player, strike } = patrolScene(site)
    strike()
    strike()
    assert.ok(!player.patrol.active, site)
    if (site === 'lakeside') assert.ok(player.atLake())
    else assert.equal(player.lamp(), i)
  }
})

test('桥面坡度按米计算，上坡减速，撞到石栏后能立即反向离开', () => {
  const root = new T.Group()
  const player = visitor(new T.Scene(), { colliders: [] }, ground, { root },
    { ride() {} }, route, () => {}, assert.fail)
  const axes = { forward: 1, x: 0, brake: false, fast: false }
  const height = (x, z) => ground.height(x / metres, z / metres) * metres
  function step(yaw) {
    player.travel({ x: 307, z: 280, yaw })
    const p = root.position.clone()
    const stride = walkStep(0, 0, 0, 1, yaw, false, false, SIM_STEP, dir => incline(p, dir, height))
    player.tick(SIM_STEP, axes)
    const dz = root.position.z - p.z
    assert.ok(Math.abs(dz - stride.vz * SIM_STEP) < 1e-9)
    return Math.abs(dz)
  }
  assert.ok(step(Math.PI) < step(0))
  player.travel({ x: 307, z: 322, yaw: Math.PI / 2 })
  for (let i = 0; i < 120; i++) player.tick(SIM_STEP, axes)
  const blocked = player.x
  assert.ok(blocked > 308 && blocked < 309)
  player.tick(SIM_STEP, { ...axes, forward: -1 })
  assert.ok(player.x < blocked)
})

test('雨中双键刹车优先，环视后再回正，航拍和暂停停车且保持体力、导航与骑乘', () => {
  const root = new T.Group(), camera = new T.PerspectiveCamera(56, 1.6, 0.19, 3500)
  const profile = { state: { weather: 'rain' }, ride() {} }
  const player = visitor(new T.Scene(), { colliders: [] }, ground, { root, update() {} },
    profile, route, () => {}, () => {})
  player.social.update = () => {}
  player.travel(byId('gate'))
  player.mount()
  player.guide(byId('bridge'))
  const bike = player.bike
  const axes = { forward: 1, x: 0, fast: true, brake: false }
  player.turn(0.43, 0)
  const yaw = player.yaw
  for (let i = 0; i < 18; i++) player.tick(SIM_STEP, axes)
  assert.equal(player.yaw, yaw)
  assert.ok(bike.wet && bike.cycle.boosting && bike.speed > 0)
  const speed = bike.speed
  player.tick(SIM_STEP, { ...axes, brake: true })
  assert.ok(bike.brake && !bike.cycle.boosting && bike.speed < speed)
  profile.state.weather = 'sun'
  for (let i = 0; i < 90; i++) player.tick(SIM_STEP, axes)
  assert.ok(!bike.wet && Math.abs(player.yaw - bike.yaw) < 0.04)
  const parked = bike.position.clone(), remaining = bike.cycle.boost
  player.view = 2
  assert.ok(!bike.sprint && !bike.speed && !bike.brake && !bike.cycle.vx && !bike.cycle.vz)
  for (let i = 0; i < 60; i++) player.tick(SIM_STEP, axes)
  player.draw(0, camera)
  assert.ok(player.fly.target.distanceTo(parked) > 100 && camera.near > 1)
  assert.equal(player.goal.id, 'bridge')
  assert.equal(player.bike, bike)
  assert.equal(bike.cycle.boost, remaining)
  assert.ok(bike.position.equals(parked))
  player.view = 1
  player.draw(0, camera)
  assert.equal(camera.near, 0.19)
  assert.equal(camera.fov, driverFov(bike.kind, camera.aspect, 0))
  player.tick(SIM_STEP, axes)
  player.freeze()
  const rest = bike.position.clone()
  player.tick(SIM_STEP, { ...axes, forward: 0, fast: false })
  assert.ok(bike.position.equals(rest))
})

test('从南门骑车，按住奔跑会加速，松开后恢复普通骑行', () => {
  function ride(fast) {
    const player = visitor(new T.Scene(), { colliders: [] }, ground, { root: new T.Group() },
      { ride() {} }, route, () => {}, () => {})
    player.travel(byId('gate'))
    player.mount()
    assert.ok(player.bike)
    const axes = { forward: 1, x: 0, brake: false, fast }
    for (let i = 0; i < 30; i++) player.tick(1 / 60, axes)
    const speed = player.bike.speed
    player.tick(1 / 60, { ...axes, fast: false })
    assert.equal(player.bike.cycle.boosting, false)
    return speed
  }
  assert.ok(ride(true) > ride(false))
})

test('10 × 18 骑行路线按车身四角避障，下车点能换步行到达原目标', () => {
  const { cycles, floor } = fleet(new T.Scene(), { colliders: [] }, ground)
  const finalWalk = new Set(['bridge', 'north', 'stadium', 'zjui', 'zje'])
  for (const [index, [name, x, z]] of stands.entries()) {
    const bike = cycles.bikes[index]
    const body = { ...bike.body }, start = bike.position.clone()
    for (const dest of places) {
      const title = name + ' → ' + dest.name
      const line = route({ x, z }, dest, true)
      assert.ok(line.length >= 2, title)
      const stop = line.findIndex((p) => p.dismount)
      assert.notEqual(stop, 0, title)
      assert.equal(stop > 0, finalWalk.has(dest.id), title)
      assert.equal(line.filter((p) => p.dismount).length, Number(stop > 0))
      assert.equal(distance(line.at(-1), dest), 0)
      assert.match(routeLabel(line, true), stop > 0 ? /骑行.+步行/ : /^骑行约/)
      const last = stop > 0 ? stop : line.length - 1
      for (let i = 1; i < line.length; i++) {
        const a = line[i - 1], b = line[i]
        assert.ok(ground.clear(a, b), title)
        if (i > last) continue
        const angle = Math.atan2(b.x - a.x, b.z - a.z), c = Math.cos(angle), s = Math.sin(angle)
        const ticks = Math.max(1, Math.ceil(distance(a, b) / 0.1))
        for (let j = 0; j <= ticks; j++) {
          const px = a.x + (b.x - a.x) * j / ticks, pz = a.z + (b.z - a.z) * j / ticks
          for (const u of [-body.w / 2, body.w / 2]) for (const v of [-body.d / 2, body.d / 2]) {
            const X = px + (u * c + v * s) / metres, Z = pz + (v * c - u * s) / metres
            assert.ok(bikeSurface(ground, X, Z), title)
            assert.ok(Math.abs(ground.height(X, Z) * metres) <= 0.35)
            assert.ok(Math.abs(X - 307) >= 2.5 || Z < 258 || Z > 386)
          }
        }
      }
      // Use the actual parking solver at the final heading, including
      // the other nine parked bikes. Replan from the side we stepped to.
      const end = line[last], prev = line[last - 1]
      const X = end.x * metres, Z = end.z * metres, Y = floor(X, Z)
      Object.assign(bike.body, { x: X, y: Y, z: Z, rot: Math.atan2(end.x - prev.x, end.z - prev.z) })
      bike.position.set(X, Y, Z)
      assert.ok(cycles.enter(bike), title)
      const drop = cycles.exit(bike)
      assert.ok(drop, title)
      const foot = localPoint(drop)
      assert.ok(ground.clear(foot, end), title)
      const step = route(foot, dest)
      assert.ok(step.length >= 2 && !step.some((p) => p.dismount), title)
      assert.match(routeLabel(step, false), /^步行约/)
    }
    Object.assign(bike.body, body)
    bike.position.copy(start)
  }
})
