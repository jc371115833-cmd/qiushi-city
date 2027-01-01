import test from 'node:test'
import assert from 'node:assert/strict'
import {SIM_STEP} from '../../../engine/timing'
import {openSlot} from '../../../platform/storage'
import {benches,byId,buildings,obstructsCamera,projectingBays,corridor,dist,entrance,ground,hoops,nets,onField,passable,places,race,rooms,stairs,librarySteps,terrain,walkers} from '../src/campus'
import {atHouse,houses,nextHouse,sketch} from '../src/sketches'
import {Fidelity} from '../src/fidelity'
import {pixelBudget} from '../../../platform/graphics'
import {Game,furniture,parcelPosts} from '../src/game'
import {calibrate,finish,restore,saveKey,stations} from '../src/journal'
import {clear,route} from '../src/route'
import {arrows,Navigation,pathLength,reliefProfile} from '../src/navigation'
import {aim,collect,subjects} from '../src/photography'
import {cartFits,tourLength} from '../src/tour'
import {makePersonal} from '../../../engine/vehicles/personal'
import {wheelRadius} from '../../../engine/vehicles/cycleFit'
import {callouts,hit} from '../src/callouts'
import {findPlaces,themes} from '../src/directory'
import {Cinema,cuts} from '../src/cinema'
import {tasks,allActivities,address,award,questions,ready} from '../src/screening'

const idle={forward:0,right:0,run:false}
const run={forward:1,right:0,run:true}
const play=()=>new Game(restore(null))

test('高分屏像素预算、30 Hz 稳定刷新、低帧降级和恢复',()=>{
  for(const [width,height,dpr] of [[390,844,3],[1440,900,1],[3840,2160,2]]){
    for(const mobile of [false,true]){
      const ratio=pixelBudget(width,height,dpr,mobile,false)
      assert.ok(pixelBudget(width,height,dpr,mobile,true)>=ratio)
      assert.ok(ratio<=Math.min(dpr,1.52))
      assert.ok(width*height*ratio*ratio<=(mobile?1250000:2304000)+1e-6)
    }
  }
  const quality=new Fidelity()
  let now=0
  function render(hz:number,playing=true){
    for(let i=0;i<hz*34;i++)quality.tick(now+=1000/hz,1/hz,playing)
  }
  render(30);assert.equal(quality.scale,1)
  render(16,false);assert.equal(quality.scale,1)
  render(18);assert.equal(quality.scale,.63)
  render(60);assert.equal(quality.scale,1)
})

test('损坏的手记不阻断开局，旧进度去重且只读取已知标识',()=>{
  const empty=restore(null)
  for(const data of [undefined,'{','null','[]','{"anchor":"gone","visited":18,"next":-5,"best":-6}'])
    assert.deepEqual(restore(data),empty)
  const clean=restore(JSON.stringify({visited:['clock','main','main','x',-1],anchor:'villa',
    look:1,time:2,next:2,best:39.55,complete:'false',baskets:5}))
  assert.deepEqual(clean,{visited:['clock','main'],photos:[],sketches:[],clips:[],anchor:'villa',look:1,time:2,
    next:2,best:39.55,complete:false,baskets:5})
  assert.equal(saveKey,'zhijiang.journal.1')
})

test('存储禁用时仍能玩，其他标签页写入后不覆盖其进度',()=>{
  const blocked=openSlot(saveKey,()=>undefined,()=>assert.fail())
  assert.equal(blocked.save(restore(blocked.initial)),'blocked')
  let value:string|null=null
  const slot=openSlot(saveKey,()=>value,(_,v)=>{value=v;return true})
  assert.equal(slot.save(restore(slot.initial)),'ok')
  value='{"complete":true}'
  assert.equal(slot.save(restore(null)),'changed')
  assert.equal(restore(value).complete,true)
})

test('个人存点在刷新后恢复视角和位置，不能由计时赛、楼内或悬空位置覆盖',()=>{
  const game=play()
  assert.equal(game.recall(),false)
  game.travel('west')
  game.view=3;game.pitch=.2;game.yaw=-.7834
  const camera=game.flight!
  camera.turn(.9,-.4)
  camera.zoom(2)
  game.step(SIM_STEP,run)
  const {x,z,yaw,pitch,distance}=camera
  assert.ok(dist(camera,game)>0)
  assert.ok(game.mark())
  camera.turn(.5,.4)
  game.step(SIM_STEP,run)
  const point=game.journal.bookmark!
  assert.deepEqual(point.flight,{x,z,yaw,pitch,distance})
  assert.equal(game.journal.anchor,'clock')
  const fresh=new Game(restore(JSON.stringify(game.journal)))
  assert.equal(fresh.near?.id,'clock')
  fresh.startRace()
  assert.equal(fresh.mark(),false);assert.equal(fresh.recall(),false)
  fresh.travel('dining',true);assert.ok(fresh.enter());assert.equal(fresh.mark(),false)
  assert.ok(fresh.recall())
  assert.ok(!fresh.room&&!fresh.inVehicle&&dist(fresh,point)<.01)
  assert.equal(fresh.pitch,.2);assert.equal(fresh.yaw,-.7834);assert.equal(fresh.view,3)
  fresh.step(SIM_STEP,idle)
  assert.equal(fresh.flight!.x,x);assert.equal(fresh.flight!.z,z)
  assert.equal(fresh.flight!.yaw,yaw);assert.equal(fresh.flight!.pitch,pitch)
  assert.equal(fresh.flight!.distance,distance)
  const savedPoint=fresh.journal.bookmark
  assert.ok(fresh.jump())
  fresh.step(1/30,idle)
  assert.equal(fresh.mark(),false)
  assert.equal(fresh.journal.bookmark,savedPoint)
  for(let i=0;i<90;i++)fresh.step(1/60,idle)
  assert.ok(fresh.mark())
  assert.deepEqual(fresh.journal.bookmark?.flight,point.flight)
  for(const corrupt of [{view:0},{x:316,z:45},{x:82,z:32},{yaw:null},{x:9999},{pitch:2}]){
    const saved=JSON.stringify({bookmark:{...point,...corrupt},anchor:'dining',complete:true})
    const data=restore(saved)
    assert.equal(data.bookmark,undefined)
    assert.ok(data.complete&&data.anchor==='dining')
  }
})

test('旧航拍存点或构图失效时保留原人物落点，普通视角不读取航拍数据',()=>{
  const game=play()
  game.travel('west')
  assert.ok(game.mark())
  const bookmark={...game.journal.bookmark!,view:3}
  const frame={x:0,z:0,yaw:.1,pitch:-1,distance:200}
  for(const flight of [undefined,{},null,{...frame,x:10000},{...frame,distance:-1},{...frame,pitch:0},{...frame,yaw:'NaN'}]){
    const fresh=new Game(restore(JSON.stringify({bookmark:{...bookmark,flight}})))
    assert.deepEqual(fresh.journal.bookmark,bookmark)
    assert.ok(fresh.recall())
    assert.equal(dist(fresh,bookmark),0)
    assert.equal(dist(fresh.flight!,bookmark),0)
  }
  const restored=restore(JSON.stringify({bookmark:{...game.journal.bookmark,flight:frame}}))
  assert.deepEqual(restored.bookmark,game.journal.bookmark)
})

test('三站校时必须按地点和时间依次校对，续读和重玩保留明信片',()=>{
  let journal=restore(null)
  assert.equal(finish(journal),false)
  assert.equal(calibrate(journal,'main',8,5),false)
  journal.next=0
  for(const [i,p] of stations.entries()){
    assert.equal(calibrate(journal,'clock',p.hour,p.minute),false)
    assert.equal(calibrate(journal,p.id,p.hour,0),false)
    const game=new Game(journal)
    game.travel(p.id)
    assert.ok(game.atStation)
    assert.equal(calibrate(journal,p.id,p.hour,p.minute),true)
    assert.equal(calibrate(journal,p.id,p.hour,p.minute),false)
    journal=restore(JSON.stringify(journal))
    assert.equal(journal.next,i+1)
  }
  assert.equal(finish(journal),true)
  assert.equal(finish(journal),false)
  assert.equal(journal.next,-1)
  journal.next=0
  assert.ok(restore(JSON.stringify(journal)).complete)
})

test('快旅落点可通行，重访仅触发一次到达事件，不重复收集',()=>{
  const game=play()
  assert.equal(new Set(places.map(p=>p.id)).size,places.length)
  for(const p of [...places,...places]){
    game.travel(p.id)
    assert.ok(game.canMove(game.x,game.z),p.name)
    assert.equal(game.step(1/30,idle),p)
    assert.equal(game.step(1/30,idle),undefined)
    assert.ok(Number.isFinite(game.height))
  }
  assert.equal(game.journal.visited.length,places.length)
})

test('楼基、门槛和球场与坡地相接，旧存档的地点编号保持不变',()=>{
  const ids=['clock','gate','main','science','east','chapel','library','bridge',
    'villa','north','court','dorm','dining','track','back','river']
  assert.deepEqual(places.slice(0,ids.length).map(p=>p.id),ids)
  const game=new Game(restore(JSON.stringify({anchor:'science',visited:ids})))
  assert.ok(game.near===byId('science'))
  assert.deepEqual(game.journal.visited,ids)
  for(const b of buildings){
    const y=terrain(b.x,b.z)
    for(const u of [-1,0,1])for(const v of [-1,0,1])
      assert.ok(Math.abs(terrain(b.x+u*b.w/2,b.z+v*b.d/2)-y)<.06,b.name)
  }
  for(let u=-45;u<=45;u++)for(let v=-20;v<=20;v++){
    const p=onField(u,v)
    assert.equal(terrain(p.x,p.z),5)
  }
})

test('导览检索区分站号、真实楼号、旧称与活动地点，筛选不重排站号',()=>{
  const ids=(term:string,source=places)=>findPlaces(term,source).map(p=>p.id)
  const doors=rooms.map(r=>byId(r.room!))
  assert.deepEqual(ids(' '),places.map(p=>p.id))
  assert.deepEqual(ids('',doors),doors.map(p=>p.id))
  places.forEach((p,i)=>{
    assert.deepEqual(ids(String(i+1)),[p.id])
    assert.ok(ids(p.name).includes(p.id))
  })
  for(const [term,id] of [
    ['05','east'],['5号楼','seminar'],['＃２６','seminar'],['第 26 站','seminar'],['２号楼','west'],
    ['同怀堂','clock'],['经济学馆','clock'],['邓祖询纪念馆','clock'],['罗马字钟','clock'],['severance hall','main'],['裘德生','science'],
    ['外文馆','science'],['邮递站','market'],['文创店','visitor'],['放映机','chapel'],
    ['印刷台','seminar'],['上红房','villa'],...houses.map(h=>[h.old,h.id])
  ])assert.deepEqual(ids(term),[id],term)
  assert.deepEqual(ids('红房'),['villa','lower'])
  assert.deepEqual(ids('红房',doors),[])
  assert.deepEqual(ids('图版架',doors),['science'])
  for(const term of ['0','#33','第99站','<test>'])assert.deepEqual(ids(term),[])
  const filtered=findPlaces('红房',places)
  const {items}=callouts({x:-596,z:-208},1,1100,472,320,byId('clock'),byId('lower'),filtered)
  assert.deepEqual(items.map(p=>p.place.id),['villa','lower'])
  for(const pin of items)assert.equal(hit(items,pin),pin.place)
})

test('八组导览只读手记，按活动进度提示下一处，楼层共用一个站号',()=>{
  const fresh=restore(null), before=JSON.stringify(fresh)
  const [time,album,homes,river,prints,film]=themes
  const doors=rooms.map(b=>byId(b.room!))
  for(const t of themes){
    const found=findPlaces('',t.doors?doors:places,t)
    assert.deepEqual(found.map(p=>p.id).sort(),[...t.stops].sort())
    assert.deepEqual(findPlaces(t.title,places).map(p=>p.id).sort(),[...t.stops].sort())
    assert.ok(found.some(p=>p.id===t.suggest(fresh)))
  }
  assert.equal(JSON.stringify(fresh),before)
  assert.deepEqual(findPlaces('红房',places,album).map(p=>p.id),['villa'])
  assert.deepEqual(findPlaces('红房',places,homes).map(p=>p.id),['villa','lower'])
  assert.deepEqual(findPlaces('20',doors,film).map(p=>p.id),['market'])
  assert.deepEqual(findPlaces('写生',places,prints),[])
  assert.equal(time.suggest({...fresh,next:3}),'clock')
  assert.equal(time.suggest({...fresh,complete:true}),undefined)
  assert.equal(album.suggest({...fresh,photos:['gate']}),'clock')
  assert.equal(album.suggest({...fresh,photos:album.stops}),undefined)
  assert.equal(homes.suggest({...fresh,sketches:['green']}),'white')
  assert.equal(homes.suggest({...fresh,sketches:homes.stops}),undefined)
  assert.equal(river.suggest(fresh),'gallery')
  assert.equal(river.suggest({...fresh,visited:['gallery']}),'river')
  assert.equal(river.suggest({...fresh,visited:['river']}),'river')
  assert.equal(prints.suggest({...fresh,loan:'main'}),'seminar')
  assert.equal(prints.suggest({...fresh,prints:['main','clock','library']}),undefined)
  assert.equal(film.suggest({...fresh,clips:['main','library','market']}),'market')
  assert.equal(film.suggest({...fresh,clips:tasks.map(t=>t.id)}),'chapel')
})

test('全图编号在小屏也不相叠，缩放后点击偏移的编号和文字仍选原地点',()=>{
  for(const cssWidth of [240,335,410,610,775])for(const zoom of [1,1.65,3,5])for(const p of places){
    const x=Math.max(-596,Math.min(504-1100/zoom,p.x-550/zoom))
    const z=Math.max(-208,Math.min(264-472/zoom,p.z-236/zoom))
    const {items,radius}=callouts({x,z},zoom,1100,472,cssWidth,p,p)
    if(zoom===1)assert.equal(items.length,places.length)
    assert.ok(items.some(i=>i.place===p))
    for(const t of items){
      assert.equal(hit(items,t),t.place)
      assert.ok(t.x>=radius&&t.x<=1100-radius&&t.z>=radius&&t.z<=472-radius)
      for(const other of items)if(other!==t)assert.ok(dist(t,other)>radius*2)
      if(t.label)assert.equal(hit(items,t.label),t.place)
    }
  }
})

test('风雨操场的六只篮筐分别响应投篮，骑行和网另一端不会误触',()=>{
  const game=play()
  game.travel('court')
  assert.equal(hoops.length,6)
  assert.ok(game.nearBasket)
  for(const h of hoops){
    assert.ok(!passable(h.x,h.z))
    Object.assign(game,onField(-29+h.side*6,h.v))
    assert.ok(passable(game.x,game.z))
    assert.equal(game.nearBasket,h)
    game.riding=1;assert.equal(game.nearBasket,undefined);game.riding=-1
  }
  for(const {u,v} of nets){
    Object.assign(game,onField(u-3,v))
    assert.equal(game.nearBasket,undefined)
    assert.ok(!clear(onField(u-1,v),onField(u+1,v)))
    assert.ok(!clear(onField(u-1,v),onField(u+1,v),true))
    assert.ok(clear(onField(u-1,v+6.5),onField(u+1,v+6.5)))
  }
})

test('台阶只许步行，台面与脚底同高，能走过钟楼的拱门',()=>{
  for(const s of [stairs,librarySteps]){
    let previous=ground(s.x,s.z+s.d/2)
    for(let k=0;k<s.steps;k++){
      const z=s.z+s.d/2-k*.5-.25
      const y=ground(s.x,z)
      assert.ok(y>previous&&y-previous<.23)
      assert.ok(!passable(s.x,z,.57,true)&&passable(s.x,z))
      previous=y
    }
  }
  const game=play()
  game.x=82;game.z=176;game.yaw=0
  for(let i=0;i<12/SIM_STEP;i++)game.step(SIM_STEP,run)
  assert.ok(Math.abs(game.z-106)<.5,'应能登上阶梯并穿过钟楼，在北侧平台落脚')
  assert.equal(game.height,16)
  assert.ok(!passable(88,127))
})

test('情人桥两端畅通，木栅栏和水面不能穿越',()=>{
  for(const bike of [false,true]){
    assert.ok(clear({x:276,z:55},{x:355,z:55},bike))
    assert.ok(!clear({x:316,z:55},{x:316,z:57},bike))
    assert.equal(passable(316,45,.4,bike),false)
  }
  const game=play()
  game.travel('bridge')
  game.step(1,{...idle,right:1,run:true})
  assert.ok(game.z<57)
  game.step(1,run)
  assert.equal(game.height,16.1)
})

test('八处入口、室内家具、墙体与退出位置对应，快旅不会遗留室内状态',()=>{
  for(const b of rooms){
    const game=play()
    game.travel(b.room!,true)
    const entry=entrance(b.room!)
    assert.ok(passable(entry.x,entry.z)&&game.nearDoor===b,b.name)
    assert.ok(game.enter()&&game.firstPerson)
    assert.equal(game.room,b)
    assert.ok(game.canMove(game.x,game.z))
    assert.ok(!game.ride())
    assert.ok(!game.canMove(b.x+b.w/2,b.z))
    for(const t of furniture(b))assert.ok(!game.canMove(t.x,t.z))
    for(let j=0;j<140;j++)game.step(.1,run)
    assert.ok(game.z>=b.z-b.d/2+1.35)
    assert.ok(game.enter()&&!game.firstPerson)
    assert.equal(dist(game,entry),0)
    assert.ok(game.enter())
    game.travel('clock')
    assert.equal(game.room,undefined)
    assert.equal(game.enter(),false)
  }
})

test('行人双向路线不穿树、隔墙、球网或水面',()=>{
  for(const {a,b} of walkers){
    assert.ok(corridor(a,b,false),JSON.stringify({a,b}))
    const count=Math.ceil(dist(a,b)/.2)
    for(let i=0;i<=count;i++){
      const x=a.x+(b.x-a.x)*i/count,z=a.z+(b.z-a.z)*i/count
      assert.ok(passable(x,z),JSON.stringify({a,b,x,z}))
    }
  }
})

test('访客中心、学生活动中心有地下空间，换层、退出、直达与再入不会继承上一层状态',()=>{
  const game=play()
  assert.equal(game.changeFloor(),false)
  for(const b of rooms){
    game.travel(b.room!,true)
    const entrance={x:game.x,z:game.z}
    assert.ok(game.enter())
    if(!['visitor','market'].includes(b.room!)){
      assert.equal(game.changeFloor(),false)
      continue
    }
    const first=game.height
    if(b.room==='market')for(const p of parcelPosts(b))assert.ok(game.canMove(p.x,p.z))
    assert.ok(game.changeFloor())
    assert.equal(game.interior,b.room==='market'?'邮递服务站':'之江文创店')
    assert.ok(Math.abs(first-game.height-4.1)<.01)
    assert.ok(game.canMove(game.x,game.z))
    for(const t of furniture(b,true))assert.ok(!game.canMove(t.x,t.z))
    if(b.room==='market')for(const p of parcelPosts(b))assert.ok(!game.canMove(p.x,p.z))
    for(let i=0;i<120;i++)game.step(.1,run)
    assert.ok(game.z<b.z&&game.z>b.z-b.d/2+1)
    assert.ok(game.changeFloor()&&game.height===first)
    assert.equal(game.lower,false)
    assert.ok(game.changeFloor()&&game.enter())
    assert.equal(dist(entrance,game),0)
    assert.ok(!game.lower&&!game.room&&game.enter())
    assert.ok(!game.lower&&game.changeFloor())
    game.travel('clock')
    assert.ok(!game.lower&&!game.room&&!game.changeFloor())
  }
})

test('隔着障碍或跳起时不算到达，落地后再结束个人导航',()=>{
  const game=play(),{x,z}=benches[0]
  game.x=x;game.z=z+.95
  const goal={x,z:z-.95}
  game.goal=goal
  assert.ok(passable(game.x,game.z)&&passable(goal.x,goal.z))
  assert.ok(dist(game,goal)<2.05&&!clear(game,goal))
  game.step(1/60,idle)
  assert.equal(game.goal,goal)
  game.z=goal.z
  game.jump()
  game.step(1/30,idle)
  assert.ok(game.lift>0)
  assert.equal(game.goal,goal)
  for(let i=0;i<60;i++)game.step(1/30,idle)
  assert.equal(game.goal,undefined)
})

test('单车上下车、冲刺转向、终止计时和台阶前导航',()=>{
  const game=play()
  assert.ok(game.ride())
  game.step(.2,{...run,right:1})
  assert.ok(game.speed>0&&game.facing>Math.PI)
  game.goal=entrance('library')
  assert.equal(game.target,game.goal.cycleEnd)
  assert.ok(game.ride())
  assert.equal(game.target,game.goal)
  game.startRace()
  assert.ok(game.onBike&&game.checkpoint===1)
  game.ride()
  assert.equal(game.checkpoint,-1)
  assert.equal(game.journal.best,0)
})

test('钟楼西侧夹角下车受阻时保留骑行计时，转正后下车才中止',()=>{
  const game=play()
  game.startRace()
  game.x=62;game.z=120;game.facing=Math.PI/4
  game.checkpoint=7;game.elapsed=24.5
  assert.ok(game.canMove(game.x,game.z))
  assert.equal(game.ride(),false)
  assert.ok(game.onBike)
  assert.equal(game.checkpoint,7)
  assert.equal(game.elapsed,24.5)
  game.facing=0
  assert.equal(game.ride(),'aborted')
  assert.equal(game.checkpoint,-1)
  assert.ok(!game.onBike)
  assert.equal(game.journal.best,0)
})

test('八栋楼十个活动点都能从楼门沿过道步行到达，不隔层触发',()=>{
  const game=play()
  assert.equal(game.approach(),false)
  for(const t of allActivities){
    const {room,lower}=address(t.id)
    game.travel(room,true)
    assert.ok(game.enter())
    if(lower)assert.ok(game.changeFloor())
    assert.equal(game.counter?.event.id,t.id)
    for(let i=0;i<200&&!game.atCounter;i++)game.step(.05,run)
    assert.equal(game.atCounter?.id,t.id)
    assert.ok(game.approach()&&game.canMove(game.x,game.z))
    assert.equal(game.atCounter?.id,t.id)
    assert.ok(game.enter())
    assert.equal(game.atCounter,undefined)
  }
})

test('放映筹备持久化，隔楼层取件、错误次序和伪造片段不能提前解锁',()=>{
  let book=restore(JSON.stringify({next:1,clips:['post','x','main','main'],cover:'unknown'}))
  assert.deepEqual(book.clips,['main'])
  assert.equal(book.cover,undefined)
  const post=tasks[3]
  assert.equal(award(book,post,questions.post.answer),false)
  for(const task of tasks){
    const q=questions[task.id]
    assert.ok(q.answer.every(id=>q.choices.some(c=>c.id===id)))
    assert.equal(award(book,task,[]),false)
    if(q.answer.length>1)assert.equal(award(book,task,[...q.answer].reverse()),false)
    assert.ok(!ready(book))
    assert.ok(award(book,task,q.answer))
    book=restore(JSON.stringify(book))
    assert.equal(book.next,1)
  }
  assert.ok(ready(book))
  assert.equal(book.clips.length,tasks.length)
  assert.equal(restore(JSON.stringify({...book,cover:'villa'})).cover,'villa')
})

test('放映机按时换镜头，可停、跳转、按减少动态效果设置静帧，放完保留礼堂站位',()=>{
  const g=play()
  g.travel('chapel',true);g.enter();g.approach()
  const pos=[g.x,g.z,g.yaw,g.pitch,g.journal.time]
  const film=g.film=new Cinema()
  assert.equal(film.index,0)
  film.move(-1);assert.equal(film.index,0)
  const staticShow=new Cinema(true)
  for(let i=0;i<cuts.length;i++){
    assert.equal(film.index,i)
    const shot=film.frame(),still=staticShow.frame()
    assert.ok([shot.x,shot.y,shot.z,...shot.focus].every(Number.isFinite))
    const frozen=film.sceneTime,midpoint=staticShow.sceneTime
    film.paused=true;film.step(21)
    assert.equal(film.sceneTime,frozen)
    assert.equal(film.time,0)
    film.paused=false;film.step(1);staticShow.step(1)
    assert.equal(staticShow.sceneTime,midpoint)
    assert.ok(film.sceneTime>frozen)
    assert.deepEqual(staticShow.frame(),still)
    assert.notDeepEqual(film.frame(),shot)
    film.move(1);staticShow.move(1)
  }
  assert.equal(film.index,cuts.length-1)
  film.step(30)
  assert.ok(film.finished)
  assert.deepEqual([g.x,g.z,g.yaw,g.pitch,g.journal.time],pos)
  g.travel('clock')
  assert.equal(g.film,undefined)
})

test('之江车轮按位移旋转，脚踏按踏频更新，滑行、停车与倒车不再带动曲柄',()=>{
  const g=play(),bike=makePersonal('bike')
  assert.ok(g.borrow(0))
  const start={x:g.x,z:g.z}
  g.step(.1,{...run,right:.65})
  assert.equal(g.rolled,dist(g,start))
  assert.ok(g.steer<0)
  const vehicle=g.bikes[g.riding]
  const phase=vehicle.phase
  assert.ok(phase>0)
  bike.update(g.rolled/wheelRadius.bike,g.steer,phase)
  const fork=bike.root.getObjectByName('steer')!,crank=bike.root.getObjectByName('crank')!
  const wheels=bike.root.getObjectsByProperty('name','axle')
  const pedals=bike.root.getObjectsByProperty('name','pedal')
  assert.equal(fork.rotation.y,g.steer)
  assert.equal(wheels.length,2)
  for(const axle of wheels)assert.equal(axle.rotation.x,g.rolled/wheelRadius.bike)
  assert.equal(crank.rotation.x,phase+Math.PI)
  assert.equal(pedals.length,2)
  for(const p of pedals)assert.equal(crank.rotation.x+p.rotation.x,0)
  const before=g.rolled
  g.step(SIM_STEP,idle)
  assert.ok(g.rolled>before,'松开油门后单车应滑行')
  for(let i=0;i<12;i++)g.step(SIM_STEP,idle)
  const coast=vehicle.phase
  g.step(SIM_STEP,idle)
  assert.equal(vehicle.phase,coast)
  for(let i=0;i<60;i++)g.step(SIM_STEP,{...idle,brake:true})
  const stop=g.rolled
  assert.equal(g.speed,0)
  for(let i=0;i<10;i++)g.step(.1,idle)
  assert.ok(Math.abs(g.steer)<.00001)
  assert.equal(g.rolled,stop)
  g.step(.1,{...idle,forward:-1})
  assert.ok(g.rolled<stop)
  assert.equal(vehicle.phase,coast)
  assert.ok(g.ride()&&!g.steer)
  assert.equal(g.cycle.cadence,0)
  assert.ok(g.borrow(0))
  assert.equal(g.bikes[g.riding].phase,coast)
})

test('古建复拍校验站位、镜头高度和水平朝向，转一周仍可对焦，重复拍摄去重',()=>{
  const g=play(),book=g.journal.photos
  for(const s of subjects){
    g.travel(s.id)
    const p=aim(g,s)
    assert.ok(Math.abs(p.pitch)<.87)
    g.yaw=p.yaw+Math.PI
    assert.ok(!collect(book,g,s))
    g.yaw=p.yaw+Math.PI*2;g.pitch=p.pitch
    assert.ok(collect(book,g,s)&&collect(book,g,s))
    g.x+=1
    assert.ok(!collect(book,g,s))
  }
  assert.deepEqual(book,subjects.map(s=>s.id))
  assert.deepEqual(restore(JSON.stringify({photos:['missing',...book,'gate']})).photos,book)
})

test('沿山路以实际骑行输入通过每一处计时点，重跑不抹去最好成绩',()=>{
  const game=play()
  for(const slow of [false,true]){
    game.startRace()
    let result
    for(let i=0;i<180/SIM_STEP&&game.checkpoint>=0;i++){
      const p=race[game.checkpoint]
      const a=Math.atan2(p.x-game.x,game.z-p.z)-game.facing
      const turn=Math.atan2(Math.sin(a),Math.cos(a))
      const speed=Math.abs(turn)>.4?2.6:slow?5.5:8.5
      result=game.step(SIM_STEP,{forward:game.speed<speed?1:0,brake:game.speed>speed+.5,
        right:Math.max(-1,Math.min(1,turn*2.4)),run:false})
    }
    assert.equal(result,'win','卡在路标 '+game.checkpoint+' ('+game.x+','+game.z+')')
    assert.ok(game.journal.best>0)
    assert.equal(game.elapsed>game.journal.best,slow)
  }
})

test('同一个路口交替步行和骑行，缓存保留两种通行规则并重新接驳实际站位',()=>{
  const start={x:82,z:176},end={x:82,z:115}
  const foot=route(start,end)
  assert.ok(foot.some(p=>p.x===stairs.x&&p.z===stairs.z))
  for(const bike of [true,false,true,false]){
    const line=route(start,end,bike)
    assert.ok(line.length>2)
    for(let i=1;i<line.length;i++)assert.ok(clear(line[i-1],line[i],bike))
    if(bike)assert.ok(pathLength(line)>pathLength(foot))
    else assert.deepEqual(line,foot)
    const here={x:82.25,z:176.12},there={x:82.25,z:114.75}
    const shifted=route(here,there,bike)
    assert.deepEqual(shifted[0],here)
    assert.deepEqual(shifted.at(-1),there)
    assert.ok(clear(here,shifted[1],bike)&&clear(shifted.at(-2)!,there,bike))
  }
})

test('从钟楼到手记三站步行和骑行导航均连续可达',()=>{
  for(const bike of [true,false])for(const p of stations){
    const path=route(byId('clock'),byId(p.id),bike)
    assert.ok(path.length>=2)
    for(let i=1;i<path.length;i++)assert.ok(clear(path[i-1],path[i],bike))
  }
})

test('步行和骑行引导的箭头始终沿可行路线，偏航重算，到站后清空',()=>{
  const nav=new Navigation()
  const start=byId('gate')
  for(const bike of [false,true]){
    for(const stop of ['library','bridge','court','market']){
      const end=byId(stop)
      nav.update(start,end,bike)
      assert.ok(nav.metres>=dist(start,end))
      const line=nav.line
      for(let i=0;i<line.length;i+=3){
        const p=line[i]
        nav.update(p,end,bike)
        assert.equal(nav.metres,pathLength(nav.line))
        assert.ok(nav.line.length>=2)
        const markers=arrows(nav.line)
        assert.ok(markers.length<=17)
        for(const m of markers){
          assert.ok(Number.isFinite(m.y)&&Number.isFinite(m.tilt))
          assert.ok(passable(m.x,m.z,bike?.57:.37,bike),stop)
        }
        const angle=nav.turn(p,0)
        if(nav.metres>5)assert.ok(Number.isFinite(angle))
      }
      nav.update(byId('dorm'),end,bike)
      assert.ok(dist(nav.line[0],byId('dorm'))<.01)
      nav.update(end,end,bike)
      assert.equal(nav.metres,0)
      assert.equal(nav.turn(end,0),undefined)
    }
  }
  nav.update(start,undefined,false)
  assert.equal(nav.line.length,0)
  assert.equal(nav.destination,undefined)
})

test('观光车全程扫过的车身有净空，九段导览、停车、手动接管与下车可用',()=>{
  const g=play()
  g.startTour()
  const tour=g.tour!,seen=new Set<number>()
  for(let i=0;i<4200&&!tour.arrived;i++){
    g.step(1/30,idle);seen.add(tour.sight)
    assert.ok(cartFits(g.x,g.z,g.facing),'车身触碰 '+g.x+', '+g.z)
  }
  assert.equal(tour.metres,tourLength)
  assert.equal(seen.size,9)
  assert.ok(g.ride()&&!g.tour&&g.canMove(g.x,g.z))
  assert.ok(!cartFits(316,55,Math.PI/2))
  assert.ok(!cartFits(82,150,0))
  g.startTour()
  g.step(.1,idle)
  g.tour!.pause()
  for(let i=0;i<30;i++)g.step(.1,idle)
  assert.equal(g.speed,0)
  g.step(.1,run)
  assert.ok(!g.tour!.automatic&&g.speed>0)
  g.step(.1,{...run,right:1})
  assert.ok(g.facing>0)
  assert.ok(g.ride()&&!g.inVehicle)
})

test('山居速写只在对应地点收录，一处重复作答不占用另一页',()=>{
  const data=restore('{"sketches":["green","green","clock",null,"cottage"]}')
  assert.deepEqual(data.sketches,['green'])
  const g=new Game(data)
  assert.equal(sketch(data.sketches,g,'white',2),false)
  assert.equal(nextHouse(data.sketches)?.id,'white')
  for(const h of houses){
    g.travel(h.id)
    assert.equal(atHouse(g),h)
    for(let i=0;i<h.options.length;i++)if(i!==h.answer)assert.equal(sketch(data.sketches,g,h.id,i),false)
    assert.ok(sketch(data.sketches,g,h.id,h.answer))
    assert.ok(sketch(data.sketches,g,h.id,h.answer))
    assert.ok(!sketch(data.sketches,{x:g.x+6,z:g.z},h.id,h.answer))
  }
  assert.deepEqual(data.sketches,houses.map(h=>h.id))
  assert.equal(nextHouse(data.sketches),undefined)
  assert.deepEqual(restore(JSON.stringify(data)).sketches,data.sketches)
})

test('跟随镜头避开两斋门廊，曾宪梓教学楼门前的凹院可走',()=>{
  for(const {x,z} of projectingBays){
    assert.ok(!passable(x,z))
    assert.ok(obstructsCamera(x,z))
  }
  assert.ok(passable(-31,157.5))
  assert.ok(!obstructsCamera(-31,157.5))
  for(const x of [-43,-19]){
    assert.ok(!passable(x,157.5))
    assert.ok(obstructsCamera(x,157.5))
  }
})

test('地图找车按实际车辆上车、落地，车辆被堵时保留当前位置与校时进度',()=>{
  const g=play()
  g.journal.next=1
  const before=JSON.stringify(g.journal)
  for(const [i,b] of g.bikes.entries()){
    g.travel('chapel',true)
    assert.ok(g.enter())
    assert.ok(g.borrow(i))
    assert.ok(!g.room&&g.onBike)
    assert.equal(g.riding,i)
    assert.equal(dist(b,g),0)
    assert.equal(g.yaw,b.yaw)
    assert.equal(g.ride(),'foot')
    assert.ok(passable(g.x,g.z))
  }
  const position=[g.x,g.z,g.yaw]
  Object.assign(g.bikes[1],stairs)
  for(const i of [1,-1,999]){
    assert.equal(g.borrow(i),false)
    assert.deepEqual([g.x,g.z,g.yaw],position)
  }
  assert.equal(JSON.stringify(g.journal),before)
})

test('坡度图按沿线距离取样，阶梯上下行分别累计，空路线与平地不产生落差',()=>{
  assert.deepEqual(reliefProfile([]),{rise:0,fall:0,metres:0,samples:[]})
  const flat=reliefProfile([{x:120,z:136},{x:149,z:136}])
  assert.equal(flat.rise+flat.fall,0)
  assert.ok(Math.abs(flat.metres-29)<1e-8)
  const foot={x:82,z:173},landing={x:82,z:137}
  const trip=reliefProfile([foot,landing,foot])
  assert.ok(Math.abs(trip.rise-16)<1e-8)
  assert.ok(Math.abs(trip.fall-16)<1e-8)
  assert.ok(trip.metres>72&&trip.samples.length>=49)
  for(let i=1;i<trip.samples.length;i++)assert.ok(trip.samples[i].metres>trip.samples[i-1].metres)
  const path=route(byId('gate'),byId('library'),false)
  const {rise,fall,metres,samples}=reliefProfile(path)
  assert.ok(metres>=pathLength(path)-1e-6)
  assert.ok(Math.abs(rise-fall-samples.at(-1)!.height+samples[0].height)<1e-5)
})

test('导览图为图例和触控按钮留位，选中站点先避让，再按目录顺序绘制',()=>{
  const avoid=[{x:118,z:58,w:220,d:90},{x:1020,z:182,w:116,d:342},{x:541,z:411,w:380,d:76}]
  for(const p of places){
    const {items,radius}=callouts({x:-596,z:-208},1,1100,472,570,p,p,places,avoid)
    assert.ok(items.some(pin=>pin.place===p))
    assert.deepEqual(items.map(pin=>pin.place),places.filter(q=>items.some(pin=>pin.place===q)))
    for(const pin of items)for(const rect of avoid){
      const outside=(x:number,z:number,w:number,d:number)=>Math.abs(rect.x-x)>rect.w/2+w||Math.abs(rect.z-z)>rect.d/2+d
      assert.ok(outside(pin.x,pin.z,radius,radius))
      const b=pin.label
      if(b)assert.ok(outside(b.x,b.z,b.w/2,b.d/2))
    }
  }
})
