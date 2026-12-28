import {test} from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera} from 'three'
import {Game} from '../src/game'
import {CameraRig} from '../src/client/camera'
import type {City} from '../src/art/city'
import {chain,clamp,dist,heading,inPoly,vec,wrap,type Point} from '../src/math'
import {neutral} from '../src/state'
import {drive} from '../src/simulation/motion'
import {Campus,roads} from '../src/world/campus'
import {buildingDoor} from '../src/world/buildingEntry'
import {searchPlaces} from '../src/navigation/directory'
import {PINS,PLACES} from '../src/world/places'
import {padY} from '../src/world/grades'
import {
  gallery,works as f,worksBase as base,worksVisit,worksDoor,worksRides,worksDrive,worksBlocks,barrel,barrelBase,archHeight
} from '../src/world/buildings/instrumentWorks'
import {worksDeck,turn,worksRiser,worksFloor} from '../src/world/buildings/worksStair'

const w=new Campus()
test('the old works and the Civil Engineering building are searchable as distinct locations',()=>{
  assert.equal(PLACES[149],worksVisit)
  assert.equal(PLACES[52].name,'土木科技楼')
  for(const term of ['光仪厂','科工楼','CAD纺织楼','光仪厂CAD纺织楼（科工楼）','玉泉科工楼充电桩','kegong'])
    assert.equal(searchPlaces(term,'全部',[],PLACES[52])[0].i,149,term)
  for(const term of ['土木科技楼','智泉路科工楼','YQ107'])
    assert.equal(searchPlaces(term,'全部',[],worksVisit)[0].i,52,term)
  assert.equal(worksBlocks[0].levels,3)
  assert.ok(inPoly(PINS[149].x,PINS[149].z,worksBlocks[0].p))
  assert.ok(dist(buildingDoor(worksBlocks[0])!,worksDoor)<.001)
  assert.ok(w.surface(worksVisit.x,worksVisit.z)&&!w.hit(worksVisit.x,worksVisit.z,1.95))
  for(const road of roads.filter(r=>[543892487,543892488].includes(r.id)))
    for(const q of chain(road.p,.24,0))assert.ok(!w.hit(q.x,q.z,.91))
})

test('both flights connect the yard to both upper galleries at walking and sprint speeds',()=>{
  const access:Point[]=[[1.521,3.975],[1.521,1.183],[-3.11,1.136]]
  const flight:Point[]=[[-3.051,-4.651],[-.975,-4.663],[-.988,1.014],[20.604,1.055]]
  const route:Point[]=[...access,...flight,[-3.051,1.147],...flight]
  for(const hz of [20,30,60]){
    const g=new Game(w),{p}=g,roof=worksDeck(2)+base
    g.travel(f.spot(1.554,6.004),0,true)
    const floors=[-1,0,0,.5,.5,1,1,1,1.5,1.5,2,2]
    assert.equal(floors.length,route.length)
    for(const [index,point] of [...route,...route.slice(0,-1).reverse()].entries()){
      const q=f.spot(...point)
      for(let i=0;i<330&&dist(q,p)>.081;i++){
        const before=p.y
        drive(p,{...neutral(heading(p,q)),fast:hz<60,forward:Math.min(1,dist(q,p)*1.61)},1/hz,w,()=>{},false,false)
        assert.ok(p.grounded&&Math.abs(p.y-before)<=2*worksRiser+.002)
      }
      assert.ok(dist(p,q)<.103,hz+' Hz near '+point)
      p.vx=p.vz=0
      const expected=floors[Math.min(index,2*route.length-2-index)]
      if(expected>=0)assert.ok(Math.abs(p.y-base-worksDeck(expected))<.001)
      if(index===route.length-1){
        assert.ok(Math.abs(p.y-roof)<.001)
        assert.equal(g.summon('bike'),false)
        g.toggleWings()
        assert.ok(!p.gliding)
      }
    }
    assert.ok(Math.abs(p.y-padY(p.x,p.z))<.001)
  }
  const pt=f.pt(-3.039,-1.616),y=w.roof(...pt,base+1.156)
  assert.ok(y>base+.5&&y<base+1.2)
  assert.ok(Math.abs(w.ceiling(...pt,y+1.72,y+7)-(y+gallery.rise-turn.slab))<.001)
})

test('all two-wheelers can leave the charging shelter, including the slot beside the shed',()=>{
  for(const r of worksRides){
    const g=new Game(w),p=g.p
    g.travel({x:r.x,z:r.z+.722},0,true)
    g.toggleRide()
    assert.equal(p.ride?.paint,r.paint)
    for(let i=0;i<120;i++)g.tick(1/60,{...neutral(p.yaw),forward:.57})
    assert.ok(p.grounded&&p.z>r.z+7.11)
  }
})

test('the approach keeps its drop and every turn can be driven in either direction',()=>{
  for(const q of chain(worksDrive,.135,.01))assert.ok(!w.hit(q.x,q.z,2.3))
  for(const kind of ['bike','scooter','coupe','patrol','shuttle','van'] as const){
    for(const reverse of [false,true]){
      const way=worksDrive.map(vec),g=new Game(w),p=g.p
      if(reverse)way.reverse()
      const yaw=heading(way[0],way[1])
      g.travel(way[0],yaw,true)
      g.summon(kind,true,way[0],yaw)
      const from=p.y
      let n=1
      for(let i=0;i<2100&&n<way.length;i++){
        const aim=way[n],turn=wrap(heading(p,aim)-p.yaw)
        const v={...neutral(p.yaw),forward:p.speed>3.7?0:.539,x:clamp(turn*2.7,-1,1)}
        const result=drive(p,v,1/60,w,()=>{},false,false)
        assert.ok(p.grounded&&!result.groundTag,kind+' '+result.groundTag)
        if(dist(p,aim)<(n===way.length-1?1.07:2.13))n++
      }
      assert.equal(n,way.length)
      assert.ok((p.y-from)*(reverse?1:-1)>2.55)
    }
  }
})

test('the barrel roof follows the arch from one eave to the other',()=>{
  const {w:width,n}=barrel
  for(let i=0;i<n;i++){
    const u=(i+.5)*width/n
    assert.ok(Math.abs(w.roof(...f.pt(f.w+u,4.5),100)-barrelBase-archHeight(u))<.002)
  }
})

test('the camera can look back down either flight without passing through a tread',()=>{
  const g=new Game(w),camera=new PerspectiveCamera(65,1.65,.18,2470)
  const rig=new CameraRig({camera,world:w} as City,g)
  for(const aspect of [844/390,1440/850]){
    camera.aspect=aspect
    for(const level of [0,1])for(const u of [-3.051,-.965])for(let j=0;j<=10;j++){
      const d=1.014-j*.562,q=f.spot(u,d)
      const h=worksFloor(q.x,q.z,worksDeck(level+1)-.422)
      const y=base+(d>=turn.start?worksDeck(level+(u>turn.mid?1:0)):h)
      Object.assign(g.p,q,{y})
      for(let i=0;i<16;i++)for(const pitch of [-.29,.16,.54]){
        rig.snap(Math.PI*i/8,pitch)
        rig.update(1/30)
        for(let n=1;n<=20;n++){
          const x=q.x+(camera.position.x-q.x)*n/20,z=q.z+(camera.position.z-q.z)*n/20
          const elevation=y+1.28+(camera.position.y-y-1.28)*n/20
          const near=worksFloor(x,z,elevation-base+.01)
          assert.ok(!near||Math.abs(elevation-near-base)>.181)
        }
      }
    }
  }
})
