import test from 'node:test'
import assert from 'node:assert/strict'
import { FixedClock, SIM_STEP } from '../../../engine/timing.ts'
import { openSlot } from '../../../platform/storage.ts'
import { prepareCampus } from '../../../engine/scene/campus.js'
import { yiwu } from '../src/yiwu.js'
import { createFlight, decorated, gateDistance, kiteRecords, lakePoint, launches, pad } from '../src/kiteRules.js'

const campus = prepareCampus(yiwu)

function run(course, pilot, frame = 1/60) {
  const game = createFlight(course)
  const f = game.state
  const clock = new FixedClock()
  game.begin()
  let minWind = 0, maxWind = 0
  for (let n=0;n<1600 && f.phase==='flying';n++) {
    clock.advance(frame,dt => {
      if (f.phase!=='flying') return
      const i = f.passes.length
      const [x,y] = course.gates[i]
      let right = 0, up = 0
      if (pilot==='pointer') game.aim(x,y)
      if (pilot==='keys') {
        right = Math.abs(f.aimX-x)>0.06 ? Math.sign(x-f.aimX) : 0
        up = Math.abs(f.aimY-y)>0.05 ? Math.sign(y-f.aimY) : 0
      }
      game.step(dt,right,up)
      minWind = Math.min(minWind,f.wind)
      maxWind = Math.max(maxWind,f.wind)
      assert.ok(campus.wet(...lakePoint(course,f.distance,f.x)))
    })
  }
  assert.equal(f.phase,'finished')
  assert.ok(minWind<0 && maxWind>0)
  return f
}

test('三处放飞台在岸上，风环和全部可操控范围沿湖面通过',()=>{
  assert.deepEqual(launches.map(c=>campus.stops.findIndex(s=>s[6]===c.stop)),[4,16,3])
  for (const c of launches) {
    assert.ok(campus.permitted(c.x,c.z))
    assert.equal(c.gates.length,5)
    for (const [i,[x,y]] of c.gates.entries()) {
      assert.ok(Math.abs(x)<pad.halfWidth && Math.abs(y-pad.center)<pad.halfHeight)
      for (const side of [-1,0,1]) assert.ok(campus.wet(...lakePoint(c,gateDistance(i),x+side*c.radius)))
    }
    for (let d=16;d<=gateDistance(c.gates.length-1);d+=0.5)
      for (let side=-9;side<=9;side+=0.5) assert.ok(campus.wet(...lakePoint(c,d,side)),c.stop)
  }
})

test('横风会换向，键盘和方向板都能通过五环，静置拿不到展台奖励',()=>{
  for (const c of launches) {
    const idle = run(c,'idle')
    assert.ok(!decorated(idle.points))
    const keys = run(c,'keys'), touch = run(c,'pointer')
    assert.ok(keys.passes.every(n=>n>=16 && n<=20))
    assert.ok(touch.passes.every(n=>n>=16 && n<=20))
    assert.equal(touch.points,touch.passes.reduce((a,b)=>a+b,0))
    assert.deepEqual(run(c,'pointer',1/24),touch)
    assert.deepEqual(run(c,'keys',1/90),keys)
    assert.ok(decorated(keys.points))
  }
})

test('未放飞、暂停和收尾不推进，越界输入收敛，继续后仅结算一次',()=>{
  const game = createFlight(launches[2])
  const f = game.state
  game.aim(99,99)
  game.step(SIM_STEP,1,1)
  assert.equal(f.elapsed,0)
  game.begin()
  game.aim(99,99)
  assert.equal(f.aimX,pad.halfWidth)
  assert.equal(f.aimY,pad.center+pad.halfHeight)
  for (let i=0;i<200;i++) game.step(SIM_STEP,-1,-1)
  assert.equal(f.aimX,-pad.halfWidth)
  assert.equal(f.aimY,pad.center-pad.halfHeight)
  game.pause()
  const snapshot = structuredClone(f)
  game.aim(0,12)
  game.aim(NaN,Infinity)
  game.step(SIM_STEP,1,1)
  assert.deepEqual(f,snapshot)
  let writes = 0
  const records = kiteRecords({save(){writes++;return 'ok'}})
  records.finish(f)
  assert.equal(writes,0)
  game.begin()
  while (f.phase==='flying') {
    game.aim(...f.course.gates[f.passes.length])
    game.step(SIM_STEP)
  }
  const result = structuredClone(f)
  records.finish(f)
  game.begin()
  game.step(SIM_STEP)
  game.pause()
  records.finish(f)
  assert.deepEqual(f,result)
  assert.equal(writes,1)
})

test('三地记录独立，完成三处解锁金尾带，坏档、禁用存储和旧页面不会误发或覆盖',()=>{
  assert.equal(decorated(40),false)
  assert.equal(decorated(48),true)
  const slot = 'yiwu.kites.1'
  const storage = new Map([['yiwu.adventure.1','previous passport']])
  const load = () => kiteRecords(openSlot(slot,k=>storage.get(k)??null,(k,v)=>{storage.set(k,v);return true}))
  const records = load(), other = load()
  const successful = launches.map(c=>run(c,'pointer'))
  for (const [i,f] of successful.entries()) {
    assert.equal(records.finish(f),'ok')
    assert.equal(records.gold,i===2)
  }
  assert.equal(records.finish(run(launches[0],'idle')),'ok')
  assert.deepEqual(load().best,successful.map(f=>f.points))
  assert.ok(load().gold)
  assert.equal(other.finish(successful[0]),'changed')
  assert.equal(storage.get('yiwu.adventure.1'),'previous passport')
  assert.ok(load().gold)
  const blocked = kiteRecords(openSlot(slot,()=>undefined))
  assert.equal(blocked.finish(successful[0]),'blocked')
  assert.equal(blocked.best[0],successful[0].points)
  storage.set(slot,'{')
  assert.deepEqual(load().best,[0,0,0])
  storage.set(slot,JSON.stringify({bridge:42,shore:'100',tower:101}))
  assert.deepEqual(load().best,[0,0,0])
})

test('浏览器拒绝访问 localStorage 时仍能从空记录放飞并在本页保留成绩',()=>{
  const previous = Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  Object.defineProperty(globalThis,'localStorage',{
    configurable:true,
    get() { throw new DOMException('blocked','SecurityError') },
  })
  try {
    const slot = openSlot('yiwu.kites.1')
    const records = kiteRecords(slot)
    assert.equal(slot.status(),'blocked')
    assert.deepEqual(records.best,[0,0,0])
    const flight = run(launches[0],'pointer')
    assert.equal(records.finish(flight),'blocked')
    assert.equal(records.best[0],flight.points)
    assert.ok(decorated(records.best[0]))
  } finally {
    if (previous) Object.defineProperty(globalThis,'localStorage',previous)
    else delete globalThis.localStorage
  }
})

test('风筝纪录独立重试，未放飞时换校不创建空成绩', () => {
  let raw = null, writable = false
  const open = () => kiteRecords(openSlot('yiwu.kites.1', () => raw, (_, value) => {
    if (writable) raw = value
    return writable
  }))
  const records = open()
  assert.equal(records.checkpoint(), 'ok')
  assert.equal(raw, null)
  const flight = run(launches[0], 'pointer')
  assert.equal(records.finish(flight), 'blocked')
  assert.equal(records.checkpoint(), 'blocked')
  writable = true
  assert.equal(records.checkpoint(), 'ok')
  assert.equal(open().best[0], flight.points)
  assert.equal(open().finish(run(launches[1], 'pointer')), 'ok')
  assert.equal(records.checkpoint(), 'ok')
  assert.ok(open().best[1] > 0)
})
