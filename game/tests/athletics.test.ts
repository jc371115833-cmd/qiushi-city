import {test} from 'node:test'
import {strict as assert} from 'node:assert'
import {Campus} from '../src/world/campus'
import {Game} from '../src/game'
import {neutral} from '../src/state'
import {dist,heading,clamp} from '../src/math'
import {padY} from '../src/world/grades'
import {JOBS} from '../src/content'
import {PLACES,shotView} from '../src/world/places'
import {lap,lapLength,laneRadius,trackRadius,ballRadius,fieldAt,fieldPoint,onField,goalFrames,
  goalPoint,crossedGoal,pitch,lanes,curb,laneWidth,rim} from '../src/world/sports/athletics'
import {banks,standPoint,centre,upper,terrace,wingTop,standFloor} from '../src/world/sports/stadium'

const w=new Campus()
const at=(u:number,d:number)=>{
  const [x,z]=standPoint(u,d)
  return {x,z}
}
test('8 lanes share a 400 m inner measurement, tangential headings and 16 reachable checkpoints',()=>{
  assert.ok(Math.abs(lapLength(laneRadius(1))-400)<.002)
  for(let n=1;n<=lanes;n++){
    const r=curb+(n-.5)*laneWidth
    for(let i=0;i<520;i++){
      const p=lap(i/520,r),forward=heading(p,lap(i/520+.000001,r))
      assert.ok(Math.abs(trackRadius(p)-r)<1e-7)
      assert.ok(Math.cos(p.yaw-forward)>.999999)
      assert.equal(w.hit(p.x,p.z,.501),null,JSON.stringify([i,n,p]))
    }
  }
  const challenge=JOBS.find(j=>j.id==='race')!
  assert.equal(challenge.goals.length,16)
  for(const [i,p] of challenge.goals.entries())assert.ok(dist(p,lap((i+1)/16))<.0001)
  const g=new Game(w)
  const runners=g.crowd.peers.filter(n=>n.name==='跑步同学')
  assert.equal(runners.length,6)
  for(const n of runners)for(const p of n.route)assert.ok(trackRadius(p)>curb&&trackRadius(p)<rim)
  for(const p of [PLACES[8],shotView(2),...JOBS.filter(j=>j.id==='race'||j.id==='football')])
    assert.equal(w.hit(p.x,p.z,.49),null,JSON.stringify(p))
})
test('goals have an open mouth, real back, side and top, and a height-aware scoring plane',()=>{
  for(const f of goalFrames){
    const check=(v:number,u:number,y:number,head=.233)=>{
      const [x,z]=goalPoint(f,v,u)
      return w.hit(x,z,.167,y+padY(x,z),head)?.tag
    }
    assert.equal(check(0,0,0,1.758),undefined)
    assert.equal(check(f.width/2,.65,0),'球门侧网')
    assert.equal(check(0,f.depth-.098,0),'球门后网')
    assert.equal(check(0,.112,f.height-.061),'球门横梁')
  }
  const shot=(side:number,v:number,h:number,match=true)=>
    crossedGoal(fieldAt(side*(pitch.half-.2),v),h,fieldAt(side*(pitch.half+.2),v),h,match)
  assert.equal(shot(1,pitch.goal/2-ballRadius-.001,0),'goal')
  assert.equal(shot(1,pitch.goal/2-ballRadius+.001,0),'out')
  assert.equal(shot(1,0,pitch.bar-2*ballRadius+.001),'out')
  assert.equal(shot(-1,0,0),undefined)
  assert.equal(shot(-1,0,0,false),'goal')
})
function walk(g:Game,...points:number[][]){
  for(const [u,d] of points){
    const target=at(u,d)
    for(let i=0;i<320;i++){
      const p=g.p,r=dist(p,target),h=p.y
      if(r<.066){p.vx=0;p.vz=0;break}
      const {u:q,v}=onField(p.x,p.z)
      const msg=()=>JSON.stringify({u,d,x:q-centre,depth:-v,h:h-padY(p.x,p.z),delta:p.y-h,grounded:p.grounded})
      if(i===319)assert.fail('blocked '+msg())
      g.tick(1/60,{...neutral(heading(p,target)),forward:clamp(r*2,.21,1)})
      if(!p.grounded||Math.abs(p.y-h)>.206)assert.fail('uneven stair '+msg())
    }
  }
}
function sit(g:Game){
  assert.equal(g.action()?.kind,'bench')
  g.interact();assert.equal(g.p.action,'bench')
  g.interact();assert.equal(g.p.action,'none')
  assert.equal(w.hit(g.p.x,g.p.z,.32,g.p.y),null)
}
test('both stairs reach the blue seats above the covered road and descend to the track',()=>{
  for(const s of [1,-1]){
    const g=new Game(w)
    assert.ok(g.travel(at(21.989*s,48.434),0))
    walk(g,[22*s,51],[14.51*s,51])
    assert.ok(Math.abs(g.p.y-padY(g.p.x,g.p.z)-terrace)<.05)
    walk(g,[14.51*s,57.106],[7*s,57.106])
    assert.ok(Math.abs(g.p.y-padY(g.p.x,g.p.z)-upper)<.05)
    sit(g)
    walk(g,[0,57.106],[0,50.954],[-14.51*s,50.954],[-22*s,50.954],[-22*s,47.7])
    assert.ok(Math.abs(g.p.y-padY(g.p.x,g.p.z))<.067)
  }
})
test('side stands have open stair aisles, stepped rows and a same-row exit',()=>{
  for(const wing of banks){
    const g=new Game(w),q=wing.paths[1]
    assert.ok(g.travel(at(q,47.967),0))
    walk(g,[q,53.81],[q+3,53.81])
    assert.ok(Math.abs(g.p.y-padY(g.p.x,g.p.z)-wingTop)<.05)
    sit(g)
    walk(g,[q,52.937],[q,48.349])
  }
})
test('a shuttle can use both sides of the through road without snapping to the upper stand',()=>{
  for(const d of [-2.62,0,2.62])for(let u=-31;u<31;u+=.32){
    const [x,z]=fieldPoint(u,-59.663+u*.02+d),y=padY(x,z)
    assert.equal(w.hit(x,z,.82,y,2.38),null,JSON.stringify([u,d,x,z]))
    assert.equal(standFloor(x,z,0),0)
    if(Math.abs(u)<13)assert.ok(w.ceiling(x,z,y+.1,y+9)>y+3.36)
  }
})
