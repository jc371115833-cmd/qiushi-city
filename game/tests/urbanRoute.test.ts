import {test} from 'node:test'
import assert from 'node:assert/strict'
import {outside,vehiclePassages} from '../src/navigation/driving'
import {Campus} from '../src/world/campus'
import {PLACES,LIMIT} from '../src/world/places'
import {type V2,dist,vec,inPoly,lerp} from '../src/math'
import {enclosure,blocksLine} from '../src/world/streets/perimeter'
import {Navigator} from '../src/navigation/navigation'

const w=new Campus(),nav=new Navigator(w)
function verify(a:V2,b:V2){
  assert.ok(!blocksLine(a,b))
  const n=Math.ceil(dist(a,b)/.29)
  for(let i=0;i<=n;i++){
    const x=lerp(a.x,b.x,i/n),z=lerp(a.z,b.z,i/n)
    assert.ok(x>LIMIT.left&&x<LIMIT.right&&z>LIMIT.back&&z<LIMIT.front)
    assert.equal(w.hit(x,z,1.274),null,[x,z].join(' '))
  }
}
test('motor routes keep bumper clearance past the walls, public bridges, traffic lights and trees',()=>{
  for(const lane of [outside.map(vec),...vehiclePassages.map(p=>[...p.lane,p.end.q])]){
    for(let i=1;i<lane.length;i++)verify(lane[i-1],lane[i])
  }
})
test('directions from Qingzhiwu and the west entrance follow roads beyond the fence to Yugu',()=>{
  for(const id of [15,36,86])for(const reverse of [true,false]){
    const [a,b]=reverse?[PLACES[16],PLACES[id]]:[PLACES[id],PLACES[16]]
    const r=nav.path(a,b,false)
    assert.ok(r.some(p=>p.x< -465&&p.z< -267))
    assert.ok(r.some(p=>p.z>50))
    let changes=0
    for(let i=1;i<r.length;i++){
      const p=r[i-1],q=r[i]
      assert.ok(!blocksLine(p,q))
      if(inPoly(p.x,p.z,enclosure)!==inPoly(q.x,q.z,enclosure)){
        changes++
        assert.ok(Math.abs(q.x+21)<3)
      }
    }
    assert.equal(changes,1)
    assert.ok(dist(r.at(-1)!,b)<.1)
  }
})
