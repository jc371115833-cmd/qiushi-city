import {test} from 'node:test'
import {strict as assert} from 'node:assert'
import {Vector3} from 'three'
import {treeModel} from '../src/art/landscape/trees'
import {Game} from '../src/game'
import {neutral} from '../src/state'
import {Campus} from '../src/world/campus'
import {padY} from '../src/world/grades'
import {PLACES,PINS} from '../src/world/places'
import {ancientCamphors,camphorProfile,boundaryStone as tablet,gateCamphors,incline,tabletLength,tabletTop} from '../src/world/scenery/gardens'

const world=new Campus()

test('the five collision slices rise with the sloping tablet, leaving open air above it',()=>{
  const {x,z}=tablet,y=padY(x,z)
  assert.equal(PINS[48],tablet)
  let previous=y
  for(let i=0;i<5;i++){
    const px=x+(i-2)*tabletLength*Math.sin(incline)/5
    const top=world.roof(px,z,y+2)
    assert.ok(top>previous+.15)
    assert.equal(world.hit(px,z,.012,top-.002)?.tag,tablet.name)
    assert.equal(world.hit(px,z,.012,top+.001),null)
    previous=top
  }
  assert.ok(Math.abs(previous-y-tabletTop)<1e-5)
  assert.ok(tabletTop<1.2)
  const visit=PLACES[48]
  assert.ok(world.surface(visit.x,visit.z))
  for(let i=0;i<90;i++){
    const t=i/100,px=visit.x+(x-visit.x)*t,pz=visit.z+(z-visit.z)*t
    assert.ok(!world.hit(px,pz,.128,padY(px,pz)+1.276))
  }
})

test('the avenue remains walkable between the garden lamps and the car lane',()=>{
  const game=new Game(world)
  game.travel({x:26.743,z:-62},Math.PI,true)
  const walk={...neutral(Math.PI),forward:1}
  for(let i=0;i<720;i++){
    game.tick(1/60,walk)
    assert.ok(game.p.grounded)
    assert.ok(Math.abs(game.p.x-26.743)<.02)
  }
  assert.ok(game.p.z> -4.8)
  for(const {x,z} of gateCamphors){
    assert.equal(world.hit(x,z,.1)?.tag,'香樟')
    assert.equal(world.surface(x,z),false)
  }
})

test('listed camphors use the recorded trunk radius, crown spread and height at each mesh detail',()=>{
  for(const a of ancientCamphors){
    const tree=world.trees.find(t=>t.x===a.x&&t.z===a.z)
    assert.ok(tree&&camphorProfile(tree.kind)===a)
    assert.equal(tree.r*2,a.diameter)
    assert.equal(tree.height,a.height)
    assert.equal(world.hit(tree.x,tree.z,.1)?.tag,'古樟')
    assert.ok(!world.hit(tree.x+tree.r+.15,tree.z,.1))
    for(const level of [0,1,2]){
      const {trunk,leaves}=treeModel(tree.kind,level)
      leaves.computeBoundingBox()
      const bounds=leaves.boundingBox!,size=bounds.getSize(new Vector3())
      assert.ok(Math.abs((size.x+size.z)*.5*tree.scale-a.spread)<.03)
      assert.ok(Math.abs(bounds.max.y*tree.height/20-a.height)<.03)
      for(const mesh of [trunk,leaves]){
        for(const attr of Object.values(mesh.attributes))assert.ok(attr.array.every(Number.isFinite))
        if(a.wall){
          const p=mesh.getAttribute('position')
          for(let i=0;i<p.count;i++)if(p.getY(i)*tree.height/20<a.wall.top)
            assert.ok(p.getZ(i)*tree.scale>=.21-a.wall.distance,`${a.id} LOD ${level} intrudes into the red house`)
        }
        mesh.dispose()
      }
    }
  }
})
