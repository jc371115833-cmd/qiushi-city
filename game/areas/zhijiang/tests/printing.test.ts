import test from 'node:test'
import assert from 'node:assert/strict'
import {byId,dist,door,entrance,places,rooms} from '../src/campus'
import {Game} from '../src/game'
import {restore} from '../src/journal'
import {designs,initialOffset,matchPair,shift,stamp} from '../src/plates'
import {clear,route} from '../src/route'
import {GameViewport} from '../../../platform/viewport'
import {resetDragOnTurn} from '../src/gestures'

test('转屏后不沿用套印拖动或地图触点，同方向调整尺寸和新手势仍然生效',()=>{
  const view=new GameViewport(),canvas=new EventTarget()
  view.resize(390,844,true)
  const held=new Set<number>(),accepted:number[]=[]
  resetDragOnTurn(canvas,()=>held.clear(),view)
  let id=0
  canvas.addEventListener('pointerdown',()=>held.add(id))
  canvas.addEventListener('pointermove',()=>{if(held.has(id))accepted.push(id)})
  canvas.addEventListener('pointerup',()=>{if(held.delete(id))accepted.push(id)})
  function send(type:string,pointer:number){id=pointer;canvas.dispatchEvent(new Event(type))}
  send('pointerdown',1)
  view.resize(390,806,true)
  send('pointermove',1)
  send('pointerdown',2)
  view.resize(806,390,true)
  send('pointermove',1)
  send('pointerup',2)
  send('pointerdown',3)
  send('pointermove',3)
  view.resize(390,806,false)
  send('pointerup',3)
  send('pointerdown',4)
  send('pointerup',4)
  assert.deepEqual(accepted,[1,3,4])
})

test('两馆新入口能从街上步行和骑行抵达，侧门视角与书架对齐，退回原门',()=>{
  const g=new Game(restore(null))
  assert.equal(places[25].id,'seminar')
  assert.equal(rooms.length,8)
  for(const id of ['science','seminar']){
    const source=byId(id),outside=entrance(id)
    for(const bike of [false,true]){
      const line=route(source,outside,bike)
      assert.ok(line.length>=2)
      for(let i=1;i<line.length;i++)assert.ok(clear(line[i-1],line[i],bike))
    }
    g.travel(id,true)
    assert.equal(dist(g,outside),0)
    assert.equal(g.nearDoor?.room,id)
    assert.equal(g.step(.05,{forward:0,right:0,run:false}),source)
    const heading=g.yaw
    assert.ok(g.enter())
    const p=door(g.room!)
    assert.ok(Math.abs(g.x-p.x-Math.sin(heading)*1.6)<1e-6)
    assert.ok(Math.abs(g.z-p.z+Math.cos(heading)*1.6)<1e-6)
    assert.equal(g.yaw,heading)
    assert.equal(Boolean(g.atCounter),false)
    for(let i=0;i<200&&!g.atCounter;i++)g.step(.05,{forward:1,right:0,run:false})
    assert.equal(g.atCounter?.id,id)
    assert.ok(g.approach()&&g.canMove(g.x,g.z))
    assert.equal(g.yaw,heading)
    assert.ok(g.enter())
    assert.equal(g.yaw,heading+Math.PI)
    assert.equal(dist(g,outside),0)
    assert.equal(g.journal.visited.filter(k=>k===id).length,1)
  }
})

test('不同题材、同色或不存在的图版不能借成一对，套印只在十字对准时生效',()=>{
  const journal=restore(null)
  assert.ok(!stamp(journal,{x:0,y:0}))
  assert.deepEqual(shift(44,-200),{x:4,y:-4})
  assert.deepEqual(shift(4.25,-2.95),initialOffset)
  for(const i of [0,1,2]){
    for(const j of [-1,0,1,2,3,4,5,6]){
      const pair=matchPair(i,j)
      if(j!==[5,3,4][i]){assert.equal(pair,undefined);continue}
      assert.ok(pair)
      journal.loan=pair.id
      const saved=restore(JSON.stringify(journal))
      assert.equal(saved.loan,pair.id)
      assert.ok(!stamp(journal,initialOffset))
      assert.ok(!stamp(journal,shift(0,1)))
      assert.ok(!stamp(journal,shift(-1,0)))
      assert.ok(stamp(journal,shift(0,0)))
      assert.equal(journal.loan,undefined)
      assert.ok(!stamp(journal,shift(0,0)))
      journal.loan=pair.id
      assert.ok(stamp(journal,shift(0,0)))
    }
  }
  assert.deepEqual(restore(JSON.stringify(journal)).prints,designs.map(d=>d.id))
  const bad=restore(JSON.stringify({prints:['clock','clock','visitor',1],loan:'gone',next:2}))
  assert.deepEqual(bad.prints,['clock'])
  assert.equal(bad.loan,undefined)
  assert.equal(bad.next,2)
})
