import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Vector3,type InstancedBufferGeometry,type Mesh} from 'three'
import {Campus} from '../src/world/campus'
import {groundY} from '../src/world/relief'
import {GroundCover} from '../src/art/landscape/groundcover'

const w=new Campus()
test('grass and fallen leaves test the local ground on slopes and inside elevated building pads',()=>{
  const cover=new GroundCover(w)
  for(const [x,z] of [[-203,-78],[1,-15],[174,-455],[-172,-222],[465,-263],[0,-472]]){
    cover.update(new Vector3(x,groundY(x,z)+1.641,z),1,'high',true)
    for(const mesh of cover.root.children){
      const geo=(mesh as Mesh<InstancedBufferGeometry>).geometry
      const a=geo.getAttribute('scatter')
      assert.ok(geo.instanceCount>0)
      for(let j=0;j<geo.instanceCount;j++){
        const u=a.getX(j),d=a.getZ(j),y=groundY(u,d)
        assert.ok(!w.hit(u,d,.032,y,.092,false),mesh.name+' through obstacle '+[u,d])
        assert.ok(Math.abs(a.getY(j)-y)<.098)
      }
    }
  }
})

test('returning after a cache eviction reproduces the same autumn ground cover',()=>{
  const cover=new GroundCover(w)
  function at(x:number,z:number){
    cover.update(new Vector3(x,groundY(x,z)+1.6,z),2,'high',true)
    return cover.root.children.map(mesh=>{
      const geo=(mesh as Mesh<InstancedBufferGeometry>).geometry
      return geo.getAttribute('scatter').array.slice(0,geo.instanceCount*7)
    })
  }
  const first=at(-203,-78)
  at(1,-18);at(0,-450);at(316,-244)
  assert.deepEqual(at(-203,-78),first)
})
