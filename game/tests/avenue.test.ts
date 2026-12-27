import {test} from 'node:test'
import {strict as assert} from 'node:assert'
import {Campus} from '../src/world/campus'
import {type Traffic,spawnPlayer} from '../src/state'
import {addAvenueTraffic,driveAvenue,lightState,bridgeRails,footpathPoles,yugu} from '../src/world/streets/yugu'
import {dist,line} from '../src/math'
const w=new Campus()
test('river has solid rails and a walkable passage through the bollards',()=>{
  for(const [a,b] of bridgeRails)for(let i=0;i<=10;i++)assert.ok(w.hit(...line(a,b,i/10),.08))
  for(const pt of footpathPoles)assert.ok(w.hit(...pt,.05))
  for(let z=1;z<=34;z+=.26)assert.equal(w.hit(301.6-.0557*(z-8.2),z,z<9.35?.646:.873),null)
  for(let u=-2.77;u<=2.77;u+=.1)assert.ok(w.hit(301.683+u,6.69,.873))
})
test('avenue circuits keep moving for four minutes without cutting across buildings or the river',()=>{
  const list:Traffic[]=[],hero=spawnPlayer()
  addAvenueTraffic(list)
  const totals=list.map(()=>0)
  for(let frame=0;frame<7200;frame++)for(const [i,v] of list.entries()){
    v.clock+=1/30;driveAvenue(v,hero,list,1/30)
    totals[i]+=v.speed/30
    if(frame%12)continue
    assert.equal(w.hit(v.x,v.z,.953),null)
    for(let k=0;k<i;k++)assert.ok(dist(v,list[k])>1.96)
  }
  assert.ok(Math.min(...totals)>1620)
})
test('at Xiaoqiao, motorists queue before the crossing, then give way to pedestrians',()=>{
  const list:Traffic[]=[],hero=spawnPlayer()
  addAvenueTraffic(list)
  const car=list[1],cross=300.09
  car.x=285;car.z=yugu(285,1.81);car.yaw=Math.PI/2
  car.leg=car.route.findIndex(v=>v.x>290)
  const advance=(start:number,n:number)=>{
    for(let i=0;i<n*60;i++){
      car.clock=start+i/60
      driveAvenue(car,hero,[car],1/60)
    }
  }
  assert.equal(lightState(12,6.73),2)
  advance(12,5)
  assert.ok(car.speed<.2&&car.x<cross-6.9&&car.x>cross-8)
  hero.x=cross;hero.z=yugu(cross,1.92)
  advance(20,4)
  assert.ok(car.x<cross-4&&car.x>cross-5)
  hero.z+=6.77
  advance(24,4)
  assert.ok(car.x>cross+10)
})
