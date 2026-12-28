import test from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera,Vector3} from 'three'
import {SwimMeet,heatNames} from '../src/activities/sports/swim'
import {SwimTeam} from '../src/art/sports/swimTeam'
import {swimmer,swimMaterial} from '../src/art/sports/swimmer'
import {poseSwimmer,racePose} from '../src/art/sports/swimPose'
import {swimShot} from '../src/client/swimCamera'
import {padY} from '../src/world/grades'
import {arch,waterY,blockEdge} from '../src/world/sports/swimming'
import {neutral} from '../src/state'

test('the three skinned swimmers clear the blocks, walls, lane lines and shallow floor',()=>{
  const actor=swimmer(0,swimMaterial({value:0}))
  const {mesh}=actor,v=new Vector3()
  for(const heat of heatNames){
    const r=new SwimMeet(heat,()=>{})
    const sample=(id:number)=>{
      const p=racePose(r,id)
      mesh.position.z=p.hipZ
      poseSwimmer(actor,p)
      mesh.updateMatrixWorld(true)
      mesh.skeleton.update()
      let maxX=0,minY=Infinity,maxZ=-Infinity,minZ=Infinity,blockY=Infinity
      for(let i=0;i<mesh.geometry.attributes.position.count;i++){
        mesh.getVertexPosition(i,v).applyMatrix4(mesh.matrixWorld)
        maxX=Math.max(Math.abs(v.x),maxX);minY=Math.min(minY,v.y)
        maxZ=Math.max(v.z,maxZ);minZ=Math.min(v.z,minZ)
        if(v.z<.15)blockY=Math.min(blockY,v.y)
      }
      assert.ok(maxX<r.pool.half/r.pool.lanes)
      assert.ok(minY> -1.12)
      assert.ok(maxZ<r.pool.length+.004)
      if(heat==='sprint'){
        assert.ok(minZ>r.pool.length-blockEdge-.354)
        assert.ok(blockY>.825-waterY-.004)
      }else assert.ok(minZ>=0)
      if(p.touch===1)assert.ok(maxZ>r.pool.length-.015)
      return p
    }
    sample(0);r.start()
    while(r.countdown>.01)r.step(1/60,neutral())
    const last=[0,1,2].map(id=>sample(id))
    for(let i=0;i<60*46&&!r.end;i++){
      r.step(1/60,neutral())
      for(let id=0;id<3;id++){
        const p=racePose(r,id)
        assert.ok(p.hipZ>=last[id].hipZ-.0001)
        if(i<90&&i%5===0||p.touch>0&&p.touch<1&&i%7===0||p.touch===1&&last[id].touch<1)sample(id)
        last[id]=p
      }
    }
    assert.ok(last.slice(1).every(p=>p.touch===1))
  }
})

test('camera, lane and the skinned model share the pool transform even under the short roof',()=>{
  const team=new SwimTeam(),camera=new PerspectiveCamera(),pos=new Vector3()
  for(const heat of heatNames){
    const r=new SwimMeet(heat,()=>{}),pool=r.pool
    const y=padY(pool.x,pool.z)+waterY
    r.start()
    for(let i=0;i<60*42&&!r.end;i++){
      r.step(1/60,{...neutral(),brake:true})
      if(i%30!==0&&!r.end)continue
      team.update(r,r.elapsed)
      team.root.updateMatrixWorld(true)
      team.root.children[0].getWorldPosition(pos)
      const f=pool.toLocal(pos.x,pos.z)
      assert.ok(Math.abs(f.d-pool.lane(3))<.00001)
      assert.ok(Math.abs(pos.y-y)<.00001)
      for(const ratio of [.46,1.69,2.16])for(const side of [false,true]){
        camera.aspect=ratio;r.sideView=side;swimShot(camera,r)
        const {x,z}=camera.position,q=pool.toLocal(x,z)
        assert.ok(camera.position.y>y)
        if(heat==='practice'){
          assert.ok(q.u<27.05)
          assert.ok(camera.position.y<y+arch(q.d)-.3)
        }
        const centre=pos.clone().project(camera)
        assert.ok(Math.abs(centre.x)<1&&Math.abs(centre.y)<1&&centre.z<1)
      }
    }
    assert.ok(r.finished)
  }
  team.update(null,0)
  assert.ok(!team.root.visible)
})
