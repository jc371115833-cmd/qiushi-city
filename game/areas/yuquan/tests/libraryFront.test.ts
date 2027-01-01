import test from 'node:test'
import assert from 'node:assert/strict'
import {Geo} from '../src/art/core/mesh'
import {libraryFace,lobbyBays,plateGeometry} from '../src/art/library/libraryFront'

test('the three name tablets align with window centres and the floor guide clears both door leaves',()=>{
  const supports=new Geo(),panels=plateGeometry(supports)
  assert.equal(panels.idx.length/3,8)
  assert.equal(supports.idx.length/3,48)
  assert.ok(panels.uv.every(n=>n>0&&n<1))
  const face=libraryFace
  for(let i=0;i<3;i++){
    const [x,,z]=panels.pos.subarray(12*i)
    const [r,,s]=panels.pos.subarray(12*i+3)
    const along=((x+r)*.5-face.start[0])*face.bx+((z+s)*.5-face.start[1])*face.bz
    const offset=(along/face.len-.5)*lobbyBays
    assert.ok(Math.abs(offset-2*(i-1))<.001)
    assert.ok(Math.abs((along/face.len*lobbyBays)%1-.5)<.001)
    assert.ok(panels.norm[12*i+2]>.99)
  }
  const guide=panels.pos.subarray(36)
  const slideExtent=1.499+2.921+1.5
  assert.ok(guide[0]-2>slideExtent)
  assert.ok(guide[3]-2<9)
  assert.ok(guide[1]>.76&&guide[7]<3.58)
})
