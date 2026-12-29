import assert from 'node:assert/strict'
import test from 'node:test'
import {byId,dist,obstructsCamera,passable,places,trees} from '../src/campus'
import {findPlaces,themes} from '../src/directory'
import {Game} from '../src/game'
import {grove,leafRecords,nearbyTree,treeFraming} from '../src/grove'
import {restore} from '../src/journal'
import {clear} from '../src/route'

test('新增两棵古树保持旧站号，导览点朝向树牌，树干参与行走与相机碰撞',()=>{
  assert.equal(places[26].id,'gallery')
  assert.deepEqual(places.slice(27,29).map(t=>t.id),grove.map(t=>t.id))
  for(const t of grove){
    const stop=byId(t.id)
    assert.equal(nearbyTree(stop),t)
    assert.ok(!trees.some(p=>dist(p,t)<.3))
    assert.equal(obstructsCamera(t.x,t.z),true)
    assert.equal(passable(t.x,t.z),false)
    assert.equal(passable(t.x,t.z,.57,true),false)
    const ahead={x:t.x-2*Math.sin(stop.view),z:t.z+2*Math.cos(stop.view)}
    assert.equal(nearbyTree(ahead),t)
    assert.ok(clear(stop,ahead))
    assert.ok(Math.abs(stop.x+dist(stop,t)*Math.sin(stop.view)-t.x)<1e-6)
    const player=new Game(restore(null))
    player.travel(t.id)
    assert.equal(player.near,stop)
    Object.assign(player,ahead)
    assert.equal(player.near,stop)
    for(const key of [t.latin,t.species,t.site])assert.deepEqual(findPlaces(key,places),[stop])
  }
})
test('只认两张叶拓，下一站随进度改变，不写入新游戏和旧档的空字段',()=>{
  const tour=themes.find(t=>t.title==='古树寻访')!
  assert.deepEqual(findPlaces('叶脉',places).map(p=>p.id),tour.stops)
  assert.deepEqual(leafRecords('camphor'),[])
  assert.deepEqual(leafRecords(['camphor',null,0,'bad','camphor']),['camphor'])
  const old=restore('{"anchor":"clock","visited":["clock","gallery"],"next":1}')
  assert.equal(old.leaves,undefined)
  assert.equal(tour.suggest(old),'sweetgum')
  assert.equal(tour.suggest({...old,leaves:['sweetgum']}),'camphor')
  assert.equal(tour.suggest({...old,leaves:['camphor','sweetgum']}),undefined)
  assert.deepEqual(old.visited,['clock','gallery'])
})
test('靠近观察点才平滑让出树牌，面向背后时恢复居中取景',()=>{
  for(const t of grove){
    const p=byId(t.id)
    assert.equal(treeFraming(p,p.view),1)
    assert.equal(treeFraming(p,p.view+Math.PI),0)
    assert.equal(treeFraming({x:p.x-6,z:p.z},p.view),0)
    let previous=1
    for(let step=1;step<=60;step++){
      const w=treeFraming({x:p.x-step*.1*Math.sin(p.view),z:p.z+step*.1*Math.cos(p.view)},p.view)
      assert.ok(w>=0&&w<=previous&&previous-w<.03)
      previous=w
    }
    for(const aspect of [.46,1.66]){
      const side=Math.min(1.46,2.3*aspect)/4.5
      for(let d=.15;d<4.5;d+=.15){
        const x=p.x+d*(side*Math.cos(p.view)-Math.sin(p.view))
        const z=p.z+d*(side*Math.sin(p.view)+Math.cos(p.view))
        assert.ok(!obstructsCamera(x,z))
      }
    }
  }
})

test('旧档树旁的存点只移出新树干，保留朝向视角并可安全返回',()=>{
  for(const t of grove){
    const bookmark={x:t.x+.7,z:t.z,yaw:1.7,pitch:.34,view:3}
    const game=new Game(restore(JSON.stringify({bookmark})))
    assert.ok(game.recall())
    assert.ok(passable(game.x,game.z))
    assert.ok(dist(game,bookmark)<.8)
    assert.deepEqual([game.view,game.pitch,game.yaw],[3,.34,1.7])
    const clearSpot={...bookmark,x:t.stop.x,z:t.stop.z}
    assert.deepEqual(restore(JSON.stringify({bookmark:clearSpot})).bookmark,clearSpot)
    assert.equal(restore(JSON.stringify({bookmark:{...bookmark,x:t.x}})).bookmark,undefined)
  }
})
