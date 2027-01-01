import {strict as assert} from 'node:assert'
import {test} from 'node:test'
import {DirectionalLight,Group,PerspectiveCamera,Vector3} from 'three'
import {nearCurtainWall} from '../src/art/core/curtainWall'
import {nearWaterMirror} from '../src/art/core/weather'
import {SX,SZ} from '../src/world/buildings/scienceHall'
import {VisitorView} from '../src/art/people/visitorView'

function setup(){
  const view=new VisitorView(),sun=new DirectionalLight()
  const actor=new Group(),camera=new PerspectiveCamera(60,1,.22,2470)
  camera.position.y=1
  view.candidates.push(actor)
  const visible=()=>{
    try{
      view.begin(camera,sun)
      return actor.visible
    }finally{view.end()}
  }
  return {view,sun,actor,camera,visible}
}

test('a low sun can bring an off-screen pedestrian shadow into frame',()=>{
  const {actor,sun,visible}=setup()
  actor.position.set(6,0,-4)
  sun.position.set(0,1,0)
  assert.equal(visible(),false,'vertical ray parallel to the side plane')
  sun.position.set(-4,1,0)
  assert.equal(visible(),false,'shadow points further away')
  sun.position.set(4,1,0)
  assert.equal(visible(),true,'shadow crosses the road into view')
  sun.position.set(.01,1,0)
  assert.equal(visible(),false,'ray goes below the lens before crossing the side plane')
})

test('a gate camera reversal, lens change and aerial tilt reuse the same actor immediately',()=>{
  const {actor,camera,sun,visible}=setup()
  camera.aspect=844/390
  camera.fov=61.5
  camera.updateProjectionMatrix()
  camera.position.set(1.4,3.75,21.19)
  camera.rotation.x=-.042
  actor.position.set(7.6,2.43,21.1)
  sun.position.set(-.54,.64,.54)
  assert.equal(visible(),false)
  camera.lookAt(7.6,3.43,21.1)
  assert.equal(visible(),true)
  camera.aspect=390/844
  camera.zoom=5
  camera.updateProjectionMatrix()
  assert.equal(visible(),true)
  camera.position.set(7.6,45,21.1)
  camera.rotation.set(-Math.PI/2,0,0)
  assert.equal(visible(),true)
  camera.rotation.set(Math.PI/2,0,0)
  assert.equal(visible(),false)
  assert.equal(actor.visible,true)
})

test('the main view restores mirror actors, and never reveals a hidden or removed actor',()=>{
  const {actor,sun,camera,view}=setup()
  const hidden=new Group(),crowd=new Group()
  hidden.visible=false
  view.candidates.push(hidden)
  crowd.position.z=12
  crowd.add(actor)
  sun.position.set(0,1,0)
  view.begin(camera,sun)
  assert.equal(actor.visible,false)
  view.end()
  assert.equal(actor.visible,true)
  assert.equal(hidden.visible,false)
  view.candidates.length=0
  view.begin(camera,sun)
  assert.equal(actor.visible,true)
  view.end()
})

test('water and science hall mirrors keep their shadow casters before a turn',()=>{
  const eye=new Vector3(1.4,3.75,21.19)
  assert.ok(!nearWaterMirror(eye)&&!nearCurtainWall(eye))
  assert.ok(nearWaterMirror(eye.set(-36.24,6,-586.36)))
  assert.ok(nearWaterMirror(eye.set(1.6,6,-466)))
  assert.ok(nearCurtainWall(eye.set(SX+141,13,SZ-150)))
  assert.ok(!nearCurtainWall(eye.set(SX+142,13,SZ-150)))
})
