import assert from 'node:assert/strict'
import test from 'node:test'
import { Mesh, Scene, Vector3 } from 'three'
import { yiwu } from '../src/yiwu.js'
import { prepareCampus } from '../../../engine/scene/campus.js'
import { buildDistrict } from '../src/district.js'
import { branchGrounds } from '../src/gardens.js'
import { branchTraffic, campusWalks, labelFleet } from '../src/routes.js'
import { createTraffic } from '../../../gameplay/roaming/traffic.js'
import { createBikes } from '../../../gameplay/roaming/bikes.js'
import { moveWithCollisions } from '../../../engine/avatar/walker.js'
import { inside } from '../../../engine/scene/grounds.js'
import { courtFor } from '../../../gameplay/roaming/court.js'
import { campusNavigator } from '../src/navigator.js'
import { fitRoom, furnishedRoom, insideEntry, pointAt, programs, relative, roomName } from '../src/rooms.js'

const branches = [yiwu]
const noop = () => {}

// Keep actual landmark meshes, collision hulls and furnished-room coordinates.
// Only labels and batched rendering need stand-ins when running without WebGL.
function setup(source) {
  const campus = prepareCampus(source)
  const scene = new Scene()
  const colliders = []
  const kit = {
    colliders,
    glass: { envMap: null },
    tiles: null,
    box: noop,
    roof: noop,
    grouped: noop,
    poster: noop,
    sign: noop,
    cylinder: noop,
    mesh: (g, m) => new Mesh(g, m),
    obstacle(x, z, w, d, rot = 0, h = 20) {
      colliders.push({ x, z, w, d, rot, h })
    },
  }
  const routes = branchTraffic(campus)
  let entries, terrain
  const previousImage = globalThis.Image
  globalThis.Image = class {
    set src(url) { this.onload() }
  }
  const previous = globalThis.document
  const previousPath = globalThis.Path2D
  globalThis.Path2D = class {}
  const ctx = new Proxy({}, { get: () => () => ctx })
  globalThis.document = {
    createElement: () => ({ getContext: () => ctx }),
    createElementNS: () => ({ addEventListener: noop, removeEventListener: noop }),
  }
  try {
    entries = buildDistrict(kit, scene, campus).entries
    terrain = branchGrounds(scene, kit, campus, entries, routes)
  } finally {
    if (previousPath) globalThis.Path2D = previousPath
    else delete globalThis.Path2D
    if (previousImage) globalThis.Image = previousImage
    else delete globalThis.Image
    if (previous) globalThis.document = previous
    else delete globalThis.document
  }
  for (const entry of entries) {
    function roomKit(u, v) {
      return {
        ...kit,
        obstacle(x, z, w, d, rot = 0, h = 20) {
          kit.obstacle(...pointAt(entry, x + u, z + v), w, d, entry.rot + rot, entry.base + h)
        },
      }
    }
    fitRoom(roomKit(0, 0), entry, {})
    for (const side of [-1, 1]) furnishedRoom(roomKit(side * 6.4, -10.125), entry.kind, side)
  }
  const height = terrain.surfaceHeight
  const cars = createTraffic(scene, kit, campus.data, height, routes)
  const cycles = createBikes(scene, kit, campus.data, height, routes.bikes)
  labelFleet(routes, cars, cycles)
  return { campus, entries, colliders, routes, cars, cycles, height }
}


for (const source of branches) {
  const { campus, entries, colliders, routes, cars, cycles, height } = setup(source)
  const { name, frame, data, stops, permitted } = campus

  test('义乌迎新蓝 M4 使用本校区车身文字和双语车名', () => {
    const m4 = cars.cars.find(v => v.type === 'm4')
    assert.equal(m4.campusLabel, 'YIWU')
    assert.equal(m4.plateLabel, 'ZJU · M4')
    assert.equal(m4.name, '迎新蓝 · M4')
    assert.equal(m4.en, 'Blue · M4')
  })

  function clear(label, x, z) {
    assert.ok(permitted(x, z), label)
    const pos = new Vector3(x, 0, z)
    moveWithCollisions(pos, 0, 0, colliders)
    assert.ok(Math.hypot(pos.x - x, pos.z - z) < 0.001, label)
  }

  test(name + '地图边界、球场与全部直达点共用米制坐标，出生时不穿墙、不落水', () => {
    assert.equal(data.meta.unit, 'm')
    assert.ok(data.boundary.length >= 4)
    assert.ok(stops.length >= 6)
    assert.equal(new Set(stops.map((s) => s[6])).size, stops.length)
    for (const [x, z] of [...data.boundary, ...stops.map((s) => s.slice(1, 3))]) {
      assert.ok(Math.abs(x - frame.x) < frame.size / 2 && Math.abs(z - frame.z) < frame.size / 2)
    }
    assert.equal(permitted(frame.right + 100, frame.bottom + 100), false)
    for (const [label, x, z, yaw, , pitch, slug] of stops) {
      assert.ok([x, z, yaw, pitch].every(Number.isFinite) && slug, label)
      clear(label, x, z)
      assert.ok(Number.isFinite(height(x, z)), label)
      assert.ok(!data.buildings.some((b) => inside(x, z, b.points)), label)
    }
    for (const deck of campus.decks) {
      assert.ok(Math.abs(height(...deck.center) - deck.y) < 1e-5)
    }
    const ball = stops.find((s) => s[6] === 'basketball')
    assert.ok(Math.abs(height(ball[1], ball[2]) - 0.06) < 1e-5)
    assert.deepEqual(ball.slice(1, 4), courtFor(data.sports.find((s) => s.kind === 'basketball')).start)
    for (const field of data.sports.filter((s) => s.kind === 'soccer')) {
      assert.ok(permitted(field.x, field.z))
      assert.equal(data.drivable(field.x, field.z), false)
    }
  })

  test(name + '主路与步道两侧不穿楼、不侵入球场、不落水', () => {
    const footprints = [...data.buildings, ...data.sports]
    for (const road of data.roads) {
      for (let i = 1; i < road.points.length; i++) {
        const [x,z] = road.points[i - 1]
        const [u,v] = road.points[i]
        const dx = u - x, dz = v - z
        const length = Math.hypot(dx,dz)
        assert.ok(length > 0,road.id)
        const steps = Math.ceil(length / 0.5)
        for (let j = 0; j <= steps; j++) {
          for (const side of [-0.5, 0, 0.5]) {
            const d = side * road.width / length
            const a = x + dx * j / steps - dz * d
            const b = z + dz * j / steps + dx * d
            const blocked = footprints.find(f => inside(a,b,f.points))
            assert.ok(!blocked && permitted(a,b),
              [road.id, a.toFixed(2), b.toFixed(2), blocked?.name ?? blocked?.kind ?? '水面或越界'].join(' / '))
          }
        }
      }
    }
  })

  test(name + '每栋开放建筑均可从室外穿过门厅到访两间房，再沿原路返回', () => {
    assert.ok(entries.some((e) => e.kind === 'reading'))
    assert.ok(entries.some((e) => e.kind === 'exchange'))
    for (const e of entries) {
      const [x, z] = pointAt(e, 0, 4.8)
      const p = new Vector3(x, e.base, z)
      function walk(u, v) {
        const [X, Z] = pointAt(e, u, v)
        assert.ok(permitted(X, Z), e.name)
        moveWithCollisions(p, X - p.x, Z - p.z, colliders)
        assert.ok(Math.hypot(X - p.x, Z - p.z) < 0.001, e.name + ' / ' + [u, v])
        return relative(e, p.x, p.z)
      }
      assert.ok(insideEntry(e, ...walk(0, -2.35)))
      for (const side of [-1, 1]) {
        const u = side * 6.4
        walk(u, -2.35)
        assert.equal(roomName(e, ...walk(u, -11.3)), programs[e.kind][Number(side > 0)])
        walk(u, -2.35)
        walk(0, -2.35)
      }
      assert.equal(insideEntry(e, ...walk(0, 4.8)), false)
    }
  })

  test(name + '志愿者、步行路线和加速带均在本校区', () => {
    const { host, ambassadors, paths } = campusWalks(campus, colliders)
    clear('志愿者', host[0], host[1])
    for (const buddy of ambassadors) clear(buddy.profile.name, ...buddy.pose)
    assert.ok(paths.length > 0)
    for (const { points } of paths) {
      for (const p of points) assert.ok(permitted(...p))
    }
    assert.ok(routes.boosts.length > 0)
    for (const p of routes.boosts) assert.ok(data.drivable(...p))
  })

  test(name + '护照各站的步行线路绕过建筑，能经过湖心桥，金圈可达', () => {
    const fixed = colliders.filter(b => !b.vehicle)
    const trail = campusNavigator(campus,fixed,height)
    for (const [i,j] of [[0,1],[1,2],[2,3]]) {
      const [,x,z] = stops[i]
      const [,gx,gz] = stops[j]
      const points = trail(x,z,{x:gx,z:gz})
      assert.ok(points.length > 2)
      assert.deepEqual(points.at(-1),[gx,gz])
      if (i === 1) assert.ok(points.some(([u,v])=>u>145 && u<175 && Math.abs(v)<5))
      const p = new Vector3(x,0,z)
      for (const [u,v] of points) {
        assert.ok(campus.permitted(u,v))
        moveWithCollisions(p,u-p.x,v-p.z,fixed)
        assert.ok(Math.hypot(p.x-u,p.z-v) < 0.001, [i,j,u,v,p.x,p.z].join(' / '))
      }
    }
  })

  test(name + '每辆车都有可用车位，玩家可以上车、下车并再次找到车辆', () => {
    assert.deepEqual(
      cars.cars.filter((v) => !v.body.autonomous).map((v) => v.type),
      routes.parking.map((p) => p[1]),
    )
    assert.equal(
      cars.cars.filter((v) => v.body.autonomous).length,
      routes.lines.flatMap((l) => l.fleet).length,
    )
    assert.deepEqual(
      cycles.bikes.map((v) => v.name),
      routes.bikes.map((p) => p[0]),
    )
    for (const [api, vehicles] of [
      [cars, cars.cars],
      [cycles, cycles.bikes],
    ]) {
      for (const v of vehicles) {
        const { x, z } = v.position
        assert.match(v.en, /^[A-Za-z]/, v.name)
        assert.doesNotMatch(v.en, /undefined|[\p{Script=Han}]/u)
        assert.ok(data.drivable(x, z), v.name)
        assert.ok(v.spawn, v.name)
        clear(v.name, v.spawn.x, v.spawn.z)
        assert.equal(api.nearest(v.spawn)?.name, v.name)
        assert.ok(api.enter(v), v.name)
        const exit = api.exit(v)
        assert.ok(exit, v.name)
        clear(v.name, exit.x, exit.z)
        assert.equal(api.nearest(exit)?.name, v.name)
      }
    }
  })

  test(name + '校门的汽车和单车可以实际前进和刹停', () => {
    for (const [api, v] of [
      [cars, cars.cars[0]],
      [cycles, cycles.bikes[0]],
    ]) {
      const start = v.position.clone()
      assert.ok(api.enter(v))
      for (let i = 0; i < 25; i++) api.drive(v, 1 / 30, 1, 0, false, [])
      assert.ok(v.position.distanceTo(start) > 0.5, v.name)
      for (let i = 0; i < 32; i++) api.drive(v, 1 / 30, 0, 0, true, [])
      assert.equal(v.speed, 0)
      assert.ok(api.exit(v))
    }
  })
}
