import {test} from 'node:test'
import assert from 'node:assert/strict'
import {newLife,restoreLife,chapter,respond,choosePlan,grade,acceptPhoto,countSteps,quiz} from '../src/activities/campusLife'
import {destinations} from '../src/entrance/directory'

test('一封来信的两次选择决定地点和四种结局，重复结局不能刷分',()=>{
  const l=newLife()
  let total=0
  for(const iteration of [0,1])for(const first of [0,1])for(const second of [0,1]){
    choosePlan(l,'letter')
    assert.equal(chapter(l)?.place,0)
    assert.equal(respond(l,first),0)
    assert.equal(chapter(l)?.place,first?9:4)
    const bookmark=restoreLife(JSON.parse(JSON.stringify(l)))
    assert.equal(bookmark.letter,l.letter)
    assert.equal(respond(l,0),0)
    assert.equal(chapter(l)?.name,'林小满')
    const points=respond(l,second)
    assert.equal(points,iteration?0:120)
    total+=points
    assert.equal(chapter(l),null)
    assert.equal(respond(l,0),0)
  }
  assert.equal(l.endings.length,4)
  assert.equal(total,480)
})

test('课堂中途切走和重进保留答案，重考后取最高成绩',()=>{
  const fresh=newLife()
  choosePlan(fresh,'day')
  respond(fresh,0)
  respond(fresh,1)
  choosePlan(fresh,'letter')
  respond(fresh,1)
  const l=restoreLife(fresh)
  choosePlan(l,'day')
  assert.deepEqual(l.answers,[1])
  respond(l,2);respond(l,0)
  assert.equal(grade(l),1)
  assert.equal(l.day,'result')
  respond(l,1)
  assert.equal(l.day,'lesson')
  assert.deepEqual(l.answers,[])
  respond(l,0)
  for(const q of quiz)respond(l,q.correct)
  assert.equal(grade(l),3)
  assert.equal(l.best,3)
  assert.equal(l.letter,'theatre')
})

test('社团只接受指定照片或实际步行，快速移动和暂停都不能替代，宿舍只发一次奖励',()=>{
  const l=newLife()
  for(const choice of [0,1,0]){
    choosePlan(l,'day')
    respond(l,0)
    for(const q of quiz)respond(l,q.correct)
    respond(l,0);respond(l,choice)
    if(choice===0){
      assert.equal(acceptPhoto(l,-1),false)
      assert.equal(acceptPhoto(l,1),false)
      assert.equal(l.day,'photo')
      assert.equal(acceptPhoto(l,0),true)
    }else{
      assert.equal(countSteps(l,100,.016),false)
      assert.equal(countSteps(l,12,1),false)
      assert.equal(l.metres,0)
      for(let i=0;i<320;i++)assert.equal(countSteps(l,.125,1/60),false)
      choosePlan(l,'free')
      assert.equal(countSteps(l,.125,1/60),false)
      choosePlan(l,'day')
      assert.equal(restoreLife(l).metres,40)
      for(let i=0;i<320;i++)countSteps(l,.125,1/60)
    }
    assert.equal(l.day,'dorm')
    const prior=l.badges.length
    assert.equal(respond(l,0),prior<2?110:0)
    assert.equal(l.day,'rest')
    assert.equal(restoreLife(l).day,'rest')
  }
  assert.deepEqual(l.badges,['photo','run'])
})

test('旧存档和损坏的任务数据可以安全载入，非法操作不能推进故事',()=>{
  for(const raw of [undefined,{},null,[],{day:'quiz',answers:[3]},{day:'run',club:'photo',answers:[0,0,0]},
    {day:'result',answers:[1]},{letter:'done',last:'missing',endings:['fake']},
    {letter:'toString',plan:'constructor',badges:[1,'run '],best:NaN}]){
    assert.deepEqual(restoreLife(raw),newLife())
  }
  const l=newLife()
  choosePlan(l,'letter')
  for(const i of [-1,2,NaN,.5])assert.equal(respond(l,i),0)
  assert.equal(l.letter,'gate')
})

test('预留校区没有假入口，注册真实链接后沿用同一张卡和目录位置',()=>{
  const links=[{id:'yuquan',name:'玉泉校区',href:'?campus=yuquan'}]
  const draft=destinations(links,true)
  assert.equal(draft.filter(c=>c.state==='web').length,3)
  for(const id of ['zijingang','zhijiang','haining']){
    const i=draft.findIndex(c=>c.id===id)
    assert.equal(draft[i].state,'planned')
    assert.equal(draft[i].href,undefined)
    const route={id,name:draft[i].name,href:'./'+id+'/index.html'}
    const open=destinations([...links,route])
    assert.equal(open[i].state,'open')
    assert.equal(open[i].href,route.href)
    assert.equal(open.length,7)
  }
  assert.equal(destinations([...links,{id:'extra',name:'新校区',href:'./extra/'}]).at(-1)?.id,'extra')
})
