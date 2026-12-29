import test from 'node:test'
import assert from 'node:assert/strict'
import {byId,dist,ground,passable,terrace,track} from '../src/campus'
import {ovalPoint,runnerAt,runners} from '../src/track'
import {along,bridgeLength,coaches,coachRoof,coachSpacing,crossing,
  heading,piers,railCycle,shipping,spanLength,trainAt} from '../src/river-route'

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
