import assert from 'node:assert/strict'
import test from 'node:test'
import { Mesh, Scene, Vector3, PerspectiveCamera, Raycaster, LinearMipmapLinearFilter } from 'three'
import { yiwu } from '../src/yiwu.js'
import { walkLens, walkRoutes } from '../src/walkRules.js'
import { local } from '../../../engine/scene/kit.js'
import { createFlight, launches, launchNear } from '../src/kiteRules.js'
import { flightView } from '../src/kiteArt.js'
import { prepareCampus } from '../../../engine/scene/campus.js'
import { buildDistrict } from '../src/district.js'
import { promenade, reeds } from '../src/promenade.js'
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
  let lawn
  const gallery = [], signs = []
  const kit = {
    colliders,
    glass: { envMap: null },
    tiles: null,
    box: noop,
    roof: noop,
    grouped(g,material) {
      if (g.type==='PlaneGeometry' && g.parameters.width===4200) lawn = new Mesh(g,material)
    },
    poster(x,y,z,w,h,rot,draw) {
      const text = []
      draw(new Proxy({fillText:s=>text.push(s)}, {get:(g,key)=>g[key] ?? (()=>ctx)}),512,512*h/w)
      if (text[0]?.startsWith('#')) signs.push(text)
    },
    sign: noop,
    cylinder: noop,
    mesh: (g, m) => new Mesh(g, m),
    obstacle(x, z, w, d, rot = 0, h = 20) {
      colliders.push({ x, z, w, d, rot, h })
    },
  }
  const routes = branchTraffic(campus)
  let entries, terrain, festival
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
    const district = buildDistrict(kit, scene, campus)
    entries = district.entries
    festival = district.commons.festival
    terrain = branchGrounds(scene, kit, campus, entries, routes)
    for (const entry of entries) {
      function roomKit(u, v) {
        return {
          ...kit,
          grouped(plane,material) { gallery.push({id:entry.id,plane,material}) },
          obstacle(x, z, w, d, rot = 0, h = 20) {
            kit.obstacle(...pointAt(entry, x + u, z + v), w, d, entry.rot + rot, entry.base + h)
          },
        }
      }
      fitRoom(roomKit(0, 0), entry, {})
      for (const side of [-1, 1]) furnishedRoom(roomKit(side * 6.4, -10.125), entry.kind, side)
    }
  } finally {
    if (previousPath) globalThis.Path2D = previousPath
    else delete globalThis.Path2D
    if (previousImage) globalThis.Image = previousImage
    else delete globalThis.Image
    if (previous) globalThis.document = previous
    else delete globalThis.document
  }
  const height = terrain.surfaceHeight
  const cars = createTraffic(scene, kit, campus.data, height, routes)
  const cycles = createBikes(scene, kit, campus.data, height, routes.bikes)
  labelFleet(routes, cars, cycles)
  return { campus, entries, colliders, routes, cars, cycles, height, festival, scene, lawn, gallery, signs, waterUpdate:terrain.waterUpdate }
}


for (const source of branches) {
  const { campus, entries, colliders, routes, cars, cycles, height, festival, scene, lawn, gallery, signs, waterUpdate } = setup(source)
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

  test('公共科研街和行政中心的门前步道连续，按原直达点朝向直走可入楼', () => {
    assert.deepEqual(data.approaches.map(a=>a.building),[20,15])
    const footprints = [...data.buildings,...data.sports,...data.water]
    for (const a of data.approaches) {
      const e = entries.find(row=>row.id===a.building)
      const [title,x,z,yaw] = stops.find(s=>s[6]===a.stop)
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
      const p = new Vector3(x,0,z)
      const dx = Math.sin(yaw)*.15, dz = -Math.cos(yaw)*.15
      let atDoor
      for (let i=1;i<=220;i++) {
        moveWithCollisions(p,dx,dz,colliders)
        assert.ok(Math.hypot(p.x-x-i*dx,p.z-z-i*dz)<.001,title)
        const [u,v] = relative(e,p.x,p.z)
        if (v>0) assert.ok(height(p.x,p.z)>.016,title+' / '+[p.x,p.z])
        else if (!atDoor) atDoor = [u,v]
        if (v < -1.6) break
      }
      assert.ok(atDoor && Math.abs(atDoor[0])<.5,title)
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
