import test from 'node:test'
import assert from 'node:assert/strict'
import {Game} from '../src/game'
import {Campus} from '../src/world/campus'
import {libPoint,levels,type Floor} from '../src/world/buildings/library'
import {padY} from '../src/world/grades'
import {atLift} from '../src/navigation/roomRoute'
import {desk,quiet} from '../src/activities/study/margins'
import {LibraryPanel,libraryKey} from '../src/ui/games/libraryUI'
import {neutral} from '../src/state'
import {gameKey} from '../../../platform/gameKeys'
import {getControlScheme,setControlScheme} from '../../../engine/controls'

const world=new Campus()
function place(g:Game,{u,d}:{u:number,d:number},floor:Floor){
  const p=libPoint(u,d)
  Object.assign(g.p,p,{y:padY(p.x,p.z)+levels[floor],grounded:true})
}
test('the building key is local to the library and digit shortcuts only reach its panel',()=>{
  const g=new Game(world)
  assert.equal(libraryKey('KeyI','game',undefined,g),undefined)
  assert.equal(libraryKey('KeyL','game',undefined,g),undefined)
  assert.equal(libraryKey('KeyI','panel','library',g),undefined)
  place(g,{u:0,d:6.1},1)
  for(const code of [gameKey({code:'KeyI',key:'Process'}),gameKey({key:'i'}),gameKey({keyCode:73})]){
    assert.equal(libraryKey(code,'game',undefined,g),'bookFloors')
    assert.equal(libraryKey(code,'panel','library',g),'bookFloors')
    assert.equal(libraryKey(code,'panel','garage',g),undefined)
    assert.equal(libraryKey(code,'camera',undefined,g),undefined)
  }
  assert.equal(libraryKey('KeyL','game',undefined,g),'bookGuide')
  assert.equal(g.canGesture,false)
  for(const mode of ['camera','panel','drone','concert'])assert.equal(libraryKey('KeyL',mode,undefined,g),undefined)
  for(const code of ['KeyU','KeyY','KeyE','KeyF','Digit0','Digit5','Numpad2']){
    assert.equal(libraryKey(code,'game',undefined,g),undefined)
    assert.equal(libraryKey(code,'panel','print',g),undefined)
  }
  assert.equal(libraryKey('Digit5','panel','library',g),'bookKey.5')
  assert.equal(libraryKey('Numpad2','panel','library',g),'bookKey.2')
  assert.equal(libraryKey('Numpad6','panel','library',g),'bookKey.6')
  const previous=getControlScheme()
  try{
    setControlScheme('legacy')
    assert.equal(libraryKey('KeyI','game',undefined,g),undefined)
    assert.equal(libraryKey('KeyB','game',undefined,g),'bookFloors')
    assert.equal(libraryKey('KeyB','panel','library',g),'bookFloors')
  }finally{setControlScheme(previous)}
  const panel=new LibraryPanel(g,'guide')
  assert.equal(panel.action('bookFloors',''),'draw')
  assert.equal(panel.action('bookFloors',''),'close')
})
test('free library visits can select any other floor from the lobby or lower stacks',()=>{
  const g=new Game(world),b=g.books
  assert.equal(b.express,false)
  assert.equal(b.lift(4,true),false)
  for(const d of [6.1,43]){
    place(g,{u:0,d},1)
    assert.equal(b.lift(3),false)
    b.openLift()
    assert.ok(g.events.some(e=>e.type==='library'&&e.page==='lift'))
    for(const level of [5,3,4,2,1] as const){
      const panel=new LibraryPanel(g,'lift')
      for(const touch of [true,false]){
        const html=panel.html(touch)
        assert.equal(html.match(/data-act="bookLift\./g)?.length,5)
        assert.match(html,new RegExp('bookLift\\.'+b.level+'".*?disabled'))
      }
      assert.equal(panel.action('bookKey','8'),'keep')
      assert.equal(panel.action('bookKey',String(b.level)),'keep')
      assert.equal(panel.action(d===43?'bookLift':'bookKey',String(level)),'close')
      const stop=atLift(level)
      assert.equal(b.level,level)
      assert.deepEqual({x:g.p.x,z:g.p.z},libPoint(stop.u,stop.d))
      g.tick(1/60,neutral())
      assert.equal(world.hit(g.p.x,g.p.z,.32,g.p.y),null)
    }
    g.events=[]
  }
})
test('a timed book hunt still requires the lift landing and keeps its bookmark',()=>{
  const g=new Game(world),b=g.books
  place(g,desk,2)
  g.journal.bookNotes[0]=[2,37,1]
  assert.ok(b.begin(0))
  b.openLift()
  assert.equal(b.express,false)
  assert.ok(!g.events.some(e=>e.type==='library'))
  assert.equal(b.lift(3,true),false)
  place(g,atLift(2),2)
  g.interact()
  assert.ok(g.events.some(e=>e.type==='library'&&e.page==='lift'))
  assert.equal(new LibraryPanel(g,'lift').action('bookEnter',''),'close')
  assert.equal(b.level,3)
  assert.deepEqual(g.journal.bookNotes[0],[2,37,1])
  assert.equal(b.active,true)
})
test('a reading chair, jumping and leaving the library prevent remote floor changes',()=>{
  const g=new Game(world)
  place(g,quiet,3)
  g.interact()
  assert.ok(g.books.reading)
  assert.equal(g.books.lift(4,true),false)
  g.interact()
  assert.ok(g.books.express)
  g.p.grounded=false
  assert.equal(g.books.lift(4,true),false)
  g.p.grounded=true
  g.rescue()
  assert.equal(g.books.lift(4,true),false)
})
