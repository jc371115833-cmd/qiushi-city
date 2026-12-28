import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Matrix4,PerspectiveCamera,Vector3} from 'three'
import {CameraRig} from '../src/client/camera'
import type {City} from '../src/art/city'
import {CherryWind} from '../src/art/landscape/cherryWind'
import {Game} from '../src/game'
import {chain,clamp,dist,heading,vec,wrap} from '../src/math'
import {searchPlaces} from '../src/navigation/directory'
import {drive} from '../src/simulation/motion'
import {neutral} from '../src/state'
import {Campus,roads} from '../src/world/campus'
import {padY} from '../src/world/grades'
import {groundY} from '../src/world/relief'
import {PHOTOS,PLACES,blossomShot,shotView} from '../src/world/places'
import {cherries,cherryBanks,cherryLane,cherryStop,gardenLamps,lip,trailAxis as f} from '../src/world/scenery/cherryBank'

const world=new Campus()
test('the raised cherry banks have two walk-ins, a solid lip and room beneath the lamps',()=>{
  for(const tree of cherries){
    const {x,z}=tree
    assert.equal(world.hit(x,z,.06)?.tag,'樱树')
    if(Math.abs(tree.d)<10){
      const h=groundY(x,z)-padY(...f.pt(tree.u,0))
      assert.ok(h>.72&&h<1.21,'tree height '+h)
    }
  }
  for(const {x,z} of gardenLamps)assert.equal(world.hit(x,z,.06)?.tag,'庭灯')
  for(const b of cherryBanks){
    const d=b.side*lip
    assert.equal(world.hit(...f.pt(18,d),.27)?.tag,'樱花坡石坎')
    for(const u of [b.start+.21,b.end-.21]){
      const [x,z]=f.pt(u,d)
      assert.ok(!world.hit(x,z,.37))
      assert.ok(groundY(x,z)-padY(x,z)<.043)
    }
    const [x,z]=f.pt(18,b.side*(b.back+.01))
    assert.equal(groundY(x,z),padY(x,z))
  }
})

test('the lane bends away from the laboratories and carries traffic up and down the hill',()=>{
  const lane=roads.find(r=>r.id===cherryLane)!
  for(const p of chain(lane.p,.243,0)){
    assert.equal(groundY(p.x,p.z),padY(p.x,p.z))
    assert.ok(!world.hit(p.x,p.z,4.1))
  }
  for(const kind of ['bike','coupe','shuttle'] as const){
    for(const reverse of [true,false]){
      const way=lane.p.map(vec),g=new Game(world),p=g.p
      if(reverse)way.reverse()
      const yaw=heading(way[0],way[1])
      g.travel(way[0],yaw,true)
      g.summon(kind,true,way[0],yaw)
      const from=p.y
      let n=1
      for(let i=0;i<3200&&n<way.length;i++){
        const aim=way[n],turn=wrap(heading(p,aim)-p.yaw)
        const v={...neutral(p.yaw),forward:p.speed>5.9?0:.71,x:clamp(turn*2.7,-1,1)}
        const hit=drive(p,v,1/60,world,()=>{},false,false)
        assert.ok(p.grounded&&!hit.groundTag,kind+' '+hit.groundTag)
        if(dist(p,aim)<(n===way.length-1?1.07:2.13))n++
      }
      assert.equal(n,way.length,kind)
      assert.ok((p.y-from)*(reverse?-1:1)>2.49)
    }
  }
})

test('the portrait is a local free-roam action and shares one album slot with the normal shot',()=>{
  assert.equal(PLACES[150],cherryStop)
  for(const term of ['樱花林','赏樱','邵科馆樱花林','樱花坡','sakura','yinghua']){
    assert.equal(searchPlaces(term,'景观',[],PLACES[0])[0].i,150,term)
  }
  assert.equal(blossomShot,38)
  assert.equal(PHOTOS[blossomShot].name,'邵科馆 · 樱花坡')
  const g=new Game(world),p=g.p,v=shotView(blossomShot)
  g.travel(v,v.yaw,true)
  g.events.length=0
  g.interact()
  assert.ok(g.events.some(e=>e.type==='photo'&&e.blossom))
  g.journal.photos=[0,37]
  const score=g.journal.score
  g.options.weather='rain'
  const old=[p.yaw,g.hour,g.options.weather]
  for(const aspect of [1440/850,844/390,390/844]){
    const camera=new PerspectiveCamera(61,aspect,.08,700)
    const rig=new CameraRig({world,camera,sky:{night:0}} as City,g)
    rig.snap(v.yaw,v.pitch)
    rig.openPhoto(true)
    rig.update(1/60)
    assert.equal(rig.framed(),38)
    const sock=new Vector3(p.x,p.y+.051,p.z).project(camera)
    const face=new Vector3(p.x,p.y+1.7,p.z).project(camera)
    assert.ok(Math.abs(sock.x)<.55&&sock.y>-.956&&face.y<.88)
    rig.portrait!.turn()
    rig.portrait!.relight()
    g.photograph(rig.framed())
    rig.closePhoto()
    assert.equal(rig.portrait,null)
    assert.equal(rig.yaw,v.yaw)
    assert.equal(rig.pitch,v.pitch)
    rig.openPhoto()
    rig.update(1/60)
    assert.equal(rig.framed(),38)
    g.photograph(rig.framed())
    rig.closePhoto()
    assert.deepEqual([p.yaw,g.hour,g.options.weather],old)
  }
  assert.equal(g.journal.score,score+50)
  assert.deepEqual(g.journal.photos,[0,37,38])
  g.summon('bike',true,v,v.yaw)
  assert.notEqual(g.action()?.kind,'springPhoto')
  g.travel(PLACES[0],0,true)
  assert.notEqual(g.action()?.kind,'springPhoto')
})

test('petals follow the ground, lift in a wake and stay dormant outside spring',()=>{
  const wind=new CherryWind(),mesh=wind.mesh,mat=new Matrix4()
  const at=(u:number,d=0)=>{
    const {x,z}=f.spot(u,d)
    return {x,z,y:groundY(x,z)}
  }
  const p=at(20)
  wind.update(p,0,1/60,'high','sun',0,p)
  assert.equal(mesh.count,0)
  wind.update(p,0,1/60,'high','spring',0,p)
  const point=(i:number)=>{
    mesh.getMatrixAt(i,mat)
    return new Vector3().setFromMatrixPosition(mat)
  }
  const before=Array.from({length:mesh.count},(_,i)=>point(i))
  wind.update(p,0,0,'high','spring',0,p)
  assert.deepEqual(before,Array.from({length:mesh.count},(_,i)=>point(i)))
  let lifted=0
  for(let i=1;i<=36;i++)wind.update(p,i/60,1/60,'high','spring',0,at(20+i*.36))
  for(const [i,v] of before.entries()){
    const after=point(i)
    assert.ok(after.y-groundY(after.x,after.z)>.04)
    if(v.y-groundY(v.x,v.z)<.05&&after.y>v.y+.156)lifted++
  }
  assert.ok(lifted>6)
  wind.gust(p)
  wind.update(p,1,1/60,'light','spring',1,p)
  assert.ok(mesh.count>0&&mesh.count<before.length)
  assert.ok(dist(point(0),p)<5)
  wind.update(PLACES[0],2,.016,'light','spring',1)
  assert.equal(mesh.visible,false)
  wind.update(p,3,.016,'light','rain',1)
  assert.equal(mesh.visible,false)
})
