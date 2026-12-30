import test from 'node:test'
import assert from 'node:assert/strict'
import {BoxGeometry,Group,Line,Mesh,MeshStandardMaterial,Points,Sprite,Vector3,type Object3D} from 'three'
import {SkyArmor} from '../../../engine/flight/skyArmor'
import {armorReveal} from '../../../engine/flight/armorReveal'

// Include hidden parts so a new set of effects on every activation cannot
// pass simply by hiding the previous set.
function resources(root:Object3D){
  const ids=new Set<string>()
  root.traverse(node=>{
    ids.add(node.uuid)
    if(node instanceof Mesh||node instanceof Line||node instanceof Points||node instanceof Sprite){
      ids.add(node.geometry.uuid)
      for(const material of [node.material].flat())ids.add(material.uuid)
    }
  })
  return ids
}

test('Lingxiao assembles and releases without leaving effects or replacing the flight rig',t=>{
  const armor=new SkyArmor()
  t.after(()=>armor.dispose())
  const {root,right,left,jets}=armor
  let time=0
  function frame(fit:number,flight=0,aim=0,land=0){
    time+=.1
    armor.update(time,fit,flight,flight,aim,.2,land,0)
    root.updateMatrixWorld(true)
    assert.equal(root.visible,fit>0)
    const assembly=root.getObjectByName('Lingxiao assembly')
    assert.ok(assembly)
    assert.equal(assembly.visible,fit>0&&fit<1)
    for(const socket of [right,left,...jets]){
      assert.ok(socket.matrixWorld.elements.every(Number.isFinite))
    }
  }
  frame(0)
  frame(.5)
  frame(1)
  assert.ok(right.getWorldPosition(new Vector3()).x<left.getWorldPosition(new Vector3()).x)
  for(const boot of [jets[0],jets[1]])assert.ok(Math.abs(boot.getWorldPosition(new Vector3()).y)<.04)
  const fitted=resources(root)
  frame(1,1,1)
  frame(1,0,0,1)
  frame(.5)
  frame(0)
  frame(.5)
  frame(1)
  assert.deepEqual(resources(root),fitted)
})

test('armor reveal isolates shared materials, reuses masks and restores the original slots on disposal',t=>{
  const shape=new BoxGeometry(),coat=new MeshStandardMaterial(),trim=new MeshStandardMaterial()
  t.after(()=>{shape.dispose();coat.dispose();trim.dispose()})
  const original=[coat,trim,coat]
  const player=new Mesh(shape,coat),sleeve=new Mesh(shape,original)
  const npc=new Mesh(shape,original)
  const reveal=armorReveal(new Group().add(player,sleeve))
  let released=0
  for(const material of [coat,trim])material.addEventListener('dispose',()=>released++)
  reveal.update(.5,3)
  const masks=sleeve.material
  assert.notEqual(masks,original)
  assert.notEqual(masks[0],coat)
  assert.notEqual(masks[1],trim)
  assert.notEqual(masks[0],masks[1])
  assert.equal(player.material,masks[0])
  assert.equal(masks[0],masks[2])
  assert.equal(npc.material,original)
  assert.deepEqual(npc.material,[coat,trim,coat])
  for(const end of [1,0]){
    reveal.update(end,3)
    assert.equal(player.material,coat)
    assert.equal(sleeve.material,original)
    reveal.update(.5,4)
    assert.equal(player.material,masks[0])
    assert.equal(sleeve.material,masks)
  }
  for(const mask of new Set(masks)){
    const disposed=t.mock.fn()
    mask.addEventListener('dispose',disposed)
    t.after(()=>assert.equal(disposed.mock.callCount(),1))
  }
  reveal.dispose()
  assert.equal(player.material,coat)
  assert.equal(sleeve.material,original)
  assert.equal(released,0)
})
