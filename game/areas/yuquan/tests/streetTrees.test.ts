import assert from 'node:assert/strict'
import {test} from 'node:test'
import {streetTree,treeBucket,treeModel} from '../src/art/landscape/trees'
import {highPine} from '../src/world/scenery/gardens'

test('普通路树保留树冠高度、叶片图集分区与远近景预算',()=>{
  for(const kind of [0,1,2]){
    const tile=kind===2?3:kind
    for(const lod of [0,1]){
      const {trunk,leaves}=streetTree(kind,lod),before=treeModel(kind,lod)
      assert.ok(trunk.index!.count+leaves.index!.count<=before.trunk.index!.count+before.leaves.index!.count)
      leaves.computeBoundingBox()
      const {min,max}=leaves.boundingBox!
      assert.ok(min.y>(kind===2?1.65:5)&&max.y>15&&max.y<17)
      const {uv,normal}=leaves.attributes
      for(let i=0;i<uv.count;i++){
        assert.equal(Math.floor(2*uv.getX(i))+2*Math.floor(2*uv.getY(i)),tile)
        assert.ok(normal.getY(i)>0)
      }
      for(const g of [trunk,leaves,before.trunk,before.leaves])g.dispose()
    }
  }
})

test('只替换普通路树近中景，山林、古树、正门中轴与特化树形沿用原分组',()=>{
  const street={kind:0,x:93,z:-316,scale:1,r:.35,rot:0}
  for(const kind of [0,1,2]){
    const tree={...street,kind}
    assert.notEqual(treeBucket(tree,0),kind)
    assert.equal(treeBucket(tree,0),treeBucket(tree,1))
    for(const lod of [2,3])assert.equal(treeBucket(tree,lod),kind)
    assert.equal(treeBucket({...tree,z:-777},0),kind)
    assert.equal(treeBucket({...tree,x:2,z:-38},0),kind)
  }
  for(let kind=3;kind<=highPine;kind++)assert.equal(treeBucket({...street,kind},0),kind)
  const fork={...street,kind:7,eastFork:true}
  assert.notEqual(treeBucket(fork,0),7)
  assert.equal(treeBucket(fork,0),treeBucket(fork,3))
})
