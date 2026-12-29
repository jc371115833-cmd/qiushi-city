import assert from 'node:assert/strict'
import test from 'node:test'
import {SIM_STEP} from '../../../engine/timing'
import {byId,dist,ground,obstructsCamera,passable,places} from '../src/campus'
import {findPlaces,themes} from '../src/directory'
import {Game} from '../src/game'
import {assign,assignments,contact,deskStop,interview,nextDesk,photograph,proof,publish,
  reporter,staff,stories,withdraw,type Choice,type Issue} from '../src/gazette'
import {restore} from '../src/journal'
import {clear,route} from '../src/route'

const read=(data:unknown)=>restore(JSON.stringify(data))
const variants:Choice[]=[0,1]

test('报摊与采访点排在旧 29 站之后，三站只在接近桌前时才有互动',()=>{
  assert.deepEqual(places.slice(27).map(p=>p.id),['sweetgum','camphor','press','promptbook','bookcart'])
  const g=new Game(restore(null))
  for(const [i,s] of staff.entries()){
    const p=byId(s.id)
    assert.deepEqual(deskStop(s),{x:p.x,z:p.z})
    assert.equal(places.indexOf(p),i+29)
    assert.deepEqual(findPlaces(s.person,places),[p])
    assert.deepEqual(findPlaces(String(i+30),places),[p])
    assert.equal(passable(s.x,s.z),false)
    assert.equal(obstructsCamera(s.x,s.z),true)
    assert.ok(passable(p.x,p.z,.57,true))
    const human=reporter(s)
    assert.ok(Math.abs(ground(human.x,human.z)-ground(s.x,s.z))<.08)
    assert.equal(passable(human.x,human.z),false)
    g.travel(s.id)
    assert.equal(g.pressDesk,s)
    assert.equal(g.near,p)
    assert.equal(g.nearBike,-1)
    assert.equal(g.nearDoor,undefined)
    assert.ok(Math.cos(g.yaw)*s.face>.99)
    g.riding=0;assert.equal(g.pressDesk,undefined)
    g.riding=-1
    assert.ok(g.jump())
    assert.equal(g.pressDesk,undefined)
    const idle={forward:0,right:0,run:false}
    g.step(SIM_STEP,idle)
    assert.ok(g.lift>0)
    assert.equal(g.pressDesk,undefined)
    for(let tick=0;tick<60&&g.leap.airborne;tick++)g.step(SIM_STEP,idle)
    assert.equal(g.pressDesk,s)
    g.z=s.z-s.face*(s.d/2+.6)
    assert.equal(g.pressDesk,undefined)
    assert.equal(clear(g,p,false),false)
  }
  assert.equal(g.journal.paper,undefined)
})
test('从钟楼步行到报摊再往返两处采访点，走到任务标记消失的位置就能交谈',()=>{
  const g=new Game(restore(null))
  g.travel('clock')
  for(const id of ['press','promptbook','press','bookcart','press']){
    const stop=byId(id)
    g.goal=stop
    const waypoints=route(g,stop)
    assert.ok(waypoints.length>1)
    for(const p of waypoints.slice(1)){
      for(let n=0;g.goal&&dist(g,p)>.002;n++){
        assert.ok(n<600,'无法靠近 '+id)
        g.yaw=Math.atan2(p.x-g.x,g.z-p.z)
        g.step(Math.min(.04,dist(g,p)/3.5),{forward:1,right:0,run:false})
      }
    }
    assert.equal(g.goal,undefined)
    assert.equal(g.pressDesk?.id,id)
    assert.equal(g.nearDoor,undefined)
    assert.equal(g.atCounter,undefined)
    assert.ok(g.journal.visited.includes(id))
  }
})
test('新增摊位只把被占用的旧存点移到桌前，原站号、成就与朝向不变',()=>{
  for(const p of staff){
    const camera={yaw:1.52,pitch:.27,view:2}
    const b=read({anchor:'sweetgum',leaves:['camphor'],bookmark:{x:p.x,z:p.z,...camera}})
    assert.deepEqual(b.bookmark,{...camera,...deskStop(p)})
    assert.equal(b.anchor,'sweetgum')
    assert.deepEqual(b.leaves,['camphor'])
    const safe={x:p.x+2.77,z:p.z,...camera}
    if(passable(safe.x,safe.z))assert.deepEqual(read({bookmark:safe}).bookmark,safe)
    assert.ok(Math.abs(dist(deskStop(p),p)-2.74)<1e-6)
  }
})
test('每期各有两种问答、镜头、版式与标题，只有完成采访和编排才能出版',()=>{
  const theme=themes.find(t=>t.title==='山窗校刊')!
  for(const {id} of assignments)for(const reply of variants)for(const frame of variants)
    for(const layout of variants)for(const title of variants){
      const b=restore(null)
      assert.equal(theme.suggest(b),'press')
      assert.equal(assign(b,id),true)
      assert.equal(assign(b,id),false)
      assert.equal(nextDesk(b),id)
      assert.equal(contact(id).id,id)
      assert.equal(photograph(b,id,frame),false)
      assert.equal(interview(b,'press',reply),false)
      assert.equal(interview(b,id,reply),true)
      assert.equal(proof(b,layout,title),undefined)
      assert.equal(photograph(b,'press',frame),false)
      assert.equal(photograph(b,id,frame),true)
      assert.equal(theme.suggest(b),'press')
      const resumed=read(b),edition=proof(resumed,layout,title)!
      assert.ok(stories[id].answers[reply].headline[title])
      assert.deepEqual(edition,{topic:id,reply,frame,layout,title})
      assert.ok(!publish(resumed,{...edition,frame:frame?0:1}))
      assert.ok(publish(resumed,edition))
      assert.ok(!publish(resumed,edition))
      assert.deepEqual(read(resumed).paper,{issues:[edition]})
    }
})
test('撤稿与重编保留已刊版，改问问题须重选照片，损坏的稿件不能上墙',()=>{
  const first:Issue={topic:'bookcart',reply:0,frame:0,layout:0,title:1}
  const second:Issue={...first,topic:'promptbook'}
  const b=read({paper:{issues:[null,42,first,first,second,{topic:'unknown'}]}})
  assert.equal(nextDesk(b),undefined)
  assert.deepEqual(b.paper?.issues,[first,second])
  assert.ok(assign(b,first.topic))
  assert.ok(interview(b,first.topic,0))
  assert.ok(photograph(b,first.topic,1))
  assert.ok(interview(b,first.topic,1))
  assert.equal(proof(b,1,1),undefined)
  withdraw(b)
  assert.deepEqual(b.paper?.issues,[first,second])
  assert.ok(assign(b,first.topic))
  assert.ok(interview(b,first.topic,1))
  assert.ok(photograph(b,first.topic,0))
  const revised=proof(b,1,0)!
  assert.ok(publish(b,revised))
  assert.deepEqual(read(b).paper?.issues,[second,revised])
  const empty=restore(null)
  for(const paper of [null,'x',[],{issues:'x',draft:'x'},{issues:[{...first,reply:1.2},{...first,layout:'0'},{...first,frame:null},{...first,title:2}]}])
    assert.deepEqual(read({paper}),empty)
  assert.deepEqual(read({paper:{draft:{topic:'bookcart',reply:'a',frame:1}}}).paper,{draft:{topic:'bookcart'},issues:[]})
  assign(empty,'bookcart');withdraw(empty)
  assert.deepEqual(empty,restore(null))
})
