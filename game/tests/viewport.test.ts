import {test} from 'node:test'
import {strict as assert} from 'node:assert'
import {GameViewport} from '../src/client/viewport'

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
