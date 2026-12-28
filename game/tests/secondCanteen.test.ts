import {strict as assert} from 'node:assert'
import {test} from 'node:test'
import {PLACES} from '../src/world/places'
import {Campus} from '../src/world/campus'
import {Game} from '../src/game'
import {padY} from '../src/world/grades'
import {neutral} from '../src/state'
import {drive,startGlide} from '../src/simulation/motion'
import {heading,clamp,dist,inPoly} from '../src/math'
import {DEPTH,dxy,HALL,LEVEL,dinerRoof,roofAt,overhang,gableLip,interior,dinerGrove,pineLights,southPines,westPines,southDoor} from '../src/world/dining/dining'
import {treeModel} from '../src/art/landscape/trees'
import {highPine} from '../src/world/scenery/gardens'
import {westSwing,doorSwing} from '../src/art/dining/glassDoors'
import {yPos,yBase} from '../src/world/dining/yishan'

const world=new Campus(),half=DEPTH*.5
test('double doors follow visitors through the west entrance without opening for the upper floor or the next canteen',()=>{
  for(const sign of [-1,1]){
    const open=westSwing(),other=doorSwing(0),upstairs=westSwing()
    for(let j=0;j<=120;j++){
      const p=dxy(sign*(6-j*.1),half+.47),y=padY(p.x,p.z)
      const angle=open(1/60,{...p,y})*sign
      assert.ok(angle>=0)
      if(Math.abs(6-j*.1)<1.4)assert.ok(angle>1.56)
      assert.equal(Math.abs(other(1/60,{...p,y})),0)
      assert.equal(Math.abs(upstairs(1/60,{...p,y:y+LEVEL})),0)
    }
    for(let i=0;i<150;i++)open(1/60)
    assert.equal(Math.abs(open(1/60,{...yPos(0,0),y:yBase})),0)
  }
})
test('sliding along either gable and crossing both pitches never catches the eaves or wooden lining',()=>{
  for(const u of [-gableLip+.053,.09,28,HALL-.08,HALL+gableLip-.041])for(const fps of [30,60]){
    const p=new Game(world).p,forward=fps===60
    const a=dxy(u,forward?-.547:DEPTH+.547),b=dxy(u,forward?DEPTH+.59:-.59)
    Object.assign(p,a,{grounded:true,y:padY(a.x,a.z)+dinerRoof(a.x,a.z)})
    let peak=0
    for(let n=0;n<6*fps&&dist(p,b)>.126;n++){
      const before=p.y
      drive(p,{...neutral(heading(p,b)),forward:clamp(dist(p,b)*2,.18,1)},1/fps,world,()=>{},false,false)
      assert.ok(p.grounded&&Math.abs(before-p.y)<.09)
      assert.equal(world.hit(p.x,p.z,.32,p.y),null)
      const h=p.y-padY(p.x,p.z)
      assert.ok(Math.abs(h-roofAt(interior(p.x,p.z).d))<1e-5)
      peak=Math.max(peak,h)
    }
    assert.ok(peak>roofAt(half)-.05&&dist(p,b)<=.126)
  }
  for(const pt of [dxy(-gableLip-.05,half),dxy(HALL+gableLip+.05,half),dxy(28,-overhang-.02),dxy(28,DEPTH+overhang+.02)]){
    assert.equal(dinerRoof(pt.x,pt.z),0)
  }
})
test('paper wings land on the actual ridge, slopes and overhanging eaves in either direction',()=>{
  for(const d of [-.52,4,half,13,DEPTH+.41])for(const u of [4.2,47]){
    const p=new Game(world).p,a=dxy(u,d)
    Object.assign(p,a,{yaw:heading(a,dxy(24,d))})
    startGlide(p,padY(p.x,p.z)+roofAt(d)+2.37)
    for(let n=0;n<120&&!p.grounded;n++)drive(p,neutral(p.yaw),1/60,world,()=>{},false,false)
    assert.ok(p.grounded&&!p.gliding&&Math.abs(p.y-padY(p.x,p.z)-roofAt(d))<1e-5)
    assert.equal(world.hit(p.x,p.z,.32,p.y),null)
  }
})

test('the planted ground and its lights stay outside the south lane and the west portal',()=>{
  for(const {u,d} of [...southPines,...pineLights]){
    const {x,z}=dxy(u,d)
    assert.ok(inPoly(x,z,dinerGrove)&&!world.surface(x,z))
    assert.match(world.hit(x,z,.13)?.tag||'',/二食堂园松|松林庭灯/)
  }
  for(const {u,d} of westPines){
    const {x,z}=dxy(u,d)
    assert.equal(world.hit(x,z,.08)?.tag,'造型松')
  }
  for(let u=.23;u<55;u+=.264)for(const d of [-6.73,-5.21]){
    const {x,z}=dxy(u,d)
    assert.ok(world.surface(x,z))
    assert.equal(world.hit(x,z,.668),null)
  }
  for(let i=0;i<3;i++){
    const {leaves,trunk}=treeModel(highPine,i)
    leaves.computeBoundingBox()
    assert.ok(leaves.boundingBox!.min.y>5)
    leaves.dispose();trunk.dispose()
  }
})

test('walk straight from the travel point through the south canopy, order lunch, visit the café and leave by the garden',()=>{
  for(const u of southDoor){
    const {x,z}=dxy(u,-1.52)
    assert.equal(world.hit(x,z,.12)?.tag,'玻璃门扇')
  }
  const g=new Game(world),p=g.p
  assert.ok(g.travel(PLACES[12],PLACES[12].yaw))
  function go(u:number,d:number){
    const b=dxy(u,d)
    for(let i=0;i<420&&dist(p,b)>.109;i++){
      drive(p,{...neutral(heading(p,b)),forward:clamp(dist(p,b)*2,.18,1)},1/60,world,()=>{},false,false)
      assert.ok(p.grounded)
    }
    assert.ok(dist(p,b)<.11)
    p.vx=0;p.vz=0
  }
  go(25.79,10.556)
  assert.equal(g.action()?.kind,'lunch')
  go(20.451,10.168);go(10.211,10.771)
  assert.equal(g.shop,8)
  go(4.427,10.677);go(4.427,8.922);go(-8,8.937)
  assert.equal(g.shop,-1)
})
