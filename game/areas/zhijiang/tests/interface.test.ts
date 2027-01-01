import test from 'node:test'
import assert from 'node:assert/strict'
import {taskBoard} from '../../../ui/tasks/board'
import {activities} from '../src/activities'
import {benches,byId,dist,entrance,passable,places,rooms} from '../src/campus'
import {clear} from '../src/route'
import {mountainDirectory,plan,themes,waypoint} from '../src/directory'
import {Game} from '../src/game'
import {restore} from '../src/journal'
import {Navigation,pathLength} from '../src/navigation'
import {shortcut} from '../src/session'

const play=()=>new Game(restore(null))

test('从旧手记恢复九项活动，切换预览始终保留校时、踪迹与独立完成记录',()=>{
  const game=new Game(restore(JSON.stringify({
    next:1,complete:true,best:38.27,prints:['clock'],photos:['gate'],clips:['main'],sketches:['green'],
  })))
  game.goal=byId('bridge')
  const before=JSON.stringify(game)
  const board=activities(game)
  assert.equal(board.items.length,9)
  assert.equal(board.completed,2)
  assert.equal(board.detail.current,1)
  assert.equal(board.detail.steps[1].label,byId('library').name)
  assert.equal(board.detail.item.active,true)
  for(const item of board.items){
    const model=activities(game,item.id)
    const html=taskBoard(model)
    assert.match(html,/class="task-board"/)
    assert.ok(html.includes('data-job="'+item.id+'"'))
    assert.ok(model.detail.actions.length)
    if(!['chime','ascent'].includes(item.id)){
      const done=['film','photos','sketch','plates'].includes(item.id)?1:0
      assert.equal(model.detail.steps.filter(s=>s.complete).length,done)
    }
  }
  assert.equal(JSON.stringify(game),before)
})

test('骑行计时期间可以预览其他任务，只有返回计时后才可结束本次骑行',()=>{
  const game=play()
  game.journal.next=2;game.startRace()
  const board=activities(game,'ascent')
  assert.equal(board.items.find(row=>row.active)?.id,'ascent')
  assert.deepEqual(board.detail.actions.map(a=>a.id),['continue','stop'])
  for(const row of board.items.filter(i=>!i.active)){
    assert.deepEqual(activities(game,row.id).detail.actions.map(a=>a.id),['returnRace'])
  }
  assert.equal(game.station,byId('bridge'))
  assert.equal(game.checkpoint,1)
  assert.ok(game.onBike)
})

test('导览保留地点序号，名称、楼层、车辆可查找，预览门口与原摄影机位互不替换',()=>{
  const game=play()
  game.travel('clock')
  const before=JSON.stringify(game)
  const source=mountainDirectory(game)
  const landmarks=source.list('landmark')
  assert.deepEqual(landmarks.map(waypoint),places)
  assert.equal(source.list('building').length,rooms.length)
  assert.equal(source.search('邮递 服务站','楼宇')[0].index,places.indexOf(byId('market')))
  assert.equal(source.search('B1','楼宇').length,2)
  const bikes=source.search('自行车','全部')
  assert.equal(bikes.length,4)
  assert.ok(bikes.every(row=>row.hint.includes('骑上')))
  assert.equal(source.list('fleet').filter(row=>row.status==='单车').length,4)
  assert.deepEqual(source.search('电动车','载具').map(row=>row.model),Array(3).fill('scooter'))
  assert.deepEqual(source.search('滑板','载具').map(row=>row.model),Array(3).fill('board'))
  assert.equal(source.search('观光车','载具')[0].model,'bus')
  assert.equal(source.search('同怀堂','全部')[0].index,0)
  const door=waypoint(source.search('science','楼宇')[0])
  assert.deepEqual(door,entrance('science'))
  assert.ok(dist(door,byId('science'))>1)
  assert.equal(JSON.stringify(game),before)
})

test('图书馆台阶先骑后走，预览不抢占校时，换乘后引导切回原楼门',()=>{
  const game=play()
  game.travel('clock')
  game.journal.next=1
  assert.equal(game.ride(),'bike')
  const before=JSON.stringify(game)
  const door=entrance('library')
  const trip=plan(game,door)
  assert.ok(pathLength(trip.ride)>100)
  assert.ok(pathLength(trip.walk)>1)
  assert.ok(dist(trip.ride.at(-1)!,door.cycleEnd!)<.001)
  assert.ok(dist(trip.walk[0],door.cycleEnd!)<.001)
  assert.ok(dist(trip.walk.at(-1)!,door)<.001)
  assert.equal(JSON.stringify(game),before)
  const guide=new Navigation()
  game.goal=door
  guide.update(game,game.target,game.onBike)
  const cycling=guide.instruction(game,false)!
  assert.ok(cycling.transfer)
  assert.ok(Number.isFinite(cycling.angle))
  assert.match(cycling.label,/下车/)
  assert.equal(game.ride(),'foot')
  guide.update(game,game.target,game.onBike)
  assert.equal(guide.instruction(game,false)?.label,door.name)
  assert.equal(guide.instruction(game,false)?.transfer,false)
  game.goal=undefined
  guide.update(game,game.station,game.onBike)
  assert.equal(guide.instruction(game,true)?.mission,true)
  assert.equal(guide.instruction(game,true)?.label,byId('library').name)
})

test('统一与旧键位都用 6 进入人像，P 打开摄影或执行当前复拍动作',()=>{
  for(const layout of ['unified','legacy'] as const){
    assert.equal(shortcut('Digit6',layout),'6')
    assert.equal(shortcut('KeyP',layout),'p')
    assert.equal(shortcut('KeyL',layout),'l')
    assert.equal(shortcut('KeyG',layout),'g')
    assert.equal(shortcut('ArrowRight',layout),'arrowright')
  }
})

test('长椅对面的标记要绕行，箭头跟随可通行的首段，走到同侧才结束导航',()=>{
  const game=play(),nav=new Navigation()
  const {x,z}=benches[0]
  const target={x,z:z-.95,name:'长椅背面'}
  game.x=x;game.z=z+.95;game.yaw=Math.PI;game.goal=target
  const idle={forward:0,right:0,run:false}
  assert.ok(passable(game.x,game.z)&&passable(target.x,target.z))
  assert.ok(dist(game,target)<2.05&&!clear(game,target))
  game.step(1/60,idle)
  assert.equal(game.goal,target)
  nav.update(game,game.target,false)
  const info=nav.instruction(game,false)!
  assert.ok(info.remaining>4&&info.kind!=='arrive')
  const next=nav.line[1]
  assert.ok(clear(game,next))
  assert.ok(Math.abs(info.heading-Math.atan2(next.x-game.x,game.z-next.z))<1e-6)
  for(let i=0;i<120&&game.goal;i++){
    nav.update(game,game.target,false)
    assert.ok(clear(game,nav.line[1]))
    game.yaw=nav.instruction(game,false)!.heading
    game.step(1/30,{...idle,forward:1})
  }
  assert.equal(game.goal,undefined)
  assert.ok(clear(game,target)&&dist(game,target)<2.05)
  nav.update(game,game.target,false)
  assert.equal(nav.instruction(game,false),null)
})

test('校时和个人导航均等到落地，单车在台阶下保留终点，退出个人导航恢复校时',()=>{
  const game=play()
  const idle={forward:0,right:0,run:false}
  game.travel('clock')
  game.journal.next=3
  game.goal=byId('clock')
  assert.ok(game.jump())
  assert.equal(game.atStation,false)
  game.step(1/30,idle)
  assert.ok(game.lift>0)
  assert.equal(game.atStation,false)
  assert.equal(game.goal,game.station)
  for(let i=0;i<60;i++)game.step(1/30,idle)
  assert.equal(game.goal,undefined)
  assert.ok(game.atStation)
  assert.equal(game.ride(),'bike')
  const library=entrance('library')
  game.goal=library
  game.x=library.cycleEnd!.x;game.z=library.cycleEnd!.z
  game.step(1/60,idle)
  assert.equal(game.target,library.cycleEnd)
  assert.equal(game.ride(),'foot')
  assert.equal(game.target,library)
  game.goal=undefined
  assert.equal(game.station,byId('clock'))
})

test('新版手记的巡桥、古树、校刊进度能在任务板预览，不中断校时或消耗草稿',()=>{
  const book=restore(JSON.stringify({
    next:1,leaves:['sweetgum','camphor'],
    voyage:{seconds:68,metres:370,span:8,track:[[232,255],[296,286]],surveyed:[8,12]},
    paper:{draft:{topic:'bookcart'},issues:[{topic:'promptbook',reply:0,frame:1,title:0,layout:1}]},
  }))
  const game=new Game(book)
  const snapshot=JSON.stringify(game)
  const board=activities(game)
  assert.equal(board.completed,2)
  assert.equal(board.items.find(t=>t.active)?.id,'chime')
  for(const [id,done] of [['survey',3],['grove',2],['paper',1]] as const){
    const detail=activities(game,id).detail
    assert.equal(detail.steps.filter(step=>step.complete).length,done)
    assert.equal(detail.actions[0].action,id)
    assert.equal(detail.actions[0].id,id==='paper'?'readGazette':id)
    assert.ok(taskBoard(activities(game,id)).includes('data-task-pick="'+id+'"'))
  }
  assert.match(activities(game,'paper').detail.item.subtitle,/在编/)
  assert.match(activities(game,'survey').detail.item.subtitle,/已巡 2 \/ 16/)
  assert.equal(JSON.stringify(game),snapshot)
})

test('站号、别名与八个主题共用同一份目录，主题楼门预览和校刊下一站保留原始编号',()=>{
  const game=play()
  game.journal.paper={draft:{topic:'bookcart'},issues:[]}
  game.plannedSpan=12
  game.goal=byId('court')
  const snapshot=JSON.stringify(game)
  const source=mountainDirectory(game)
  const ids=(query:string)=>source.search(query,'全部').map(row=>places[row.index]?.id)
  assert.deepEqual(ids('05'),['east'])
  assert.deepEqual(ids('5 号楼'),['seminar'])
  assert.deepEqual(ids('情人桥'),['bridge'])
  assert.deepEqual(ids('乔禾'),['press'])
  assert.deepEqual(ids('第32站'),['bookcart'])
  assert.deepEqual(ids('#33'),[])
  assert.equal(source.search('外文馆','楼宇')[0].number,'04')
  assert.equal(source.search('灰房','楼宇').length,0)
  for(const theme of themes){
    const rows=source.list('landmark',theme)
    assert.equal(rows.length,theme.stops.length)
    assert.ok(rows.every(row=>row.section===(theme.doors?'building':'landmark')))
    const suggested=theme.title==='钱塘巡桥'?'river':theme.suggest(game.journal)
    const next=rows.find(row=>row.objective)!
    assert.equal(places[next.index].id,suggested)
    assert.deepEqual(waypoint(next),theme.doors?entrance(suggested!):byId(suggested!))
    assert.equal(source.search('',theme.title)[0].index,next.index)
  }
  assert.equal(JSON.stringify(game),snapshot)
})
