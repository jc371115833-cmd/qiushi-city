import {test} from 'node:test'
import assert from 'node:assert/strict'
import {daysToAnniversary,clockReading,countdown,clockApron,anniversaryVisit,relayLights} from '../src/world/scenery/anniversary'
import {Campus} from '../src/world/campus'
import {Game} from '../src/game'
import {padY} from '../src/world/grades'
import {searchPlaces} from '../src/navigation/directory'
import {sites} from '../src/world/survey'
import {inPoly,dist,heading} from '../src/math'
import {PLACES,PINS,PHOTOS} from '../src/world/places'
import {neutral} from '../src/state'

test('the founding anniversary changes at midnight in Hangzhou even on a device elsewhere',()=>{
  for(const [iso,days] of [
    ['2026-05-21T00:00:00+08:00',365],['2026-12-27T19:00:00+08:00',145],
    ['2027-05-19T15:59:59.999Z',2],['2027-05-19T16:00:00Z',1],
    ['2027-05-20T15:59:59.999Z',1],['2027-05-20T16:00:00Z',0],
    ['2027-05-21T15:59:59.999Z',0],['2027-05-21T16:00:00Z',-1]
  ] as const)assert.equal(daysToAnniversary(Date.parse(iso)),days,iso)
  assert.equal(clockReading(145),'145 天')
  assert.equal(clockReading(0),'校庆日')
  assert.equal(clockReading(-500),'130 周年')
})

test('the clock is on the entrance axis, outside the lawn, without closing either approach',()=>{
  const w=new Campus(),{x,z,h,r}=countdown,base=padY(x,z)
  assert.ok(Math.abs(x)<.35&&z<sites.gate.z&&z>sites.entranceLawn.z)
  for(const X of [x-r,x,x+r])for(const Z of [z-r,z,z+r]){
    assert.ok(inPoly(X,Z,clockApron)&&!inPoly(X,Z,sites.entranceLawn.p))
    assert.ok(w.surface(X,Z))
  }
  assert.equal(w.hit(x,z+r,.2)?.tag,'校庆花坛')
  assert.equal(w.hit(x,z+r,.2,base+.63),null)
  assert.equal(w.hit(x,z,.153,base+1.16)?.tag,countdown.name)
  assert.equal(w.hit(x,z,.153,base+h+.11),null)
  for(const p of relayLights)assert.equal(w.hit(p.x,p.z,.19)?.tag,'草坪花灯')
  for(const s of [-1,1])for(let Z=-12;Z>=-35;Z-=.5)assert.equal(w.hit(s*3.51,Z,1.388),null)
  for(let X=-18;X<=18;X+=.5)assert.equal(w.hit(X,-18.32,1.43),null)
  const g=new Game(w),v=anniversaryVisit
  const id=PLACES.indexOf(v),photo=PHOTOS.find(p=>p.from===v)!
  assert.equal(id,148);assert.equal(PINS[id],countdown)
  for(const term of ['校庆','倒计时','130周年','xiaoqing']){
    assert.equal(searchPlaces(term,'景观',[],PLACES[0])[0]?.i,id)
  }
  assert.ok(g.travel(v,v.yaw))
  g.tick(1/60,neutral(v.yaw));assert.equal(g.place,id)
  // Frame the clock beside the backpack in third person. Photo mode
  // automatically turns to face it inside a .68-radian cone.
  const offset=heading(v,photo)-v.yaw
  assert.ok(offset>.25&&offset<.68)
  assert.ok(dist(v,photo)>photo.near&&dist(v,photo)<photo.far)
})
