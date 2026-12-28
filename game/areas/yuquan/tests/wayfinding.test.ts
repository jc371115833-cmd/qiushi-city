import {test} from 'node:test'
import {strict as assert} from 'node:assert'
import {Campus,roads} from '../src/world/campus'
import {Game} from '../src/game'
import {blocksLine} from '../src/world/streets/perimeter'
import {guideposts} from '../src/navigation/wayfinding'
import {StreetPanel} from '../src/ui/streetUI'
import {PLACES} from '../src/world/places'
import {dist} from '../src/math'

const w=new Campus()

test('fifteen signed intersections leave the carriageway clear and have a usable approach',()=>{
  const g=new Game(w)
  assert.equal(guideposts.length,15)
  assert.equal(roads.find(r=>r.id===30411673)?.name,'体苑路')
  for(const [i,s] of guideposts.entries()){
    assert.equal(s.no,i+1)
    assert.equal(w.hit(s.x,s.z,.09)?.tag,'校园导视牌')
    assert.ok(!w.nearRoad(s.x,s.z,1,true),s.no+' roadway')
    assert.deepEqual([s.across.left,s.across.right],['南','北'])
    assert.deepEqual([s.along.left,s.along.right],s.side>0?['东','西']:['西','东'])
    g.travel({x:s.x+s.side*1.49,z:s.z+1.41},0,true)
    assert.equal(g.action()?.kind,'street')
    assert.equal(g.action()?.ref,i)
    g.interact()
    assert.ok(g.events.some(v=>v.type==='street'&&v.post===i))
    g.p.grounded=false
    assert.notEqual(g.action()?.kind,'street')
  }
})

test('each destination on every sign links to its playable entrance on a walkable path',()=>{
  const g=new Game(w)
  let count=0
  for(const s of guideposts){
    g.travel({x:s.x+s.side*1.49,z:s.z+1.41},0,true)
    const panel=new StreetPanel(g,s.no-1)
    for(const [i,choices] of [s.along.first,s.along.second,s.across.first,s.across.second].entries()){
      assert.ok(panel.choose('guideDir',String(i)))
      for(const [j,target] of choices.entries()){
        assert.ok(panel.choose('guideStop',String(j)))
        assert.equal(panel.selected,target)
        const path=panel.path,place=PLACES[target],label=s.no+' '+place.name
        assert.ok(path.length>=2&&dist(path[0],g.p)<.01,label)
        assert.ok(dist(path[path.length-1],w.clearSpot(place.x,place.z,1.35))<.01,label)
        for(let k=1;k<path.length;k++){
          assert.ok(!blocksLine(path[k-1],path[k])&&g.nav.clear(path[k-1],path[k],.32),label)
        }
        count++
      }
    }
  }
  assert.ok(count>=233)
})
test('direction keys wrap, previews preserve active navigation and reopening finds the selected stop',()=>{
  const g=new Game(w),s=guideposts[10]
  g.travel({x:s.x-1.5,z:s.z+1.5},0,true)
  const panel=new StreetPanel(g,s.no-1)
  panel.choose('guideKey','Left')
  panel.choose('guideKey','Up')
  panel.choose('guideKey','Up')
  assert.equal(PLACES[panel.selected].name,'菜鸟驿站')
  assert.ok(panel.go())
  assert.deepEqual(panel.path,g.route)
  const second=new StreetPanel(g,s.no-1)
  assert.equal(second.selected,71)
  second.choose('guideKey','Right')
  second.choose('guideKey','Down')
  assert.notEqual(second.selected,71)
  assert.notDeepEqual(second.path,g.route)
  assert.equal(g.waypoint?.label,'菜鸟驿站')
})
