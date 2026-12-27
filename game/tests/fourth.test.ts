import {test} from 'node:test'
import {strict as assert} from 'node:assert'
import {Campus,buildings} from '../src/world/campus'
import {Game} from '../src/game'
import {PLACES,PHOTOS} from '../src/world/places'
import {neutral} from '../src/state'
import {dist,heading,clamp,inPoly} from '../src/math'
import {indoors} from '../src/world/shelter'
import {interiorPlan} from '../src/ui/map/indoorMap'
import {FOURTH,frame,base,deck,westGate,eastGate,lowerLane,upperLane,
  fourthVisit,local,at,point,fourthOrder,inFourth,diningRooms} from '../src/world/dining/fourth'

const campus=new Campus()
const west=westGate.d,east=eastGate.d
const lobby=[[.963,west],[lowerLane,west]]
const stairs=[[lowerLane,25.734],[upperLane,25.734],[upperLane,west]]
function walk(g:Game,...points:number[][]){
  for(const [u,d] of points){
    const goal=at(u,d)
    for(let j=0;j<680;j++){
      const p=g.p,r=dist(p,goal),y=p.y
      if(r<.091){p.vx=0;p.vz=0;break}
      if(j===679)assert.fail('blocked '+JSON.stringify({u,d,p:local(p),h:p.y-base}))
      g.tick(1/60,{...neutral(heading(p,goal)),forward:clamp(r*2,.216,1)})
      assert.ok(Math.abs(y-p.y)<.217&&p.grounded,'uneven tread '+JSON.stringify([local(p),y,p.y]))
    }
  }
}
function enter(){
  const g=new Game(campus)
  assert.ok(g.travel(fourthVisit,fourthVisit.yaw))
  walk(g,...lobby)
  assert.equal(g.place,57)
  assert.ok(!g.journal.places.includes(58),'visiting the canteen should not unlock the clinic')
  assert.ok(inFourth(g.p)&&indoors(g.p))
  assert.equal(interiorPlan(g.p)?.f,frame)
  return g
}
function eat(g:Game,label:RegExp){
  assert.match(fourthOrder(g.p)?.label??'',label)
  assert.equal(g.action()?.kind,'buffet')
  const time=g.hour
  g.interact()
  assert.equal(g.hour,(time+.5)%24)
}
test('fourth canteen has a clear well, separate clinic, covered west entry and an east pedestrian exit',()=>{
  const court=buildings.find(b=>b.id===FOURTH)!.courtyard!
  const centre=point(25,39)
  assert.ok(inPoly(...centre,court as [number,number][]))
  assert.equal(campus.hit(...centre,.49),null)
  assert.equal(campus.ceiling(...centre,base+.5,base+18),Infinity)
  for(const x of [fourthVisit,PLACES[58],PHOTOS[18].from!])assert.equal(campus.hit(x.x,x.z,.454),null)
  for(const p of [point(.112,west),point(51.132,east)]){
    assert.equal(campus.hit(...p,.321),null)
    assert.equal(campus.hit(...p,.382)?.tag,'餐厅步行入口')
  }
  const g=enter()
  assert.equal(g.summon('scooter'),false)
  walk(g,[16.18,west],[16.18,18.712])
  eat(g,/大众餐/)
  walk(g,[16.18,west],[5.921,west],[5.921,east],[50.51,east],[53.203,east])
  assert.ok(!inFourth(g.p)&&!indoors(g.p))
  walk(g,[5.921,east],[5.921,west],[.953,west],[-3.562,west])
  assert.ok(!inFourth(g.p))
})
test('both flights lead to the upstairs counters and the private dining rooms',()=>{
  const g=enter()
  walk(g,...stairs)
  assert.equal(g.place,57)
  assert.equal(interiorPlan(g.p)?.height,deck)
  assert.equal(g.p.y,base+deck)
  assert.equal(g.summon('scooter'),false)
  walk(g,[10.875,west],[10.875,18.629],[19.348,18.629])
  eat(g,/点餐/)
  assert.equal(campus.hit(...point(19.348,17.126),.176,g.p.y+1.225,.3)?.tag,'称重餐台',
    'the third-person camera must not pass through the glazed food guard')
  walk(g,[24.441,18.614],[24.441,14.966],[20.336,14.966])
  eat(g,/自助称重/)
  walk(g,[24.441,14.966],[24.441,17.856])
  for(let i=1;i<diningRooms.length;i++){
    const u=(diningRooms[i-1]+diningRooms[i])/2
    walk(g,[u,17.88],[u,21.542])
    assert.equal(fourthOrder(g.p),undefined)
    assert.equal(campus.hit(...point(u,24.369),.349,g.p.y)?.tag,'包厢圆桌')
    walk(g,[u,17.88])
  }
  walk(g,[24.441,17.89],[24.74,18.674],[9.587,18.674],...stairs.slice().reverse(),...lobby.slice().reverse())
  assert.equal(g.p.y,base)
  assert.equal(interiorPlan(g.p)?.height,0)
  g.rescue()
  assert.ok(dist(g.p,fourthVisit)<.15)
})
