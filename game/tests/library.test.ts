import test from 'node:test'
import assert from 'node:assert/strict'
import {Campus} from '../src/world/campus'
import {crown,copperRoof,endWalls,roofTiers} from '../src/world/buildings/libraryCrown'
import {Game} from '../src/game'
import {abovePad,padY} from '../src/world/grades'
import {insideLibrary,libPoint,levels,flights,localLibrary,rangeMark,type Floor} from '../src/world/buildings/library'
import {stories,spines,rooms,validBest,validNotes,stopCount,desk,quiet} from '../src/activities/study/margins'
import {RoomRoute,gap,atLift,type Local} from '../src/navigation/roomRoute'
import {neutral} from '../src/state'
import {dist,heading} from '../src/math'
import {drive} from '../src/simulation/motion'
import {pages} from '../src/activities/study/reading'

const w=new Campus(),dt=1/60
function set(g:Game,u:number,d:number,f:Floor){
  const p=libPoint(u,d)
  Object.assign(g.p,p,{y:padY(p.x,p.z)+levels[f],vx:0,vy:0,vz:0,grounded:true})
}
function walk(g:Game,v:Local,fast=false){
  const p=g.p,b=libPoint(v.u,v.d),len=dist(p,b)
  drive(p,{...neutral(heading(p,b)),forward:Math.min(1,len*1.67),fast},dt,w,()=>{},false,false)
  assert.ok(p.grounded,'fell off at '+JSON.stringify(localLibrary(p)))
}
test('the rooftop supports the player on the hip, stepped terraces, raised end walls and portico',()=>{
  const g=new Game(w),p=g.p
  assert.equal(copperRoof(crown.x,crown.peakZ),crown.peak)
  assert.equal(copperRoof(crown.x,crown.front),crown.eave)
  assert.equal(copperRoof(crown.x,crown.rear-.3),-Infinity)
  function land(x:number,z:number,h:number){
    const base=padY(x,z)
    Object.assign(p,{x,z,y:base+39,vx:0,vz:0,vy:-6,grounded:false})
    for(let i=0;i<150;i++)drive(p,neutral(0),dt,w,()=>{},false,false)
    assert.ok(p.grounded)
    assert.ok(Math.abs(abovePad(p)-h)<.012,`${x}, ${z} at ${abovePad(p)} m instead of ${h} m`)
    assert.ok(dist(p,{x,z})<.003)
  }
  land(crown.x,crown.peakZ,crown.peak)
  for(const [x,z] of [[12,-525],[2,-530],[-6,-516]])land(x,z,copperRoof(x,z))
  land(22,-526,roofTiers[0].top)
  land(14.5,-532,roofTiers[1].top)
  land(2,-512,9.711)
  for(const {x,z,d,h} of endWalls){
    land(x,z,h)
    assert.equal(w.hit(x,z+d/2+.44,.32),null)
    assert.equal(w.hit(x,z+d/2+.16,.32)?.tag,'图书馆端墙')
  }
})
test('all library flights can be walked up and down without jumping',()=>{
  for(const s of flights.slice(1)){
    const sign=Math.sign(s.to-s.from),g=new Game(w)
    const low={u:s.u,d:s.from-sign*1.18},high={u:s.u,d:s.to+sign*1.27}
    for(const fast of [false,true]){
      set(g,low.u,low.d,s.bottom as Floor)
      for(const target of [high,low]){
        const walked=new Set<number>()
        for(let i=0;i<491&&gap(localLibrary(g.p),target)>.21;i++){
          walk(g,target,fast)
          walked.add(+abovePad(g.p).toFixed(3))
        }
        assert.ok(gap(localLibrary(g.p),target)<.22)
        assert.ok(walked.size>=s.count)
        assert.ok(Math.abs(abovePad(g.p)-levels[target===high?s.top:s.bottom])<.001)
      }
    }
  }
})
test('the lift requires its landing, faces an open area and does not enter the lower stack room',()=>{
  const g=new Game(w)
  assert.equal(g.books.lift(3),false)
  set(g,atLift(1).u,atLift(1).d,1)
  for(const f of [2,5,4,3,1]){
    g.interact()
    assert.ok(g.events.some(e=>e.type==='library'&&e.page==='lift'))
    g.events=[]
    assert.ok(g.books.lift(f))
    g.tick(dt,neutral())
    assert.equal(g.books.level,f)
    const p=g.p
    assert.equal(w.hit(p.x,p.z,.342,p.y),null)
    assert.equal(g.books.lift(f),false)
    assert.equal(g.books.lift(0),false)
    assert.equal(g.summon('bike'),false)
    g.toggleWings()
    assert.ok(!p.gliding&&!p.ride)
  }
  g.rescue()
  assert.ok(!insideLibrary(g.p))
  assert.ok(g.summon('bike'))
})
test('every ticket, shelf label, and near-miss spine is unambiguous',()=>{
  assert.equal(new Set(Array.from({length:48},(_,i)=>rangeMark(i))).size,48)
  const stops=[...rooms,...stories.flatMap(s=>s.entries.map(e=>e.to))]
  for(const [i,story] of stories.entries())for(const [j,e] of story.entries.entries()){
    const row=spines(i,j)
    assert.equal(new Set(row.map(b=>b.code)).size,7)
    assert.equal(row.find(b=>b.code===e.code)?.title,e.title)
    assert.deepEqual(spines(i,j),row)
  }
  for(const end of stops){
    const router=new RoomRoute()
    for(const from of stops){
      const p={...libPoint(from.u,from.d),y:padY(2,-504)+levels[from.level]}
      const leg=router.plan(p,end)
      assert.ok(leg.path.length>=(leg.via==='steps'?2:1),from.name+' to '+end.name)
    }
  }
})
function go(g:Game,until:()=>boolean){
  const b=g.books
  for(let i=0;i<2100;i++){
    if(until())return
    const leg=b.leg
    assert.ok(leg)
    if(leg.via==='lift'&&g.action()?.ref===pages.indexOf('lift')&&g.action()?.kind==='library'){
      assert.ok(b.lift(b.request!))
      continue
    }
    const pos=localLibrary(g.p)
    walk(g,leg.path.find(v=>gap(pos,v)>.26)||leg.goal)
    b.update(dt)
  }
  assert.fail('stuck on the way to '+b.target?.name+' at '+JSON.stringify(localLibrary(g.p)))
}
test('walk all three stories, check every book, restore a bookmark and award the collection once',()=>{
  const g=new Game(w),b=g.books
  assert.equal(b.begin(0),false)
  for(let i=0;i<stories.length;i++){
    g.travel(libPoint(0,-8.25))
    for(let t=0;t<315&&!b.available;t++)g.tick(dt,{...neutral(),forward:1})
    go(g,()=>b.near(desk))
    assert.ok(b.begin(i))
    for(let slot=0;slot<stopCount;slot++){
      assert.equal(b.step,slot)
      assert.equal(b.take(0),undefined)
      go(g,()=>b.near(b.entry.to))
      assert.equal(g.action()?.kind,'library')
      assert.equal(g.action()?.ref,pages.indexOf('volume'))
      const id=spines(i,slot).findIndex(q=>q.code===b.entry.code)
      if(slot===0){
        const elapsed=b.total
        assert.equal(b.take((id+1)%7),false)
        assert.equal(b.total,elapsed+5)
      }
      const prize=b.take(id)
      assert.ok(prize)
      assert.equal(prize.errors,1)
      if(slot===0){
        g.rescue()
        assert.equal(b.active,false)
        assert.equal(g.journal.bookNotes[i][0],1)
        set(g,desk.u,desk.d,desk.level)
        assert.ok(b.begin(i))
      }
    }
    assert.ok(!b.active&&g.journal.bookBest[i]>5)
  }
  assert.equal(g.journal.achievements.filter(a=>a==='夹页收藏家').length,1)
  assert.deepEqual(validBest(g.journal.bookBest),g.journal.bookBest)
  assert.deepEqual(validNotes([[9,1,0],[1,-1,5],null]),validNotes([]))
  assert.deepEqual(validBest([NaN,-8,'3']),[0,0,0])
})
test('reading seats release the player back into the same aisle and floor',()=>{
  const g=new Game(w)
  set(g,quiet.u,quiet.d,quiet.level)
  const prev={...g.p}
  assert.equal(g.action()?.kind,'readingChair')
  g.interact()
  g.tick(dt,neutral())
  assert.ok(g.books.reading)
  g.interact()
  assert.ok(!g.books.reading&&dist(prev,g.p)<.01)
  assert.equal(prev.y,g.p.y)
  assert.equal(w.hit(g.p.x,g.p.z,.32,g.p.y),null)
  g.interact()
  g.tick(dt,{...neutral(),forward:1})
  assert.equal(g.books.reading,false)
  g.start('morning')
  assert.ok(!insideLibrary(g.p)&&!g.books.active)
})
