import {strict as assert} from 'node:assert'
import {test} from 'node:test'
import {Campus} from '../src/world/campus'
import {Game} from '../src/game'
import {doorSwing} from '../src/art/dining/glassDoors'
import {treeModel} from '../src/art/landscape/trees'
import {groundY} from '../src/world/relief'
import {neutral} from '../src/state'
import {drive} from '../src/simulation/motion'
import {heading,dist,clamp} from '../src/math'
import {PLACES} from '../src/world/places'
import {searchPlaces} from '../src/navigation/directory'
import {indoors} from '../src/world/shelter'
import {yPos,yBase,yDeck,yLocal,yVisit,yGrove,yTrees,yBikes,insideLanes,outsideLanes,insideYishan,yStalls,yOrder} from '../src/world/dining/yishan'
import {ethnic,ethnicVisit,door,posts,inEthnic,ethnicOrder} from '../src/world/dining/ethnic'
import {dxy,dineYaw,LEVEL,buffet,interior} from '../src/world/dining/dining'
import {interiorPlan} from '../src/ui/map/indoorMap'

const world=new Campus()
function walk(g:Game,u:number,d:number,second=false){
  const p=g.p,b=second?dxy(u,d):yPos(u,d)
  const where=()=>second?interior(p.x,p.z):yLocal(p)
  for(let i=0;i<625;i++){
    const r=dist(p,b),y=p.y
    if(r<.093){p.vx=0;p.vz=0;return}
    drive(p,{...neutral(heading(p,b)),forward:clamp(r*2,.213,1)},1/60,world,()=>{},false,false)
    assert.ok(Math.abs(y-p.y)<.181&&p.grounded,'脚底落差 '+JSON.stringify([u,d,where(),p.y-yBase,y-yBase]))
  }
  assert.fail('未能走到 '+JSON.stringify({u,d,at:where(),level:p.y-yBase}))
}
test('ethnic restaurant on the lane between canteens remains walkable and vehicles stay outside',()=>{
  const g=new Game(world),p=g.p
  assert.ok(g.travel(ethnicVisit,ethnicVisit.yaw))
  const go=(d:number)=>{
    const {u,d:depth}=yLocal(ethnic.spot(door,d))
    walk(g,u,depth)
  }
  for(const u of posts){
    const {x,z}=ethnic.spot(u,1.042)
    assert.equal(world.hit(x,z,.21)?.tag,'拱廊柱')
  }
  const {x,z}=ethnic.spot(door,.074)
  assert.equal(world.hit(x,z,.32),null)
  assert.equal(world.hit(x,z,.386)?.tag,'步行入口')
  go(2.042);go(-.685);go(-11.451)
  assert.ok(inEthnic(p)&&indoors(p))
  assert.equal(interiorPlan(p)?.f,ethnic)
  assert.ok(ethnicOrder(p))
  assert.equal(g.summon('scooter'),false)
  assert.match(g.action()!.label,/民族餐厅/)
  const h=g.hour
  g.interact()
  assert.equal(g.hour,(h+.5)%24)
  go(2.642)
  assert.ok(!inEthnic(p)&&!indoors(p))
  go(-4.951);g.rescue()
  assert.ok(dist(g.p,ethnicVisit)<.146)
})
test('Yishan south doors, paired external stairs, opposite return landings and both internal stairs',()=>{
  for(const s of [-1,1])for(const reverse of [false,true]){
    const g=new Game(world)
    assert.ok(g.travel(yVisit,yVisit.yaw))
    const route=[[0,-1.436],[s*7.39,outsideLanes[0]],[s*14.437,outsideLanes[0]],[s*14.437,outsideLanes[1]],
      [s*6.649,outsideLanes[1]],[0,-3.49],[0,3.734],[0,10.54],[0,21.386],
      [s*insideLanes[1],21.386],[s*insideLanes[1],28.78],[s*insideLanes[0],28.78],
      [s*insideLanes[0],21.386],[s*21.986,21.386],[1.57,21.386],[1.57,3.64],[0,-1.436]]
    walk(g,0,-1.436)
    for(const [u,d] of (reverse?route.reverse():route)){
      walk(g,u,d)
      if(d===10.54){
        assert.equal(g.p.y,yBase+yDeck);assert.ok(indoors(g.p))
        assert.ok(insideYishan(g.p))
        assert.equal(g.summon('scooter'),false)
      }
      if(d===3.64)assert.equal(g.p.y,yBase)
    }
    walk(g,0,-8.28)
    assert.ok(!insideYishan(g.p))
  }
})
test('both sheltered bays can be entered and jumped in without snapping up to a landing',()=>{
  for(const sign of [-1,1]){
    const g=new Game(world),p=g.p
    assert.ok(g.travel(yVisit,yVisit.yaw))
    walk(g,0,-8.504)
    walk(g,10.219*sign,-8.504)
    walk(g,10.219*sign,-4.121)
    for(const u of [10.219,14.996]){
      walk(g,u*sign,-4.121)
      assert.ok(indoors(p))
      const ground=groundY(p.x,p.z),roof=world.ceiling(p.x,p.z,ground,ground+5)
      assert.ok(roof-ground>1.81&&roof-ground<4)
      for(let i=0;i<100;i++){
        drive(p,{...neutral(),jump:i===0},1/60,world,()=>{},false,false)
        assert.ok(p.y+1.77<roof&&p.y>=ground-.001)
      }
      assert.equal(p.y,ground)
      assert.ok(p.grounded)
    }
    walk(g,17.262*sign,-4.121)
    assert.ok(!insideYishan(p))
  }
})
test('swing doors open away from the visitor, one floor at a time, and close after passage',()=>{
  for(const floor of [0,yDeck])for(const s of [-1,1]){
    const active=doorSwing(floor),other=doorSwing(yDeck-floor)
    for(let j=0;j<=120;j++){
      const d=(6-j*.1)*s,actor={...yPos(.34,d),y:yBase+floor}
      const angle=active(1/60,actor)
      if(Math.abs(d)<1.4)assert.ok(angle*s>1.56)
      assert.ok(angle*s>=0)
      assert.equal(Math.abs(other(1/60,actor)),0)
    }
    for(let j=0;j<150;j++)active(1/60)
    assert.equal(Math.abs(active(1/60)),0)
  }
})
test('the bikes beside the east flight can be mounted, ridden out and dismounted',()=>{
  for(const bike of yBikes){
    const g=new Game(world),p=g.p
    const pose=yLocal(bike)
    assert.ok(g.travel(yVisit,yVisit.yaw))
    walk(g,0,-8.529)
    walk(g,pose.u,-8.529)
    assert.ok(g.action()?.kind==='car')
    g.toggleRide()
    assert.equal(p.ride?.kind,bike.kind)
    assert.ok(dist(p,bike)<.01)
    for(let j=0;j<60;j++)drive(p,{...neutral(bike.yaw),forward:1},1/60,world,()=>{},false,false)
    assert.ok(yLocal(p).d< -8.5&&!insideYishan(p))
    g.toggleRide()
    assert.equal(p.ride,null)
    assert.ok(!world.hit(p.x,p.z,.29,p.y))
  }
})
test('the planting beds keep the lane open and both pruned tree crowns clear of the glass',()=>{
  for(const tree of yGrove){
    assert.ok(!world.surface(tree.x,tree.z,.57))
    assert.ok(world.hit(tree.x,tree.z,.3)?.tag==='怡膳堂庭树')
  }
  assert.equal(world.trees.filter(t=>t.kind===7).length,2)
  for(const t of yTrees){
    assert.equal(world.hit(t.x,t.z,.3)?.tag,'食堂前香樟')
    for(const lod of [0,1,2]){
      const {trunk,leaves}=treeModel(7,lod,t.eastFork)
      for(const geo of [trunk,leaves]){
        const p=geo.getAttribute('position')
        for(let j=0;j<p.count;j++){
          assert.ok(p.getY(j)>8.77||p.getZ(j)>-1.017,'枝条或叶片伸入雨棚')
          if(geo===leaves)assert.ok(p.getY(j)>6.2,'低枝遮住牌匾')
        }
        geo.dispose()
      }
    }
  }
})
test('the side aisles lead to different rear dining bays without crossing the stairwell',()=>{
  for(const upstairs of [false,true]){
    const g=new Game(world)
    assert.ok(g.travel(yVisit,yVisit.yaw))
    const u=upstairs?18.32:-22.165
    const aisle=upstairs?0:1.57
    const path=[[0,-1.436]]
    if(upstairs)path.push([14.44,outsideLanes[0]],[14.44,outsideLanes[1]],[7.22,outsideLanes[1]],[0,-3.493])
    path.push([0,3.354],[aisle,3.354],[aisle,21.386],[u,21.386],[u,31.46])
    if(upstairs)path.push([u,40.876])
    else path.push([-20.463,31.46],[-20.463,40.876])
    for(const [x,d] of path)walk(g,x,d)
    assert.ok(indoors(g.p))
    assert.equal(g.p.y,yBase+(upstairs?yDeck:0))
    assert.ok(interiorPlan(g.p)?.spots.find(([label,x])=>label==='座'&&x*u>0))
    assert.equal(g.summon('scooter'),false)
    for(const [x,d] of path.reverse())walk(g,x,d)
    assert.ok(Math.abs(g.p.y-yBase)<.04)
  }
})
test('the covered stairs are not a vehicle entrance and rescue returns to Yishan',()=>{
  const g=new Game(world)
  for(const u of [0,7.03,8.21,-8.21]){
    const p=yPos(u,u?outsideLanes[0]:.21)
    assert.equal(!!world.hit(p.x,p.z,.386),u!==7.03)
    assert.equal(world.hit(p.x,p.z,.32),null)
  }
  assert.ok(g.travel(yVisit,yVisit.yaw))
  walk(g,0,3.3)
  const table=yPos(0,5.71)
  assert.equal(world.hit(table.x,table.z,.32)?.tag,'餐桌')
  walk(g,1.57,3.3);walk(g,1.57,7);g.rescue()
  assert.ok(dist(g.p,yVisit)<.12)
})
test('each stall can be reached on its own floor from the public entrance',()=>{
  for(const upper of [false,true]){
    const g=new Game(world)
    assert.ok(g.travel(yVisit,yVisit.yaw))
    walk(g,0,-1.436)
    if(upper){
      walk(g,14.44,outsideLanes[0]);walk(g,14.44,outsideLanes[1])
      walk(g,7.22,outsideLanes[1]);walk(g,0,-3.493)
    }
    walk(g,0,3.357)
    const aisle=upper?0:1.57
    walk(g,aisle,3.357);walk(g,aisle,21.386)
    for(const [i,t] of yStalls.entries()){
      if(!!t.upper!==upper)continue
      walk(g,t.u,21.386);walk(g,t.u,23.275)
      assert.equal(yOrder(g.p),i)
      assert.equal(interiorPlan(g.p)?.height,upper?yDeck:0)
      assert.equal(g.action()?.kind,'buffet')
      assert.match(g.action()!.label,new RegExp(t.name))
      const h=g.hour;g.interact()
      assert.equal(g.hour,(h+.5)%24)
      walk(g,t.u,21.386)
    }
  }
})
test('west portal, life space, serving aisle, stairs and second floor remain connected',()=>{
  const g=new Game(world)
  assert.ok(g.travel(dxy(-12,8.9),dineYaw+Math.PI/2))
  const go=(x:number,z:number)=>walk(g,x,z,true)
  go(4.45,8.9);go(4.45,10.666);go(10.245,10.666)
  assert.equal(g.shop,8)
  assert.ok(g.shopAction(8,1));assert.equal(g.brew,4)
  assert.equal(interiorPlan(g.p)?.height,0)
  go(25.1,10.65);assert.equal(g.action()?.kind,'lunch')
  go(31.55,10.65);go(31.55,15.531);go(44.913,15.531)
  go(44.913,8.966);go(3.177,8.966)
  assert.notEqual(g.action()?.kind,'buffet')
  go(3.177,13.661)
  assert.match(g.action()!.label,/风味明档/)
  go(3.177,4.139)
  assert.match(g.action()!.label,/二楼自选餐/)
  assert.equal(g.shop,-1)
  assert.equal(g.action()?.kind,'buffet')
  assert.equal(interiorPlan(g.p)?.height,LEVEL)
  const when=g.hour;g.interact()
  assert.equal(g.hour,(when+.5)%24)
  g.rescue()
  assert.ok(dist(g.p,PLACES[12])<.25&&!interiorPlan(g.p))
})
test('Maisiwei belongs to canteen two and the upstairs counter offers a meal',()=>{
  const g=new Game(world)
  for(const [q,id] of [['麦斯威',12],['麦思威',12],['二楼自选餐区',12],['怡膳堂',59],['小乐惠',59],['自习室',4]] as const){
    assert.equal(searchPlaces(q,'全部',[],PLACES[0])[0]?.i,id,q)
  }
  g.travel(dxy(26,6),dineYaw)
  assert.ok(g.action()?.kind!=='buffet')
  Object.assign(g.p,buffet,{y:g.p.y+LEVEL})
  const h=g.hour
  assert.equal(g.action()?.kind,'buffet')
  g.interact()
  assert.equal(g.hour,(h+.5)%24)
})
