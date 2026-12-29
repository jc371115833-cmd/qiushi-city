import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Scene, Vector3 } from 'three'
import { openSlot } from '../../../platform/storage.ts'
import { yiwu } from '../src/yiwu.js'
import { beginWalk, walkJournal, walkLens, walkRoutes } from '../src/walkRules.js'
import { createWalks } from '../src/walks.js'
import { exhibit } from '../src/cities.js'
import { createPassport } from '../src/gameRules.js'
import { language } from '../src/language.js'

const routes = walkRoutes(yiwu.stops)
const dt = 1/60
const pass = () => true
function memory(initial = null) {
  let raw = initial
  const slot = () => openSlot('yiwu.walks.1',()=>raw,(_,data)=>{ raw = data; return true })
  return { slot, read:()=>raw }
}

function reach(sim, end, side = 0, hz = 60) {
  const {route,last} = sim.state
  const n = Math.ceil((end-last)*hz/2.6)
  for (let i=1; i<=n; i++) sim.step(1/hz,route.point(last+(end-last)*i/n,side),pass)
  for (let i=0; i<hz*2; i++) sim.step(1/hz,route.point(end,side),pass)
  assert.ok(sim.state.ready,route.id+' / '+end)
}

test('同行会合沿用 01、03、04 站，伙伴等候和让路时不虚增步程，越过一段必须折返',()=>{
  assert.deepEqual(routes.map(r=>[r.index+1,r.partner.name]),[[1,'Amani'],[3,'Dilnoza'],[4,'Mali']])
  for (const r of routes) {
    const save = memory()
    const sim = beginWalk(r,walkJournal(save.slot()))
    const s = sim.state
    sim.step(dt,r.point(0),()=>false)
    assert.ok(s.blocked)
    assert.equal(s.front,2.4)
    for (let i=0;i<180;i++) sim.step(dt,r.point(0),pass)
    assert.ok(s.waiting)
    assert.equal(s.travel,0)
    assert.equal(s.reached,0)
    for (let i=0;i<300;i++) sim.step(dt,r.point(r.stops[0]),pass)
    assert.ok(s.retrace)
    assert.equal(s.reached,0)
    assert.equal(sim.reply(),false)
    assert.equal(save.read(),null)
    sim.step(dt,r.point(0),pass)
    reach(sim,r.stops[0])
    assert.ok(sim.reply())
    sim.step(dt,r.point(r.stops[1]+26),pass)
    assert.ok(s.away)
    assert.equal(sim.reply(),false)
  }
})

test('三条同行路线左右回应、暂停后续走、不同帧率均可完成，重游未点亮前保留原作',()=>{
  const save = memory()
  for (const r of routes) {
    for (const choice of [0,1]) {
      const journal = walkJournal(save.slot())
      const sim = beginWalk(r,journal)
      const side = choice ? 1 : -1
      reach(sim,r.stops[0]-2.26,0,30)
      sim.step(dt,r.point(r.stops[0]-2.26,side),pass)
      assert.equal(sim.state.choice,choice)
      assert.equal(sim.reply(),true)
      assert.equal(sim.reply(),false)
      const restored = walkJournal(save.slot())
      assert.equal(restored.pending[r.id],choice)
      assert.equal(restored.finished[r.id],choice ? 0 : undefined)
      assert.equal(beginWalk(r,restored,true).state.stage,0)
      const next = beginWalk(r,restored)
      assert.equal(next.state.stage,1)
      assert.equal(next.state.last,r.stops[0])
      assert.equal(next.reply(),false)
      reach(next,r.stops[1],-side,90)
      assert.equal(next.state.choice,choice)
      assert.equal(next.reply(),true)
      assert.equal(next.reply(),false)
      assert.equal(restored.pending[r.id],undefined)
      assert.equal(restored.finished[r.id],choice)
    }
  }
  assert.equal(walkJournal(save.slot()).count,3)
})

test('拒绝存储、损坏数据和旧页冲突仅影响本地作品，不更改护照、出生点或其它标签页',()=>{
  for (const bad of ['{','0','null',null,undefined,'{"finished":{"tower":"1","hall":true,"library":-1,"else":1}}']) {
    const journal = walkJournal({initial:bad})
    assert.deepEqual(journal.finished,{})
    assert.deepEqual(journal.pending,{})
  }
  const shared = memory()
  const stale = shared.slot()
  const newest = walkJournal(shared.slot())
  newest.record('library',0,true)
  const bytes = shared.read()
  for (const slot of [stale,openSlot('yiwu.walks.1',()=>undefined,()=>false)]) {
    const temp = walkJournal(slot)
    const route = routes[0]
    const sim = beginWalk(route,temp)
    for (const end of route.stops) {
      reach(sim,end)
      assert.equal(sim.reply(),true)
      assert.equal(sim.state.saved,false)
    }
    assert.equal(temp.finished.hall,0)
    assert.equal(shared.read(),bytes)
  }
})

test('真实伙伴跟着地面走，暂停和切换语言不推进，快旅归位，投影按需创建且重访复用',()=>{
  const ctx = new Proxy({}, {get:()=>()=>ctx})
  const before = globalThis.document
  globalThis.document = {createElement:()=>({getContext:()=>ctx})}
  try {
    const player = new Vector3()
    const scene = new Scene()
    const data = memory()
    const old = { best:[87,0,0], next:1, language:'zh', replies:['sw'] }
    const story = createPassport(yiwu,memory(JSON.stringify(old)).slot())
    language.connect(story)
    const height = (x,z)=>Math.sin(.5*x-z)*.04
    const people = routes.map(({station})=>({
      station, position:new Vector3(station,0,0), distance:0, heading:0, rejoin:[],
    }))
    const walls = [{ ...routes[0].guide(7), vehicle:true, w:1.65, d:1.8, h:2 }]
    const walks = createWalks({
      scene, campus:yiwu, people, surfaceHeight:height, player, walls, slot:data.slot(),
      notify:()=>{}, changed:()=>{},
      meet(route,p) { player.set(p.x,height(p.x,p.z),p.z); return true },
    })
    const play = {playing:true}
    const portraitFov = () => walks.viewFov(76,.48)
    assert.equal(walks.pace,2.6)
    assert.equal(portraitFov(),76)
    assert.match(walks.departure(),/同行/)
    language.toggle()
    assert.match(walks.departure(),/walk/)
    language.toggle()
    walks.start('hall')
    assert.equal(walks.active,false,'有车占道时不能把伙伴放进车里')
    assert.equal(data.read(),null)
    walls.pop()
    assert.equal(scene.children.length,0)
    for (let repeat=0; repeat<2; repeat++) for (const r of routes) {
      const p = people[r.station]
      walks.start(r.id)
      walks.update(dt,play)
      assert.equal(walks.pin(),p)
      assert.equal(portraitFov(),walkLens(.48))
      assert.match(walks.render(),new RegExp(r.partner.name))
      const first = p.position.clone()
      for (let i=0;i<90;i++) walks.update(dt,i%2 ? {playing:false} : {playing:true,paused:true})
      assert.equal(first.distanceTo(p.position),0)
      assert.equal(walks.respond(),false)
      for (const endpoint of r.stops) {
        let d = r.lane(player).along
        let indicated = false
        const landmark = !r.station && !walks.state.stage ? exhibit : yiwu.data.buildings.find(b => b.id === r.building)
        for(let i=0;i<850;i++) {
          d = Math.min(d+walks.pace*dt,endpoint)
          const next = r.point(d)
          player.set(next.x,height(next.x,next.z),next.z)
          walks.update(dt,play)
          assert.ok(Math.abs(p.position.y-height(p.position.x,p.position.z)-.004)<1e-6)
          if (p.companion.point === landmark) indicated = true
          if(walks.action() && d===endpoint) break
        }
        assert.ok(indicated,'同行指向实景对应坐标 ' + r.id + ' / ' + endpoint)
        assert.ok(p.companion.point)
        const stage = walks.state.stage
        language.toggle()
        assert.ok(walks.render().includes(r.work[1]))
        assert.equal(walks.state.stage,stage)
        assert.ok(walks.respond())
        language.toggle()
        assert.equal(walks.respond(),false)
        if (!stage) {
          walks.leave(true)
          assert.equal(p.companion,null)
          assert.equal(p.position.x,r.station)
          walks.start(r.id)
          assert.equal(walks.state.stage,1)
        }
      }
      for (let i=0;i<260;i++) walks.update(dt,play)
      assert.equal(walks.active,false)
      assert.equal(portraitFov(),walkLens(.48),'留在原地时保留两件作品的取景')
      const x = player.x
      player.x = x+3.5
      assert.ok(portraitFov()>76 && portraitFov()<walkLens(.48))
      player.x = x+6
      assert.equal(portraitFov(),76)
      player.x = x
      assert.equal(portraitFov(),76,'走开后折返不再抢占玩家镜头')
      assert.equal(p.rejoin.length,1)
      assert.equal(p.companion,null)
      walks.leave(true)
      assert.equal(p.rejoin.length,0)
      assert.equal(p.position.x,r.station)
    }
    assert.equal(scene.children.length,6)
    assert.equal(walks.count,3)
    assert.deepEqual(story.state.best,old.best)
    assert.deepEqual(story.state.replies,old.replies)
    assert.equal(story.state.next,old.next)
    assert.equal(story.state.language,'zh')
  } finally {
    if (before) globalThis.document = before
    else delete globalThis.document
  }
})

test('换校前补存同行的选择。遇到其他页的新作品则停留在本页', () => {
  let raw = null, writable = false
  const open = () => walkJournal(openSlot('yiwu.walks.1', () => raw, (_, value) => {
    if (writable) raw = value
    return writable
  }))
  const current = open()
  assert.equal(current.checkpoint(), 'ok')
  assert.equal(raw, null)
  assert.equal(current.record('library', 0, false), 'blocked')
  assert.equal(current.checkpoint(), 'blocked')
  writable = true
  assert.equal(current.checkpoint(), 'ok')
  assert.equal(open().pending.library, 0)
  writable = false
  assert.equal(current.record('library', 0, true), 'blocked')
  writable = true
  assert.equal(open().record('library', 1, true), 'ok')
  assert.equal(current.checkpoint(), 'changed')
  assert.equal(open().finished.library, 1)
})
