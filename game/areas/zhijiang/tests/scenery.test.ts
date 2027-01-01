import test from 'node:test'
import assert from 'node:assert/strict'
import {byId,clock,clockDial,clockPlaque,clockTree,dist,ground,lawnBed,lawnSign,obstructsCamera,passable,portal,terrace,track} from '../src/campus'
import {readBookmark} from '../src/journal'
import {subjects} from '../src/photography'
import {clear,route} from '../src/route'
import {ovalPoint,runnerAt,runners} from '../src/track'
import {along,bridgeLength,coaches,coachRoof,coachSpacing,crossing,
  heading,piers,railCycle,shipping,spanLength,trainAt} from '../src/river-route'

test('草坪中轴圆坛两侧均可绕行，步行和骑行能从北侧穿过同怀堂',()=>{
  const {x,z,r,path}=lawnBed
  assert.ok(!passable(x,z)&&!obstructsCamera(x,z))
  assert.ok(!passable(clockTree.x,clockTree.z)&&obstructsCamera(clockTree.x,clockTree.z))
  for(const bike of [true,false]){
    const from=byId('main'),to=byId('clock')
    assert.ok(!clear(from,to,bike))
    const line=route(from,to,bike)
    assert.ok(line.length>2)
    for(let i=1;i<line.length;i++)assert.ok(clear(line[i-1],line[i],bike))
    for(let i=0;i<72;i++){
      const angle=i*Math.PI/36,c=Math.cos(angle),s=Math.sin(angle)
      assert.ok(passable(x+c*path,z+s*path,.57,bike))
      assert.ok(!passable(x+c*r,z+s*r))
    }
    for(const side of [-1,1]){
      const u=clock.x+side*(portal.half-.6)
      assert.ok(clear({x:u,z:119},{x:u,z:135},bike))
      assert.ok(!obstructsCamera(u,clock.z))
      assert.ok(obstructsCamera(clock.x+side*portal.half,clock.z))
    }
  }
})

test('旧草坪、树位和原拱门边缘的个人存点只迁移落脚位置，保留朝向和航拍构图',()=>{
  const pose={yaw:.36,pitch:-.19,view:3 as const,flight:{x:82,z:85,yaw:1.32,pitch:-.84,distance:108}}
  for(const {x,z} of [lawnBed,clockTree,lawnSign,...[-1,1].map(s=>({x:clock.x+s*2.45,z:clock.z}))]){
    const old={x,z,...pose},pin=readBookmark(old)!
    assert.ok(!passable(x,z)&&passable(pin.x,pin.z))
    assert.ok(dist(pin,old)<=lawnBed.path)
    assert.deepEqual({...pin,x,z},old)
    assert.deepEqual(readBookmark(pin),pin)
  }
  const keep={x:clock.x,z:clock.z,...pose}
  assert.deepEqual(readBookmark(keep),keep)
})

test('钟楼复拍靶点仍在草坪侧表心，低沿视线越过门楼和塔座',()=>{
  const eye=byId('clock'),dial=subjects.find(s=>s.id==='clock')!
  assert.equal(dial.x,clock.x)
  assert.equal(dial.z,clock.z-clockDial.offset)
  const rise=dial.y-clockDial.radius-ground(eye.x,eye.z)-1.61
  for(const [offset,height] of [[clock.d/2,17.19],[3.25,19.45]]){
    const at=1.61+rise*(clock.z-offset-eye.z)/(dial.z-eye.z)
    assert.ok(at>height)
  }
  // The print should show all four characters below the clock.
  const target=Math.atan2(clockDial.height-1.61,dial.z-eye.z)
  const base=Math.atan2(clockPlaque.height-clockPlaque.h/2-1.61,clock.z-clock.d/2-clockPlaque.offset-eye.z)
  assert.ok(target-base<dial.fov*Math.PI/360*.94)
})

test('六条跑道逐段贴地，过弯、直道衔接和越过终点时朝向连续',()=>{
  for(let lane=1;lane<=6;lane++){
    assert.deepEqual(ovalPoint(lane,0),ovalPoint(lane,1))
    for(let i=0;i<720;i++){
      const p=ovalPoint(lane,i/720),next=ovalPoint(lane,(i+1)/720)
      assert.ok(passable(p.x,p.z),`lane ${lane} step ${i}`)
      assert.equal(ground(p.x,p.z),ground(track.x,track.z))
      assert.ok(dist(p,next)>.27&&dist(p,next)<.4)
      assert.ok(Math.cos(p.yaw-next.yaw)>.999)
      const movement=(next.x-p.x)*Math.sin(p.yaw)+(next.z-p.z)*Math.cos(p.yaw)
      assert.ok(movement/dist(p,next)>.999)
    }
  }
  assert.equal(new Set(runners.map(p=>p.lane)).size,runners.length)
  for(const runner of runners)for(let i=0;i<149;i++){
    const p=runnerAt(runner,i),q=runnerAt(runner,i+.01)
    assert.ok(Math.abs(dist(p,q)/(.01*runner.speed)-1)<.01)
  }
})

test('望江台铺地平整，扶手挡住正面和两侧，后方仍可进出',()=>{
  const {x,z,w,d}=terrace,spot=byId('river')
  for(let u=x-w/2;u<=x+w/2;u++)for(let v=z-d/2;v<=z+d/2;v++)
    assert.equal(ground(u,v),ground(spot.x,spot.z))
  for(let u=x-w/2;u<=x+w/2;u+=.25)assert.ok(!passable(u,z+d/2))
  for(const s of [-1,1])assert.ok(!passable(x+s*w/2,z+2))
  for(let v=z-d/2;v<z+d/2-.7;v+=.25)assert.ok(passable(x,v))
})

test('十六孔大桥的十五座桥墩与双向航道分开，列车在上下层间连续通过',()=>{
  const {north,south,rail,deck,capWidth,capDepth,column,columnWidth}=crossing
  assert.ok(dist(along(0),north)<1e-6&&dist(along(bridgeLength),south)<1e-6)
  assert.equal(piers.length,15)
  // The mast reaches 5.45 m above the water. Allow 35 cm for heave and pitch.
  assert.ok(-1.93+5.45+.35<rail-.6)
  const halfZ=(capWidth*Math.abs(Math.sin(heading))+capDepth*Math.abs(Math.cos(heading)))/2
  for(const z of shipping){
    // Rubber fenders, roll and 10 cm of margin are included in this envelope.
    for(const p of piers)assert.ok(Math.abs(p.z-z)>halfZ+3.15)
  }
  for(let i=1;i<piers.length;i++)assert.ok(Math.abs(dist(piers[i-1],piers[i])-spanLength)<1e-6)
  assert.ok(coachRoof.y+coachRoof.height/2<deck-.84-rail)
  assert.ok(column-columnWidth/2>Math.max(coachRoof.width,2.969)/2)
  assert.ok(coachSpacing>coachRoof.length)
  for(let j=0;j<2400;j++)for(let i=0;i<coaches;i++){
    const t=j*railCycle/(2400*12),p=trainAt(t,i),q=trainAt(t+.01,i)
    if(p.visible&&q.visible)assert.ok(Math.abs(dist(p,q)-.12)<1e-7)
    if(p.u>=0&&p.u<=bridgeLength)assert.ok(p.visible)
    if(i>0)assert.ok(Math.abs(dist(p,trainAt(t,i-1))-coachSpacing)<1e-7)
  }
})
