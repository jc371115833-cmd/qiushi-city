import {test} from 'node:test'
import {strict as assert} from 'node:assert'
import {MapGesture} from '../ui/map/gesture'

const at=(x:number,y=0)=>({x,y})

test('only a short tap picks a destination, including motion delivered with pointerup',()=>{
  const g=new MapGesture()
  g.start(1,at(10))
  assert.equal(g.end(1,at(14,2)),true)
  assert.equal(g.end(1,at(14,2)),false)
  g.start(2,at(10))
  assert.equal(g.end(2,at(18)),false)
  g.start(3,at(10))
  assert.deepEqual(g.move(3,at(16,1)),{dx:6,dy:1})
  assert.deepEqual(g.move(3,at(10)),{dx:-6,dy:-1})
  assert.equal(g.end(3,at(10)),false)
})

test('pinch starts with the first move and returns to panning without dropping a pin',()=>{
  const g=new MapGesture()
  g.start(1,at(0))
  g.start(2,at(20))
  assert.deepEqual(g.move(2,at(30)),{zoom:1.5})
  assert.deepEqual(g.anchor,at(0))
  assert.deepEqual(g.move(1,at(15)),{zoom:.5})
  assert.deepEqual(g.anchor,at(30))
  assert.equal(g.end(2,at(30)),false)
  assert.deepEqual(g.move(1,at(17)),{dx:2,dy:0})
  assert.equal(g.end(1,at(17)),false)
  g.start(3,at(10))
  g.start(4,at(20))
  assert.equal(g.end(3,at(10)),false)
  assert.equal(g.end(4,at(20)),false)
})

test('cancellation and panel transitions ignore late pointer events',()=>{
  const g=new MapGesture()
  g.start(1,at(0))
  g.start(2,at(20))
  g.cancel(1)
  assert.equal(g.end(2,at(20)),false)
  g.start(3,at(10))
  g.clear()
  g.start(4,at(40))
  assert.equal(g.move(3,at(15)),undefined)
  assert.equal(g.end(3,at(10)),false)
  assert.equal(g.end(4,at(40)),true)
})
