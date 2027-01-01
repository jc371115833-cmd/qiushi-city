import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { Scene, Vector3, PerspectiveCamera, Raycaster, LinearMipmapLinearFilter } from 'three'
import { walkLens, walkRoutes } from '../src/walkRules.js'
import { local } from '../../../engine/scene/kit.js'
import { createFlight, launches, launchNear } from '../src/kiteRules.js'
import { flightView } from '../src/kiteArt.js'
import { promenade, reeds } from '../src/promenade.js'
import { moveWithCollisions } from '../../../engine/avatar/walker.js'
import { inside } from '../../../engine/scene/grounds.js'
import { courtFor } from '../../../gameplay/roaming/court.js'
import { campusWalks } from '../src/routes.js'
import { createPedestrians } from '../src/pedestrians.js'
import { insideEntry, pointAt, programs, relative, roomName } from '../src/rooms.js'
import { story } from '../src/gameRules.js'
import { bookmarkName, createBookHunt, dailyClue } from '../src/bookHunt.js'
import { campusScene } from './scene.js'

const noop = () => {}

describe('义乌实景与道路', () => {
  const { campus, entries, network, colliders, routes, cars, cycles, height,
    festival, scene, lawn, gallery, signs, waterUpdate } = campusScene()
  const { name, frame, data, stops, permitted } = campus

  test('环湖跑道接缝平齐，石岸低于平台，新增水生植物不侵入步道', () => {
    const ring = data.roads.find(r=>r.id==='lakeside').points
    assert.deepEqual(ring[0],ring.at(-1))
    const {position,normal} = promenade(data).attributes
    for (let i=0;i<position.count;i++) {
      const x = position.getX(i), z = position.getZ(i), y = position.getY(i)
      assert.ok(normal.getY(i)>0 && y<=.086)
      assert.ok(height(x,z)>=y-.001)
    }
    let count=0
    reeds(data.water,{tri(...points) {
      for (const [x,y,z] of points.slice(0,3)) {
        assert.ok(data.water.slice(0,2).some(w=>inside(x,z,w.points)))
        assert.ok(y<1)
      }
      count++
    }})
    assert.ok(count>0 && count<5000)
  })

  test('外立面 22 处楼牌及 13 个门厅内外的门牌沿用校图编号、中文名和官方英文名', () => {
    for (const b of data.buildings) {
      const label = '#'+String(b.id).padStart(2,'0')
      const matches = signs.filter(([s])=>s===label)
      assert.equal(matches.length,b.kind ? 3 : 1,b.name)
      for (const match of matches) assert.deepEqual(match,[label,b.name,b.en.toUpperCase()])
    }
  })

  test('国际馆、图书馆和科研楼 C 的 16 幅画共用图集，朝向走廊并与各自画框对齐', () => {
    assert.deepEqual([16,1,19].map(id=>gallery.filter(p=>p.id===id).length),[8,4,4])
    assert.equal(new Set(gallery.map(p=>p.material)).size,1)
    const cells = new Set()
    for (const {id,plane} of gallery) {
      const {uv,position,normal} = plane.attributes
      const side = Math.sign(position.getX(0))
      const column = Math.floor(uv.getX(0)*4)
      assert.equal(column,id===16 ? Number(side>0) : id===1 ? 2 : 3)
      const cell = Math.floor(uv.getY(0)*4)*4+column
      for (let i=0;i<position.count;i++) {
        assert.ok(side*normal.getX(i)<-.999)
        assert.ok(Math.abs(Math.abs(position.getX(i))-2.009)<1e-4)
        assert.ok(Math.abs(position.getY(i)-1.372)<.68)
        assert.equal(Math.floor(uv.getY(i)*4)*4+Math.floor(uv.getX(i)*4),cell)
      }
      cells.add(cell)
    }
    assert.equal(cells.size,16)
  })

  test(name + '湖面倒影看不到水下草地，近景共享一次反射、远景回退并保留浅岸水色', () => {
    const mirrors = []
    scene.traverse(object=>{ if (object.isReflector) mirrors.push(object) })
    assert.equal(mirrors.length,1)
    const [lake] = mirrors
    const camera = new PerspectiveCamera(60,1366/820,.19,1500)
    const [x,z] = data.water[0].points[0]
    camera.position.set(x,15.75,z)
    camera.lookAt(x,11.9,z-19)
    camera.updateMatrixWorld()
    lake.updateMatrixWorld()
    waterUpdate(1,camera)
    // Run Three's real mirror camera math with a no-op renderer, including
    // the oblique clip at which the old lawn first appeared about 51 m out.
    lake.onBeforeRender({
      getRenderTarget:noop, setRenderTarget:noop, render:noop,
      xr:{}, shadowMap:{}, state:{buffers:{depth:{setMask:noop}}},
    },scene,camera)
    const ground = new Vector3(x,-.008,z-80)
    const visible = eye=>new Raycaster(eye,ground.clone().sub(eye).normalize()).intersectObject(lawn).length>0
    assert.ok(visible(camera.position))
    assert.ok(!visible(lake.camera.position))
    const {lakeField,lakeFrame,t} = lake.material.uniforms
    const {data:map,width:n} = lakeField.value.image
    assert.equal(lakeField.value.minFilter,LinearMipmapLinearFilter)
    const bank = (x,z)=>{
      const frame = lakeFrame.value
      const i = Math.floor(((x-frame.x)/frame.z+.5)*n)
      const j = Math.floor(((z-frame.y)/frame.z+.5)*n)
      return map[(j*n+i)*4+2]
    }
    assert.ok(bank(x,z)>175)
    assert.equal(bank(156,-65),0)
    assert.equal(t.value,1)
    const far = lake.parent.children.find(m=>m!==lake && m.geometry===lake.geometry)
    assert.ok(lake.visible && !far.visible)
    camera.position.y = 100
    waterUpdate(2,camera)
    assert.ok(!lake.visible && far.visible)
  })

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

  test('湖山路口保留双向通行及校名石前的人行道，旧标记不会夹在石头与花坛之间', () => {
    const [, x, z, yaw] = stops.find(s => s[6] === 'hushan')
    const plaque = scene.getObjectByName('Hushan · inscription')
    assert.ok(plaque)
    const position = plaque.getWorldPosition(new Vector3())
    const approach = new Vector3(x, 1.67, z)
    // The tablet is on the left of an arriving player, facing the street.
    const bearing = Math.atan2(position.x - x, z - position.z)
    assert.ok(bearing < yaw - .08 && bearing > yaw - .35)
    const ray = new Raycaster(approach, position.clone().sub(approach).normalize())
    assert.ok(ray.intersectObject(plaque).length)
    for (const lane of [-3.9, 3.9]) {
      const p = new Vector3(x, .04, lane)
      moveWithCollisions(p, 42, 0, colliders, 1)
      assert.ok(Math.hypot(p.x - x - 42, p.z - lane) < .001)
    }
    for (let z = -22; z < -5; z += .25) clear('湖山路人行道', -191.55, z)
    // A point can be stuck between two obstacles even if a full pass returns
    // the same position. Test each obstacle independently after landing.
    const walls = colliders.filter(c => Math.abs(c.x - position.x) < 4 && Math.abs(c.z - position.z) < 6)
    for (let i = 0; i <= 12; i++) {
      const p = new Vector3(-190.35 + i * .2, .037, -16.84)
      const old = p.clone()
      moveWithCollisions(p, 0, 0, colliders)
      assert.ok(p.distanceTo(old) < 2)
      for (const wall of walls) assert.ok(moveWithCollisions(p.clone(), 0, 0, [wall]).distanceTo(p) < .0001)
    }
  })

  test('食堂四面拱廊的铺地连续，步行能绕楼，靠墙时不会从玻璃窗穿过', () => {
    const b = data.buildings.find(b => b.type === 'dining')
    for (let i = 0; i < 4; i++) {
      const angle = b.angle + i * Math.PI / 2
      const half = (i % 2 ? b.d : b.w) / 2
      const face = (i % 2 ? b.w : b.d) / 2
      const at = (u,v) => local(b.x, b.z, angle, u, face + v)
      for (let u = -half - 2; u <= half + 2; u += .5) {
        const [x,z] = at(u, 2)
        assert.ok(height(x,z) >= .03, String([i,u]))
        clear('食堂拱廊', x, z)
        if (Math.abs(u) >= half - 1 || !i && Math.abs(u) < 3) continue
        const p = new Vector3(x,.03,z)
        const [a,c] = at(u,-1)
        moveWithCollisions(p, a - x, c - z, colliders)
        assert.ok((p.x - b.x) * Math.sin(angle) + (p.z - b.z) * Math.cos(angle) > face + .9, String([i,u]))
      }
    }
  })

  test('三位伙伴同行的玩家双侧路线、步态轴、返程与投影不穿墙、不落水',()=>{
    const { ambassadors } = campusWalks(campus,colliders)
    for (const route of walkRoutes(stops)) {
      const { id, guide, point, stand } = route
      const [first,final] = route.stops
      for (let i=0; i<=final*5+10; i++) {
        const d = i/5
        for (const p of [point(d),point(d,-1),point(d,1),guide(d)]) {
          clear(id+' / '+d,p.x,p.z)
          assert.ok(!data.water.some(a=>inside(p.x,p.z,a.points)))
          assert.ok(Number.isFinite(height(p.x,p.z)))
        }
      }
      clear(id+' · 展示',stand.x,stand.z)
      for (const side of [-1,1]) {
        const panel = point(first+3.7,1.37*side)
        clear(id+' · 选择',panel.x,panel.z)
      }
      const [x,z] = ambassadors[route.station].pose
      const end = guide(final+1.65)
      for (let i=0; i<=140; i++) clear(id+' · 返程',end.x+(x-end.x)*i/140,end.z+(z-end.z)*i/140)
    }
  })

  test('桌面和横竖手机跟随视角能同时看到伙伴和两处作品',()=>{
    for (const r of walkRoutes(stops)) for (const aspect of [1366/820,390/844,844/390,320/720]) {
      const camera = new PerspectiveCamera(walkLens(aspect),aspect,.19,1600)
      const pitch = -.142
      for (const [i,d] of r.stops.entries()) {
        const view = r.point(d-5.85*Math.cos(pitch))
        camera.position.set(view.x,2.12-5.85*Math.sin(pitch),view.z)
        camera.rotation.set(pitch,-r.yaw,0,'YXZ')
        camera.updateMatrixWorld()
        const inside = (p,y) => {
          const ndc = new Vector3(p.x,y,p.z).project(camera)
          assert.ok(Math.abs(ndc.x)<.98 && Math.abs(ndc.y)<.93 && Math.abs(ndc.z)<1,r.id+' / '+aspect+' / '+ndc.toArray())
        }
        inside(r.guide(d+1.65),1.85)
        inside(r.guide(d+1.65),.1)
        if (!i) for(const side of [-1,1]) inside(r.point(d+3.7,2.65*side),1.4)
        else {
          for (const h of [1.7,4.2]) inside(r.stand,h)
          const width = r.station === 1 ? 1.8 : 1.5
          for (const side of [-1,1]) inside(r.point(d+2.5,side*width-r.side*1.66),3)
        }
      }
    }
  })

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

  test('公共科研街和行政中心的门前步道连续', () => {
    assert.deepEqual(data.approaches.map(a=>a.building),[20,15])
    const footprints = [...data.buildings,...data.sports,...data.water]
    for (const a of data.approaches) {
      const e = entries.find(row=>row.id===a.building)
      const [title,x,z] = stops.find(s=>s[6]===a.stop)
      assert.equal(title,e.name)
      assert.ok(inside(x,z,a.points),title)
      const n = Math.ceil(a.d/.4)
      for (let i=0;i<=n;i++) {
        for (const s of [-1,0,1]) {
          const [u,v] = local(a.x,a.z,a.angle,s*(a.w/2-.05),(i/n-.5)*(a.d-.1))
          assert.ok(!footprints.some(b=>inside(u,v,b.points)),title)
          assert.ok(height(u,v)>.016,title+' / '+[u,v])
          clear(title,u,v)
        }
      }
    }
  })

  test('11 个楼宇直达点沿初始朝向可穿过正门，无须沿墙滑行', () => {
    const doors = { hall: 16, library: 1, tower: 19, street: 6, forum: 12, teaching: 3,
      dining: 5, residence: 7, sports: 2, avenue: 20, admin: 15 }
    for (const [slug,id] of Object.entries(doors)) {
      const e = entries.find(row=>row.id===id)
      const [title,x,z,yaw] = stops.find(s=>s[6]===slug)
      assert.equal(title,e.name)
      const p = new Vector3(x,0,z)
      const dx = Math.sin(yaw)*.15, dz = -Math.cos(yaw)*.15
      // These three arrivals start on grass or cross it before the doorstep.
      const grass = ['dining','teaching','sports'].includes(slug)
      let atDoor
      const steps = Math.ceil((Math.hypot(e.x-x, e.z-z) + 3)/.15)
      for (let i=1;i<=steps;i++) {
        moveWithCollisions(p,dx,dz,colliders)
        assert.ok(Math.hypot(p.x-x-i*dx,p.z-z-i*dz)<.001,title)
        const [u,v] = relative(e,p.x,p.z)
        assert.ok(permitted(p.x,p.z),title+' / '+[p.x,p.z])
        if (v>0) assert.ok(height(p.x,p.z) > (grass ? -.009 : .016),title+' / '+[p.x,p.z])
        else if (!atDoor) atDoor = [u,v]
        if (v < -1.6) break
      }
      assert.ok(atDoor && Math.abs(atDoor[0] - (slug === 'tower' ? -1 : 0)) < .15,title)
      assert.ok(insideEntry(e,...relative(e,p.x,p.z)),title)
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

  test('每日寻书按本地日历轮换，六处过道实走可见，隔架和路过不触发寄语', () => {
    const shelves = new Set(), cities = new Set()
    const events = []
    let now = new Date(2026, 11, 29)
    const hunt = createBookHunt(scene, note => events.push(note), () => now)
    for (let i = 0; i < 6; i++) {
      now = new Date(2026, 11, 29 + i)
      const pick = dailyClue(now)
      assert.deepEqual(pick, dailyClue(new Date(2026, 11, 29 + i, 23, 59)))
      shelves.add(pick.number)
      cities.add(pick.city.code)
      const x = 6.4 + pick.x, z = pick.z - 10.125
      const active = { e: entries.find(e=>e.id===1), x: 6.4, z: z + .85 }
      hunt(2.1, active)
      assert.ok(events.at(-1).includes(pick.clue[0]))
      events.length = 0
      for (const e of entries.filter(e => e.kind === 'reading')) {
        const hall = scene.getObjectByName(e.name + ' / 首层')
        const pin = hall.getObjectByName(bookmarkName)
        hall.updateMatrixWorld(true)
        const [u, v] = pointAt(e, 6.4, -8.54)
        const p = new Vector3(u, e.base, v)
        for (const across of [6.4, x]) {
          const [a, b] = pointAt(e, across, z + .85)
          moveWithCollisions(p, a - p.x, b - p.z, colliders)
          assert.ok(Math.hypot(p.x - a, p.z - b) < .01, e.name)
        }
        const eye = p.clone().add(new Vector3(0, 1.61, 0))
        const target = pin.getWorldPosition(new Vector3())
        const sight = new Raycaster(eye, target.clone().sub(eye).normalize())
        assert.equal(sight.intersectObject(hall)[0]?.object.name, bookmarkName, e.name)
        moveWithCollisions(p, target.x - p.x, target.z - p.z, colliders)
        assert.ok(Math.hypot(p.x - target.x, p.z - target.z) > .32, e.name)
      }
      hunt(.05, { ...active, x, z: z - .85 })
      assert.equal(events.length, 0)
      hunt(.05, { ...active, x })
      assert.ok(events[0].includes(pick.city.greeting))
      hunt(.05, null)
      hunt(.05, { ...active, x })
      assert.equal(events.length, 1)
    }
    assert.equal(shelves.size, 6)
    assert.equal(cities.size, 3)
  })

  test('共享人群保留义乌志愿者和三位伙伴，同行时不打断带路', () => {
    const paths = campusWalks(campus, colliders)
    const walker = { root: new Scene() }
    const crowd = createPedestrians(new Scene(), walker, colliders, height, paths)
    assert.equal(crowd.volunteer.name, '小义')
    assert.equal(crowd.volunteer.greetingEn, 'Welcome to Yiwu!')
    const hint = crowd.people.find(p => p.name === 'Mina')
    assert.match(hint.greeting, /开架书库.*纸飞机/)
    assert.match(hint.greetingEn, /paper plane.*Open Stacks/)
    const camera = new PerspectiveCamera()
    camera.position.y = 1000
    for (const { profile } of paths.ambassadors) {
      const p = crowd.people.find(person => person.profile === profile)
      assert.equal(p.name, profile.name)
      assert.equal(crowd.guide(p.position), p)
      p.companion = {wave: 1}
      const start = p.position.clone()
      assert.equal(crowd.react(p, 'wave', start), false)
      assert.notEqual(crowd.guide(start), p)
      crowd.update(1/30, camera)
      assert.ok(start.equals(p.position))
      p.companion = null
      assert.equal(crowd.guide(start), p)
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

  // Use the real walking solver between route nodes. Sampling the whole
  // segment catches narrow walls, a missing deck or a path that clips the lake.
  const sites = stops.map(([label, x, z, , y, , id]) => ({ label, x, z, y, id }))
  function walkRoute(from, to) {
    const trip = network.itinerary(from, to)
    const label = from.label + ' → ' + to.label
    assert.ok(trip.complete && trip.path.length >= 2, label)
    assert.equal(trip.walk.length, 0)
    const pos = new Vector3(from.x, height(from.x, from.z), from.z)
    let bridge = false
    for (let i = 1; i < trip.path.length; i++) {
      const a = trip.path[i - 1], b = trip.path[i]
      const steps = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.5)
      for (let j = 1; j <= steps; j++) {
        const x = a.x + (b.x - a.x) * j / steps
        const z = a.z + (b.z - a.z) * j / steps
        assert.ok(permitted(x, z), label)
        moveWithCollisions(pos, x - pos.x, z - pos.z, colliders)
        assert.ok(Math.hypot(pos.x - x, pos.z - z) < 0.001, label + ' ' + [x, z])
        if (x > 145 && x < 175 && Math.abs(z) < 5) bridge = true
      }
    }
    assert.ok(Math.hypot(pos.x - to.x, pos.z - to.z) < 0.001, label)
    return bridge
  }

  test('迎新广场至其余 16 个地标和 13 处楼宇正门均可步行抵达', () => {
    assert.equal(sites.length, 17)
    assert.equal(entries.length, 13)
    for (const site of sites.slice(1)) walkRoute(sites[0], site)
    for (const entry of entries) {
      const [x, z] = pointAt(entry, 0, 4.62)
      walkRoute(sites[0], { label: entry.name, x, z })
    }
  })

  test('护照各站共用导航，前往图书馆会经过湖心桥', () => {
    let previous = sites[0]
    for (const id of story.route) {
      const goal = sites.find(site => site.id === id)
      const bridge = walkRoute(previous, goal)
      if (id === 'library') assert.ok(bridge)
      previous = goal
    }
  })

  test(name + '三处风筝会从原站朝向能实走到达，翼台入口不穿栏，临水边缘有保护', () => {
    for (const c of launches) {
      const [,x,z,angle] = stops.find(stop=>stop[6]===c.stop)
      const yaw = angle+(c.stop==='tower' ? Math.PI/2 : 0)
      const point = new Vector3(x,height(x,z),z)
      assert.equal(launchNear(point),undefined)
      for (let d=0;d<17 && !launchNear(point);d+=0.1) {
        const dx = Math.sin(yaw)*0.1, dz = -Math.cos(yaw)*0.1
        const a = point.x+dx, b = point.z+dz
        moveWithCollisions(point,dx,dz,colliders)
        assert.ok(Math.hypot(point.x-a,point.z-b)<0.001 && permitted(a,b),c.stop+' / '+[a,b])
      }
      assert.equal(launchNear(point),c)
      assert.ok(Math.abs(height(point.x,point.z)-c.deck.y)<0.001,c.stop)
      const lane = data.roads.find(r=>r.id==='pier-'+c.stop)
      const [u,v] = lane.points[0]
      const dx=c.x-u, dz=c.z-v, len=Math.hypot(dx,dz)
      for (let i=0;i<=100;i++) for (const shift of [-1.48,0,1.48]) {
        const a=u+dx*i/100-dz/len*shift, b=v+dz*i/100+dx/len*shift
        clear(c.stop+' / '+[a,b],a,b)
      }
      point.set(c.x,c.deck.y,c.z)
      const forward = c.stop==='tower' ? -1 : 1
      for(let i=0;i<110;i++) moveWithCollisions(point,0,forward*0.1,colliders)
      assert.ok(permitted(point.x,point.z),c.stop)
      assert.ok(campus.wet(point.x,point.z+forward*1.3),c.stop)
    }
    // Keep the full bridge centreline clear for walking and cycling.
    for (let x=70;x<=238;x+=0.3) for (const z of [-3,0,3]) clear('bridge / '+[x,z],x,z)
  })

  test(name + '风筝跟拍镜头在横竖屏都看得到整张翼面，重试复用飞行模型', () => {
    const sky = new Scene()
    const view = flightView(sky,festival)
    const root = sky.children[0]
    for (const c of launches) for (const aspect of [1366/820,390/844,844/390]) {
      const camera = new PerspectiveCamera(52,aspect,0.19,1500)
      const game = createFlight(c)
      const f = game.state
      view.open(f,false)
      const wing = root.children.find(m=>m.geometry===festival.wings[c.id].geometry)
      assert.ok(wing)
      game.begin()
      for (let i=0;i<900 && f.phase==='flying';i++) {
        game.aim(...c.gates[f.passes.length])
        game.step(1/60)
        if (i%9!==0) continue
        view.draw(f,camera)
        camera.updateMatrixWorld()
        root.updateMatrixWorld()
        const positions = wing.geometry.attributes.position
        for(let j=0;j<positions.count;j++) {
          const v = new Vector3().fromBufferAttribute(positions,j).applyMatrix4(wing.matrixWorld).project(camera)
          assert.ok(Math.max(Math.abs(v.x),Math.abs(v.y),Math.abs(v.z))<1,c.stop+' / '+aspect+' / '+v.toArray())
        }
      }
      assert.equal(f.phase,'finished')
      const count = root.children.length
      view.close()
      assert.equal(root.visible,false)
      view.open(createFlight(c).state,true)
      assert.equal(root.children.length,count)
      view.close()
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
    assert.deepEqual(cycles.bikes.map(v => v.kind), ['bike','scooter','board','bike','scooter','board'])
    for (const [i,v] of cycles.bikes.entries()) {
      const [name,,,,,en] = routes.bikes[i]
      const labels = { bike:['单车','bike'], scooter:['小电驴','Scooter'], board:['长板','Longboard'] }[v.kind]
      assert.equal(v.name.split(' · ')[0], name.split(' · ')[0])
      assert.equal(v.en.split(' · ')[0], en.split(' · ')[0])
      assert.ok(v.name.endsWith(labels[0]) && v.en.endsWith(labels[1]))
    }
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
})
