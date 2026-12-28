import {test} from 'node:test'
import {strict as assert} from 'node:assert'
import {gateLift} from '../src/art/science/zhiGarden'
import {Game} from '../src/game'
import {startGlide} from '../src/simulation/motion'
import {heading,clamp,wrap,vec,dist,inPoly} from '../src/math'
import {neutral} from '../src/state'
import {driveway,redHouse as f,portico as t,redPiers,redHeight,redRidge,redTrees,gatePosts} from '../src/world/buildings/zhiquan'
import {Campus,buildings} from '../src/world/campus'
import {buildingDoor} from '../src/world/buildingEntry'
import {PHOTOS,PINS,PLACES,shotView} from '../src/world/places'
import {
  court,courtDoor,courtTrees,courtFootprint,zhiAnnex,columns,lower,lobbySteps,landing,deck,ramps,lip,run,
  roofCage,roof,cageHeight,hatches,hatchHeight
} from '../src/world/buildings/zhiCourt'
import {abovePad,padY} from '../src/world/grades'

const w=new Campus()
test('the two-storey red workshop has a sloped ridge, open bays and a solid gallery above',()=>{
  const b=buildings.find(b=>b.id===f.id)!
  assert.equal(b.levels,2)
  assert.equal(b.h,redHeight)
  const [x,z]=f.pt(t.u,-6.188),[a,c]=f.pt(t.u,-.06)
  assert.ok(Math.abs(w.roof(x,z,90)-padY(x,z)-redRidge)<.05)
  assert.ok(w.roof(x,z,90)>w.roof(a,c,90)+1.5)
  for(const u of redPiers)assert.equal(w.hit(...f.pt(u,t.depth),.215)?.tag,'红楼砖柱')
  for(let j=0;j<t.bays;j++){
    const p=f.pt(redPiers[j]+t.span/2,t.depth),y=padY(...p)
    assert.equal(w.hit(...p,.374,y+t.top),null)
    assert.equal(w.hit(...p,.245,y+t.soffit+.171)?.tag,'红楼廊板')
    assert.ok(Math.abs(w.ceiling(...p,y+2,y+5)-y-t.soffit)<.01)
  }
  for(const tree of redTrees)assert.equal(w.surface(tree.x,tree.z),false)
})

test('walk through the garden and up and down the three risers with the normal controller',()=>{
  for(const hz of [30,60]){
    const g=new Game(w),start=f.spot(t.u,20.371),yaw=heading(start,f.spot(t.u,0))
    g.travel(start,yaw,true)
    for(const dir of [yaw,yaw+Math.PI]){
      const levels=new Set<number>()
      for(let i=0;i<hz*4.59;i++){
        g.tick(1/hz,{...neutral(dir),forward:1})
        levels.add(+abovePad(g.p).toFixed(3))
      }
      for(let j=0;j<=t.steps;j++)assert.ok(levels.has(+(j*t.top/t.steps).toFixed(3)))
      const {d}=f.toLocal(g.p.x,g.p.z)
      assert.ok(dir===yaw?d<.538&&d>=.29:d>18)
    }
  }
})

test('the boom arms clear bicycles, cars and shuttles on the climb to the courtyard',()=>{
  const target=vec(driveway.at(-1)!)
  for(const p of gatePosts)assert.equal(w.hit(p.x,p.z,.224)?.tag,'智泉道闸')
  for(const kind of ['bike','coupe','shuttle'] as const){
    const g=new Game(w),p=g.p
    g.travel({x:221.112,z:-382.177},0,true)
    g.summon(kind,true)
    const start=p.y
    assert.equal(gateLift(p.x,p.z),0)
    let raised=false,high=0
    for(let i=0;i<1180&&p.z>target.z+1;i++){
      const angle=wrap(heading(p,target)-p.yaw)
      g.tick(1/60,{...neutral(p.yaw),forward:p.speed>9?0:.902,x:clamp(angle*2.38,-1,1)})
      if(Math.abs(p.z+400.038)<2){
        assert.equal(gateLift(p.x,p.z),1)
        raised=true
      }
      assert.ok(p.grounded&&Math.abs(abovePad(p))<landing+.012)
      high=Math.max(high,abovePad(p))
    }
    assert.ok(Math.abs(high-landing)<.012)
    assert.ok(raised&&dist(p,target)<1.02&&p.y-start>3)
    assert.equal(p.ride?.kind,kind)
    assert.equal(gateLift(p.x,p.z),0)
  }
})

test('Zhiquan has an independent south block, two open passages and a clear arrival',()=>{
  const main=buildings.find(b=>b.id===court.id)!,south=buildings.find(b=>b.id===zhiAnnex)!
  assert.equal(main.p,courtFootprint)
  assert.ok(inPoly(PINS[51].x,PINS[51].z,main.p))
  assert.ok(!inPoly(...court.pt(-45,26),main.p)&&inPoly(...court.pt(-45,26),south.p))
  assert.ok(!w.hit(...court.pt(-29,30),1))
  assert.ok(dist(buildingDoor(main)!,courtDoor)<.012)
  const visit=PLACES[51]
  assert.ok(w.surface(visit.x,visit.z)&&!w.hit(visit.x,visit.z,1.75))
  for(const [u,d] of columns)assert.equal(w.hit(...court.pt(u,d),.12)?.tag,'智泉方柱')
  for(const [u,d] of courtTrees){
    const [x,z]=court.pt(u,d)
    assert.ok(!w.surface(x,z))
    assert.equal(w.hit(x,z,.04)?.tag,'智泉庭树')
  }
  for(const u of [4.9,42.967]){
    for(let d=-18.25;d<0;d+=.5){
      const [x,z]=court.pt(u,d),y=padY(x,z)
      assert.ok(w.surface(x,z)&&!w.hit(x,z,1.416))
      assert.ok(Math.abs(w.ceiling(x,z,y+2,y+10)-y-lower)<.002)
    }
    for(const d of [-18.52,.02]){
      const [x,z]=court.pt(u,d),y=padY(x,z)
      assert.equal(w.ceiling(x,z,y+2,y+10),Infinity)
    }
  }
})

test('the center line of both open lobbies reaches the glazed entry and returns via three steps',()=>{
  for(const hz of [30,60])for(const s of lobbySteps){
    const along=(s.a+s.b)/2,point=(v:number)=>s.side?court.spot(v,along):court.spot(along,v)
    const g=new Game(w),dir=heading(point(6),point(0))
    g.travel(point(6),dir,true)
    for(const yaw of [dir,dir+Math.PI]){
      const values=new Set<number>()
      for(let i=0;i<2.15*hz;i++){
        g.tick(1/hz,{...neutral(yaw),forward:1})
        values.add(+abovePad(g.p).toFixed(3))
      }
      for(let j=0;j<4;j++)assert.ok(values.has(+(landing*j/3).toFixed(3)))
      if(yaw===dir)assert.ok(dist(g.p,point(s.side?s.wall:-3.821))<.42)
      else assert.ok(dist(g.p,point(6))<1)
    }
  }
})

test('paper wings can land on the screened roof and all three stair heads',()=>{
  const heads=hatches.map(t=>({area:t.area,y:t.y+hatchHeight}))
  for(const hz of [30,60])for(const {area:[a,b,c,d],y} of [{area:roofCage,y:roof+cageHeight},...heads]){
    const g=new Game(w),p=g.p,u=(a+b)/2,v=(c+d)/2
    const target=court.spot(u,v),from=court.spot(u-18,v)
    Object.assign(p,from,{yaw:heading(from,target),y:padY(target.x,target.z)+y+1.81})
    startGlide(p,p.y)
    for(let i=0;i<2*hz&&!p.grounded;i++)g.tick(1/hz,neutral(p.yaw))
    assert.ok(p.grounded&&!p.gliding&&dist(p,target)<.78)
    assert.ok(Math.abs(abovePad(p)-y)<.015)
  }
})

test('accessible strips meet the upper walk and slope back to the rear lane without a ledge',()=>{
  for(const [a,b] of ramps){
    const u=(a+b)/2
    let last=0
    for(let i=0;i<=180;i++){
      const d=lip+run-i*(lip+run-deck.rear)/180
      const [x,z]=court.pt(u,d),y=padY(x,z)
      const h=Math.max(0,w.roof(x,z,y+1)-y)
      assert.ok(Math.abs(h-last)<.017)
      last=h
    }
    assert.ok(last<.001)
  }
})

test('the courtyard and camphor pictures append to the old album and score once per subject',()=>{
  const g=new Game(w)
  g.journal.photos=[0,35]
  for(const [id,name] of [[36,'智泉 · 古樟与红楼'],[37,'智泉 · 庭院回廊']] as const){
    const v=shotView(id)
    assert.equal(PHOTOS[id].name,name)
    assert.ok(!w.hit(v.x,v.z,.52))
    g.travel(v,v.yaw)
    assert.ok(dist(v,g.p)<.05)
    const score=g.journal.score
    g.photograph(id)
    g.photograph(id)
    assert.equal(g.journal.score,score+50)
  }
  assert.deepEqual(g.journal.photos,[0,35,36,37])
})

test('crossing the court, returning to the side hall and stopping under the old tree stay walkable',()=>{
  const g=new Game(w)
  const walkers=g.crowd.peers.filter(n=>['树下看书的同学','等风的同学','赶组会的学姐'].includes(n.name))
  assert.equal(walkers.length,3)
  const seen=walkers.map(()=>new Set<number>())
  for(let i=0;i<30*153;i++){
    g.crowd.update(g.p,1/30,()=>{},false,-1)
    for(const [j,p] of walkers.entries()){
      seen[j].add(p.leg)
      if(i%6===0)assert.ok(!w.hit(p.x,p.z,.232),p.name)
    }
  }
  for(const [j,p] of walkers.entries())assert.equal(seen[j].size,p.route.length)
})
