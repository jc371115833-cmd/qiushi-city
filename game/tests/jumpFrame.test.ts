import assert from 'node:assert/strict'
import test from 'node:test'
import {Group, PerspectiveCamera} from 'three'
import {createJumpFrame} from '../ui/roaming/jumpFrame.js'

test('roaming jump renders between ticks without displacing shadow, camera or saved position',()=>{
  const root=new Group(),contact=new Group(),camera=new PerspectiveCamera()
  const leap={airborne:true,lift:.5}
  const frame=createJumpFrame({root,contact},leap,camera)
  frame.capture()
  root.position.x=.1
  camera.position.set(.1,.1,0)
  leap.lift=.7
  frame.draw(.25,()=>{
    assert.equal(root.position.x,.025)
    assert.equal(camera.position.y,.025)
    assert.ok(Math.abs(root.position.y+leap.lift-.55)<1e-6)
    assert.equal(root.position.y+contact.position.y,0)
  })
  assert.deepEqual(root.position.toArray(),[.1,0,0])
  assert.deepEqual(camera.position.toArray(),[.1,.1,0])
  assert.equal(contact.position.y,0)
  frame.reset()
  assert.equal(frame.active,false)
})
