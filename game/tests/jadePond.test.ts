import {test} from 'node:test'
import {strict as assert} from 'node:assert'
import {Campus,water} from '../src/world/campus'
import {padY} from '../src/world/grades'
import {Game} from '../src/game'
import {TAU,dist,vec} from '../src/math'
import {PLACES} from '../src/world/places'
import {neutral} from '../src/state'
import {pond,jade,lily,bowls,around,vases,gardenLights,landing,inShallows,topiary,turfPine} from '../src/world/scenery/jadePond'
import {PondWake} from '../src/art/landscape/jadeWater'

const world=new Campus(),{x,z}=jade,base=padY(x,z)
const near=(a:number,b:number,delta=.004)=>assert.ok(Math.abs(a-b)<delta,`${a} vs ${b}`)
function walk(g:Game,n:number,yaw=0,forward=1,jump=false){
  for(let i=0;i<n;i++)g.tick(1/60,{...neutral(yaw),forward,jump:jump&&!i})
}

test('the mapped basin, curved lip, lamps and planting leave the travel point and roads clear',()=>{
  assert.ok(water.includes(jade.p))
  assert.ok(world.blocks.some(b=>b.p===jade.p&&b.h===pond.bed))
  assert.ok(jade.p.every(p=>dist(jade,vec(p))>pond.inner&&dist(jade,vec(p))<pond.outer))
  assert.ok(!world.hit(PLACES[28].x,PLACES[28].z,.93))
  assert.ok(world.hit(turfPine.x,turfPine.z,.15))
  for(const p of [...vases,...gardenLights,...topiary]){
    assert.ok(world.hit(p.x,p.z,.11))
    assert.ok(!world.nearRoad(p.x,p.z,'r' in p&&typeof p.r==='number'?p.r*.75:.25))
  }
  for(let i=0;i<96;i++){
    const [a,b]=around(8.97,i*TAU/96)
    near(world.roof(a,b,base+pond.lip)-base,pond.lip)
    if(vases.some(p=>Math.abs(p.x-a)<.457&&Math.abs(p.z-b)<.457)){
      near(world.roof(a,b,base+3)-base,1.982)
    }else if(!vases.some(p=>dist(p,{x:a,z:b})<1.104)){
      near(world.hit(a,b,.19,base+pond.bed)!.h-base,pond.lip)
      assert.ok(!world.hit(a,b,.19,base+pond.lip))
    }
  }
})

test('a free fall lands on each plate, the tip, the bed or the rim and clears the next higher step',()=>{
  const g=new Game(world)
  for(const [d,h] of [[0,lily.finial],[.513,bowls[1].y+bowls[1].h],[.813,bowls[0].y+bowls[0].h],
    [3.1,pond.bed],[8.94,pond.lip],[9.968,0]]){
    g.travel(PLACES[28],0)
    Object.assign(g.p,{x,y:base+6.3,z:z+d,vy:-7,grounded:false})
    walk(g,87,0,0)
    assert.equal(g.p.grounded,true)
    near(g.p.y-base,h)
    assert.equal(world.hit(g.p.x,g.p.z,.32,g.p.y),null)
  }
})

test('the stone lip stops walking, can be jumped in both directions and the fountain stops the player',()=>{
  const g=new Game(world)
  for(const angle of [0,.131,.263,.566,1.131,Math.PI,5.869]){
    g.travel(PLACES[28],0)
    Object.assign(g.p,vec(around(11.24,-angle)),{yaw:angle})
    walk(g,52,angle)
    near(dist(g.p,jade),pond.outer+.32,.032)
    walk(g,143,angle,1,true)
    assert.ok(inShallows(g.p))
    assert.ok(dist(g.p,jade)>lily.base+.27)
    assert.equal(g.canJetJump,false)
    walk(g,139,angle+Math.PI)
    near(dist(g.p,jade),pond.inner-.32,.061)
    walk(g,84,angle+Math.PI,1,true)
    assert.ok(dist(g.p,jade)>pond.outer+.38)
  }
})

function visit(){
  const g=new Game(world)
  g.travel(PLACES[28],0)
  walk(g,56)
  assert.equal(g.action()?.kind,'spray')
  g.interact()
  assert.equal(g.spray,36)
  assert.equal(g.canJetJump,false)
  walk(g,38)
  walk(g,99,0,1,true)
  walk(g,17,0,0)
  assert.ok(inShallows(g.p))
  assert.ok(g.canJetJump)
  return g
}
test('a wish gives a deliberate takeoff only near the jets and a new player can glide to the lawn',()=>{
  const g=visit()
  assert.ok(Math.abs(dist(jade,g.p)-landing)<.623)
  assert.ok(g.events.some(e=>e.type==='sfx'&&e.name==='splash'))
  walk(g,63,0,0,true)
  assert.ok(g.p.y>base+16)
  assert.equal(g.canJetJump,false)
  g.toggleWings()
  assert.ok(g.p.gliding)
  walk(g,353,0,0)
  assert.ok(g.p.z<z-90&&g.p.gliding)
  assert.ok(!g.canTakeOff)
})
test('ending the wish or timing it out keeps the normal jump and leaves no permanent flight ability',()=>{
  const g=visit()
  g.interact()
  assert.equal(g.spray,0)
  assert.equal(g.canJetJump,false)
  g.interact()
  g.spray=.031
  walk(g,2,0,0)
  assert.equal(g.spray,0)
  walk(g,24,0,0,true)
  assert.ok(g.p.y>base+.89&&g.p.y<base+1.48)
  assert.ok(!g.canTakeOff)
})
test('pump cut-off preserves falling water, ripples follow steps and a time reset clears old marks',()=>{
  const q=new PondWake(),p={x,y:base+pond.bed,z:z+4}
  const count=()=>q.steps.value.filter(v=>v.w).length
  q.update(0,0,false,false)
  assert.ok(q.jets.value.x>2)
  q.update(1,.016,true,true,p)
  near(q.jets.value.y,.016)
  assert.equal(q.rain.value,1)
  assert.equal(count(),1)
  q.update(3,.016,true,false,p)
  assert.equal(count(),1)
  q.update(3.2,.016,false,false,{...p,z:p.z+1})
  near(q.jets.value.x,.016)
  assert.equal(count(),2)
  q.update(5.3,.016,false,false,{...p,y:base+2})
  assert.equal(count(),3)
  assert.ok(q.jets.value.x>2)
  q.update(0,0,false,false)
  assert.equal(count(),0)
})
