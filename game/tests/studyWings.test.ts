import assert from 'node:assert/strict'
import test from 'node:test'
import {Game} from '../areas/yuquan/src/game'
import {dist,heading} from '../areas/yuquan/src/math'
import {neutral} from '../areas/yuquan/src/state'
import {drive} from '../areas/yuquan/src/simulation/motion'
import {airspace} from '../areas/yuquan/src/activities/flight/airspace'
import {Campus} from '../areas/yuquan/src/world/campus'
import {PLACES} from '../areas/yuquan/src/world/places'
import {studyPlace} from '../areas/yuquan/src/world/buildings/studyDesks'
import {insideStudy,studyFloor,studyHalls,studyLocal,studyPoint} from '../areas/yuquan/src/world/buildings/studyHalls'
import {studyWings,wingFurniture} from '../areas/yuquan/src/world/buildings/studyWings'

const world=new Campus()
for(const h of studyHalls){
  test('hall '+h.no+' glide landings follow the roof ridge, slopes and lower terraces',()=>{
    const [x,z]=[[50.72,-181.4],[-55.65,-182.2],[66.98,-338.6],[-71.06,-337.88]][h.no-1]
    const height=(x:number,z:number)=>{
      const y=world.roof(x,z,900)
      assert.ok(airspace(world).floor(x,z)>y+1.15)
      assert.equal(insideStudy({x,y,z}),undefined)
      assert.equal(world.hit(x,z,.32,y),null)
      return y-h.datum
    }
    const peak=height(x,z)
    assert.ok(Math.abs(peak-(h.no<=2?24.24:25.41))<.002)
    for(const s of [-1,1])assert.ok(peak>height(x+3*s,z)&&height(x+3*s,z)>height(x+7*s,z))
    if(h.no<=2){
      assert.ok(Math.abs(height(x,z+32)-13.87)<.002)
    }else{
      const wing=studyPoint(h,h.no===3?55:-55,8),lounge=studyPoint(h,0,28)
      for(const p of [wing,lounge])assert.ok(Math.abs(height(p.x,p.z)-15.34)<.002)
    }
  })

  test('hall '+h.no+' continuous trip from outside to both corridor ends and every new room on all four floors',()=>{
    const game=new Game(world),p=game.p,start=PLACES[studyPlace[h.no]]
    assert.ok(game.travel(start,start.yaw))
    function walk(u:number,d:number,f:number){
      const target=studyPoint(h,u,d),limit=Math.ceil((dist(p,target)/4+2)*60)
      for(let i=0;i<limit&&dist(p,target)>.075;i++){
        const y=p.y
        drive(p,{...neutral(heading(p,target)),forward:Math.min(1,dist(p,target)*.96),fast:true},1/60,world,()=>{},false,false)
        if(!p.grounded||Math.abs(y-p.y)>.2)assert.fail('Discontinuous floor '+JSON.stringify({f,at:studyLocal(h,p),y,next:p.y}))
      }
      for(let i=0;i<12;i++)drive(p,neutral(),1/60,world,()=>{},false,false)
      if(dist(p,target)>.16)assert.fail('Blocked '+JSON.stringify({f,u,d,at:studyLocal(h,p),y:p.y-h.datum}))
      assert.equal(insideStudy(p),f?h:undefined)
      if(f){
        assert.equal(studyFloor(h,p),f)
        assert.ok(Math.abs(p.y-h.datum-h.levels[f-1])<.003)
      }
    }
    const front=2.45,back=13
    walk(0,front,1)
    for(const f of [1,2,3,4]){
      const corridor=h.no===3&&f===2?3.38:front
      if(f%2===0){
        walk(-3.53,back,f)
        walk(-3.53,corridor,f)
      }
      const rooms=studyWings(h.no,f)
      assert.equal(rooms.length,h.no<=2?4:6)
      walk(h.left+.65,corridor,f)
      for(const room of rooms.slice().sort((a,b)=>a.u-b.u)){
        walk(room.u,corridor,f)
        walk(room.u,13.68,f)
        walk(room.u,corridor,f)
      }
      walk(h.right-.65,corridor,f)
      walk(3.53,corridor,f)
      walk(3.53,back,f)
      if(h.no>=3){
        walk(0,back,f)
        walk(0,32.38,f)
        walk(0,back,f)
      }
      if(f%2){
        walk(3.53,back,f)
        walk(3.53,front,f)
      }
      const s=h.flights[f-1]
      if(s){
        walk(s.u,s.from<s.to?front:back,f)
        walk(s.u,s.from<s.to?back:front,s.top)
      }
    }
    for(const s of h.flights.slice().reverse()){
      walk(s.u,s.from<s.to?back:front,s.top)
      walk(s.u,s.from<s.to?front:back,s.bottom)
    }
    walk(0,front,1)
    walk(0,-6,0)
  })

  test('hall '+h.no+' wing boundaries, furniture, door clearance and ceilings match the plan',()=>{
    const [left,right,rear]=[
      [-22.45,22.45,14.55],[-23.45,23.45,14.55],[-7.45,61.45,33],[-61.45,7.45,33]
    ][h.no-1]
    assert.deepEqual([h.left,h.right,h.rear],[left,right,rear])
    for(const [i,floor] of h.levels.entries()){
      const y=h.datum+floor
      const hit=(u:number,d:number)=>{
        const {x,z}=studyPoint(h,u,d)
        return world.hit(x,z,.32,y)
      }
      const inside=(u:number,d:number)=>insideStudy({...studyPoint(h,u,d),y})
      const clear=(u:number,d:number,height:number)=>{
        assert.equal(hit(u,d),null)
        const {x,z}=studyPoint(h,u,d)
        assert.ok(Math.abs(world.ceiling(x,z,y+1.77,y+5)-y-height)<.002)
      }
      for(const end of [left,right]){
        assert.ok(hit(end,2))
        const sign=Math.sign(end)
        for(const d of [.5,2,14.55])assert.equal(inside(end,d),h)
        assert.equal(inside(end-.1*sign,2),h)
        assert.equal(inside(end+.1*sign,2),undefined)
        if(Math.abs(end)>7.45)for(const d of [1,1.25,1.5,2,2.5,3]){
          const {x,z}=studyPoint(h,sign*7.45,d)
          assert.ok(Math.abs(world.roof(x,z,y)-y)<.002)
        }
      }
      const ceiling=(h.levels[i+1]??h.top)-floor-.2
      for(const {u,w} of studyWings(h.no,i+1)){
        assert.equal(inside(u,.3),undefined)
        assert.ok(hit(u,.5))
        clear(u,3.8,2.48)
        for(const sign of [-1,1]){
          assert.ok(hit(u+sign,3.8))
          assert.ok(hit(u+sign*w/2,8))
        }
        clear(u,13.68,ceiling)
        assert.ok(hit(u,14.55))
        assert.equal(inside(u,15),undefined)
      }
      if(h.no>=3){
        clear(0,14.55,2.48)
        clear(0,32.38,ceiling)
        for(const u of [-7.45,7.45])assert.ok(hit(u,25))
        assert.equal(inside(-8,25),undefined)
        assert.equal(inside(0,33.1),undefined)
      }
      for(const {u,d} of wingFurniture(h.no,i+1))assert.equal(hit(u,d)?.tag,'教学楼桌椅')
    }
  })
}
