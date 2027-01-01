import test from 'node:test'
import assert from 'node:assert/strict'
import {animeTemplate,guestTemplate,hazumiTemplate,naturalTemplate,preset,profileKey} from '../platform/identity'
import {openProfile} from '../gameplay/profile'
import {campusOutfit,editHistory,oldOutfits,wearable} from '../ui/avatar/wardrobeDraft'

function wardrobe(slots:Record<string,unknown>={}){
  const data=new Map(Object.entries(slots).map(([k,v])=>[k,JSON.stringify(v)]))
  return (area='yuquan')=>openProfile(area,key=>data.get(key)??null,(key,v)=>{data.set(key,v);return true})
}

test('choosing a swatch applies it immediately, including look zero, without mutating the sculpt',()=>{
  const open=wardrobe(),home=open()
  const student={...animeTemplate(1),nose:38,name:'阿晴'}
  const next=campusOutfit(home.state,student,0)!
  assert.equal(next.portrait.uniform,true)
  assert.equal(student.uniform,undefined)
  assert.equal(next.selected,true)
  assert.equal(home.sculpt(next.portrait,next.look,home.state),'ok')
  const away=open('haining')
  assert.equal(away.look,0)
  assert.equal(away.portrait?.name,'阿晴')
  assert.equal(away.portrait?.nose,38)
  assert.equal(away.portrait?.uniform,true)
  assert.equal(campusOutfit(home.state,naturalTemplate(0),2)?.portrait.uniform,true)
  assert.equal(campusOutfit(home.state,preset(0),3)?.portrait.uniform,undefined)
})

test('fixed outfits and graduation locks cannot be bypassed with a swatch or a stale preset',()=>{
  const home=wardrobe()()
  for(const item of [guestTemplate(0),guestTemplate(14),hazumiTemplate()]){
    assert.equal(campusOutfit(home.state,item,3),undefined)
  }
  for(const index of [-1,NaN,10,11])assert.equal(campusOutfit(home.state,preset(),index),undefined)
  assert.deepEqual(oldOutfits({...home.state,presets:{
    yuquan:{look:'graduation',face:'qinglang'},xixi:{look:'qinghai',face:'missing'},
    'bad-key"':{look:'songfeng',face:'zhixia'},
  }}),[])
  const unlocked=wardrobe({'yuquan.v1.journal':{outfit:7,jobs:{finale:{time:200,best:194}}}})()
  assert.equal(wearable(unlocked.state,10),true)
  assert.equal(oldOutfits(unlocked.state)[0].look,10)
})

test('old campus outfits stay selectable after switching campuses and preserve an inactive sculpt',()=>{
  const open=wardrobe({
    [profileKey]:{...preset(3),nose:42,name:'晓晴'},
    'yuquan.v1.journal':{outfit:0},'xixi.explorer.3':{look:1,face:1},
  })
  const home=open()
  assert.equal(home.needsChoice,true)
  const list=oldOutfits(home.state)
  assert.deepEqual(list.map(o=>[o.area,o.look,o.portrait.base]),[['yuquan',3,0],['xixi',1,1]])
  assert.equal(home.needsChoice,true)
  const old=list[1]
  assert.equal(home.sculpt(old.portrait,old.look,home.state),'ok')
  const away=open('zhoushan')
  assert.equal(away.look,1)
  assert.equal(away.face,1)
  assert.equal(away.state.portrait?.nose,42)
  assert.equal(oldOutfits(away.state).length,2)
  const classic=oldOutfits({...away.state,portrait:guestTemplate(0)})[0].portrait
  assert.equal(classic.original,true)
  assert.equal(classic.guest,undefined)
})

test('undo restores the previous colour, explicit choice, name and sculpt after a workshop try-on',()=>{
  const draft={portrait:{...animeTemplate(1),name:'同学',nose:18},look:3,selected:false}
  const history=editHistory(draft)
  const colour=campusOutfit(wardrobe()().state,draft.portrait,0)!
  history.finish(colour)
  history.finish({...colour,portrait:guestTemplate(8)})
  history.replace({...colour,portrait:guestTemplate(13)})
  assert.deepEqual(history.step(-1),colour)
  assert.equal(history.step(1)?.portrait.guest,13)
  history.step(-1)
  const initial=history.step(-1)!
  assert.deepEqual(initial,draft)
  assert.equal(history.canUndo,false)
  initial.portrait.name='编辑'
  history.finish(initial)
  assert.equal(history.canRedo,false)
  assert.deepEqual(history.step(-1),draft)
  assert.equal(history.step(-1),undefined)
})
