import {test} from 'node:test'
import {strict as assert} from 'node:assert'
import {GameViewport} from '../platform/viewport'
import {clearOnTurn} from '../ui/rotation'
import {MapGesture} from '../ui/map/gesture'

test('a portrait phone with rotation locked has the same field and pointer coordinates as landscape',()=>{
  const view=new GameViewport()
  view.resize(390,844,true)
  assert.ok(view.rotated)
  assert.deepEqual([view.width,view.height],[844,390])
  const touch=(clientX:number,clientY:number)=>view.point({clientX,clientY})
  assert.deepEqual(touch(390,0),{x:0,y:0})
  assert.deepEqual(touch(0,844),{x:844,y:390})
  assert.deepEqual(touch(195,422),{x:422,y:195})
  const stick={getBoundingClientRect:()=>({top:30,right:130,width:100,height:110})} as Element
  assert.deepEqual(view.box(stick),{left:30,top:260,width:110,height:100})
  // A physical movement to the right points forward on the sideways stick.
  assert.deepEqual(touch(140,85),{x:85,y:250})
  view.resize(844,390,true)
  assert.equal(view.rotated,false)
  assert.deepEqual([view.width,view.height],[844,390])
  assert.deepEqual(touch(85,250),{x:85,y:250})
})
test('desktop and portrait opt-in do not rotate even in a tall window',()=>{
  const view=new GameViewport()
  for(const [w,h] of [[390,844],[900,1366],[1440,850]]){
    view.resize(w,h,false)
    assert.deepEqual([view.width,view.height,view.rotated],[w,h,false])
    assert.deepEqual(view.point({clientX:57,clientY:298}),{x:57,y:298})
  }
  view.resize(0,0,true)
  assert.deepEqual([view.width,view.height],[1,1])
})

test('a physical turn clears an active map pinch even when the rotated canvas keeps its size',()=>{
  const screen=Object.assign(new EventTarget(),{innerWidth:390,innerHeight:844})
  const view=new GameViewport(),gesture=new MapGesture()
  clearOnTurn(()=>gesture.clear(),screen)
  function resize(width:number,height:number){
    screen.innerWidth=width;screen.innerHeight=height
    screen.dispatchEvent(new Event('resize'))
    view.resize(width,height,true)
  }
  const at=(clientX:number,clientY:number)=>view.point({clientX,clientY})
  resize(390,844)
  gesture.start(1,at(250,300))
  resize(390,810)
  assert.deepEqual(gesture.move(1,at(251,300)),{dx:0,dy:-1})
  resize(390,844)
  gesture.start(2,at(251,380))
  assert.equal(gesture.move(2,at(251,420))?.zoom,1.5)
  resize(844,390)
  assert.deepEqual([view.width,view.height],[844,390])
  assert.equal(gesture.move(1,at(252,300)),undefined)
  assert.equal(gesture.end(2,at(251,380)),false)
  assert.equal(gesture.anchor,undefined)
  gesture.start(3,at(50,50))
  assert.deepEqual(gesture.move(3,at(51,50)),{dx:1,dy:0})
  resize(390,844)
  assert.equal(gesture.end(3,at(50,50)),false)
})
