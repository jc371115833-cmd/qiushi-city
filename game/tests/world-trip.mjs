import assert from 'node:assert/strict'
import {photographDragonfly} from '../areas/huajiachi/tools/pond.mjs'

// These native dialogs sit above the CSS-rotated canvas. Check their local
// x-axis and their visible bounds on a device that cannot lock orientation.
async function checkLandscape(dialog) {
  await dialog.waitFor()
  const aligned=await dialog.evaluate(el=>{
    const css=getComputedStyle(el),box=el.getBoundingClientRect()
    const direction=css.transform==='none'?0:new DOMMatrixReadOnly(css.transform).b
    return {width:innerWidth,height:innerHeight,rotated:direction>.99||css.rotate==='90deg',
      inside:box.left>=-1&&box.top>=-1&&box.right<=innerWidth+1&&box.bottom<=innerHeight+1}
  })
  assert.ok(aligned.width<aligned.height&&aligned.rotated&&aligned.inside,JSON.stringify(aligned))
}

// A clean mobile-capable context lets the same player switch between keyboard,
// mouse and touch. Observe public controls and persisted records only. Nothing
// here depends on dev-only scene access or a hard-coded deployment prefix.
async function openTrip({browser,hosted,origin,analytics},seed){
  const storageState=seed&&{cookies:[],origins:[{
    origin,localStorage:Object.entries(seed).map(([name,value])=>({name,value:JSON.stringify(value)})),
  }]}
  const context=await browser.newContext({
    hasTouch:true,isMobile:true,viewport:{width:844,height:390},deviceScaleFactor:1,
    storageState,
  })
  const errors=[],requests=[]
  async function player(){
    const page=await context.newPage()
    page.setDefaultTimeout(process.env.CI?60000:20000)
    page.on('pageerror',e=>errors.push(e.message))
    page.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())})
    page.on('response',res=>{if(res.status()>=400)errors.push(res.status()+' '+res.url())})
    await page.addInitScript(()=>{
      Element.prototype.requestFullscreen=undefined
      window.addEventListener('pageshow',e=>{window.returnedFromCache=e.persisted})
    })
    const key=name=>page.keyboard.press(name)
    const stored=k=>page.evaluate(name=>JSON.parse(localStorage.getItem(name)),k)
    const profile=()=>stored('qiushi.profile.2')
    const menu=page.locator('dialog[data-world-menu][open]')
    const tab=id=>menu.locator('[data-world-tab="'+id+'"]')
    const ready=async area=>{
      await page.locator('html[data-area="'+area+'"] [data-boot].done').waitFor({state:'attached',timeout:90000})
      assert.deepEqual(errors,[])
    }
    const target=area=>page.locator('[data-boot] [data-destination="'+area+'"]').evaluate(link=>link.href)
    const button=name=>menu.getByRole('button',{name,exact:true})
    const editor=page.locator('#q-avatar[open]')
    const studio=async()=>editor.locator('#q-progress[hidden]').waitFor({state:'attached'})
    const character=async()=>{
      await key('k')
      await studio()
      assert.equal(await menu.count(),0,'K should open the editor directly')
    }
    const selected=async (look,face)=>{
      await studio()
      // The two active cards live on separate pages of the same editor.
      assert.equal(await editor.locator('[data-world-look][aria-pressed=true]').getAttribute('data-world-look'),String(look))
      assert.equal(await editor.locator('[data-base][aria-pressed=true]').getAttribute('data-base'),String(face))
    }
    const change=async({look,face})=>{
      if(face!==undefined){
        await editor.locator('[data-section=characters]').tap()
        await editor.locator('[data-base="'+face+'"]').tap()
      }
      if(look!==undefined){
        await editor.locator('[data-section=clothes]').tap()
        await editor.locator('[data-world-look="'+look+'"]').tap()
      }
    }
    const save=async({conflict=false}={})=>{
      await editor.locator('#q-save').tap()
      if(conflict)await editor.locator('#q-warning').filter({hasText:'另一页'}).waitFor()
      else await editor.waitFor({state:'detached'})
    }
    const cancel=async()=>{
      await key('Escape')
      await editor.waitFor({state:'detached'})
    }
    return {page,key,stored,profile,menu,tab,ready,target,button,editor,character,selected,change,save,cancel}
  }
  function verify(){
    assert.ok(requests.every(url=>url.startsWith(hosted)||(analytics&&url===origin+'/_qiushi')))
    assert.deepEqual(errors,[])
  }
  return {player,verify,close:()=>context.close()}
}

// Inspect the receiver rather than the page's requestfinished event. A
// keepalive request can reach the server after its document has disappeared.
async function checkJourneyReports({analytics,waitForEvents},start){
  if(!analytics)return
  const route=['yuquan','zhoushan','xixi','huajiachi','yuquan']
  const starts=await waitForEvents(e=>e.event==='enter',route.length,start)
  const plays=new Set(starts.map(e=>e.play))
  const ends=await waitForEvents(e=>e.event==='exit'&&plays.has(e.play),route.length-1,start)
  assert.deepEqual(starts.map(e=>e.area),route)
  assert.equal(plays.size,route.length)
  assert.equal(new Set(starts.map(e=>e.visitor)).size,1)
  assert.equal(new Set(starts.map(e=>e.page)).size,route.length)
  for(const play of starts.slice(0,-1)){
    const end=ends.filter(e=>e.play===play.play)
    assert.equal(end.length,1,play.area+' 只能结束一次')
    assert.equal(end[0].area,play.area)
    assert.equal(end[0].page,play.page)
    assert.ok(end[0].seq>play.seq)
  }
  const regatta=await waitForEvents(e=>e.job==='regatta'&&e.play===starts[1].play,2,start)
  assert.deepEqual(regatta.map(e=>e.event).sort(),['job_abort','job_start'])
  assert.equal(regatta[0].attempt,regatta[1].attempt)
  console.log('Travel reports: one visitor, five plays, four exits and one abandoned regatta')
}

export async function testWorldTrip(session){
  const start=session.collected.length
  const trip=await openTrip(session)
  try{
    const {page,key,stored,profile,menu,tab,ready,target,editor,character,selected,change,save,cancel}=await trip.player()
    const show=async (shortcut,id)=>{
      await key(shortcut)
      await tab(id).waitFor()
      assert.equal(await tab(id).getAttribute('aria-pressed'),'true',id+' did not open')
    }
    const dismiss=async()=>{
      await key('Escape')
      await menu.waitFor({state:'detached'})
    }
    const pick=async (area,anchor)=>{
      await show('y','travel')
      await menu.locator('[data-world-area="'+area+'"] [data-world-anchor="'+anchor+'"]').tap()
      await menu.locator('[data-world-depart]').waitFor()
    }
    const go=async (area,anchor,place)=>{
      const href=await target(area)
      const expected=new URL(href)
      expected.searchParams.set('travel',area)
      expected.searchParams.set('anchor',anchor)
      await Promise.all([
        page.waitForRequest(req=>req.isNavigationRequest()&&req.url()===expected.href),
        menu.locator('[data-world-depart]').tap(),
      ])
      await ready(area)
      await page.waitForURL(href,{waitUntil:'commit'})
      assert.equal(await page.locator('#start[open],dialog[data-world-menu][open]').count(),0,'unexpected picker on arrival')
      if(area==='yuquan')await page.locator('#hud').waitFor()
      else await page.locator('#place').filter({hasText:place}).waitFor()
      const p=await profile()
      assert.deepEqual([p.face,p.look,p.keys,p.clock,p.autoTime],['zhixia','qiushi-blue','unified',18,false])
      assert.ok(p.journey.visited.includes(area))
    }
    const firstStation=async area=>{
      const board=page.locator('#adventureBoard[open]')
      await page.setViewportSize({width:390,height:844})
      await page.locator('#stage.rotated').waitFor()
      await page.locator('#missionHub').tap()
      await checkLandscape(board)
      await board.locator('[data-act="start"]').tap()
      // Arrival is already inside the first ring. The game opens the activity
      // after stopping, without a second teleport or a timing assumption.
      await board.locator('.gameTools .clue').tap()
      await checkLandscape(board)
      if(area==='xixi'){
        const letters=await board.locator('.verse span').allInnerTexts()
        assert.ok(letters.length)
        for(const letter of letters)await board.locator('[data-tile]').filter({hasText:letter}).tap()
      }else{
        await photographDragonfly(page)
      }
      await board.locator('[data-act="journal"]').waitFor()
      await checkLandscape(board)
      await board.locator('[data-act="close"]').tap()
      await page.setViewportSize({width:844,height:390})
      await page.locator('#stage.rotated').waitFor({state:'detached'})
      const record=await stored(area+'.adventure.1')
      assert.equal(record.next,1)
      assert.ok(record.best[0]>0)
      return record
    }

    await page.goto(session.hosted,{waitUntil:'domcontentloaded'})
    await ready('yuquan')
    await page.locator('[data-act="start"]:visible').first().tap()
    await page.locator('#hud').waitFor()
    await key('p')
    await page.locator('#photo.recognized').waitFor()
    await key('Space')
    await page.locator('#album img').waitFor()
    await page.locator('#album [data-act="photoBack"]').tap()
    await character()
    assert.equal(await editor.locator('[data-base]').count(),4)
    await change({look:3,face:2})
    await selected(3,2)
    await save()
    await show('t','settings')
    assert.equal(await menu.locator('[data-preference=weather]').getAttribute('aria-pressed'),'true')
    await menu.getByRole('button',{name:'黄昏',exact:true}).click()
    await dismiss()
    await key('f')
    await page.locator('#drive').filter({hasText:'小电驴'}).waitFor()

    await pick('zhoushan','dock')
    const before=page.url()
    // Deny storage only in this isolated document. Retry the same ticket
    // after restoring access. The rider must not be dropped on failure.
    await page.evaluate(()=>{
      const original=Storage.prototype.getItem
      window.allowTravelSave=()=>{Storage.prototype.getItem=original}
      Storage.prototype.getItem=function(name){
        if(name==='qiushi.profile.2')throw new DOMException('storage disabled','SecurityError')
        return original.call(this,name)
      }
    })
    try{
      await menu.locator('[data-world-depart]').tap()
      await menu.locator('.qw-message.qw-warning').waitFor()
      assert.equal(page.url(),before)
      assert.ok(await page.locator('#drive').filter({hasText:'小电驴'}).isVisible())
    }finally{await page.evaluate(()=>window.allowTravelSave())}
    await go('zhoushan','dock','皮划艇码头')
    await page.locator('#action').filter({hasText:'上艇'}).waitFor()
    await character()
    await selected(3,2)
    await cancel()
    await key('j')
    await page.locator('#missionBoard[open] [data-mission="regatta"]').tap()
    await page.locator('#missionHub.tracking').waitFor()
    await key('f')
    await page.locator('#boatCard').waitFor()
    // History restoration discards both drafts on a rotated phone, while
    // preserving the active boat, task, saved outfit and play session.
    await page.setViewportSize({width:390,height:844})
    await page.locator('#stage.rotated').waitFor()
    await page.locator('#hudPause').tap()
    await page.locator('.qs-pause [data-act=anchor]').tap()
    await checkLandscape(page.locator('#start[open]'))
    await page.locator('#choices [data-point="0"]').tap()
    await page.locator('#startCharacter').tap()
    await checkLandscape(editor)
    await selected(3,2)
    await change({look:4})
    await selected(4,2)
    await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})))
    await editor.waitFor({state:'detached'})
    await page.locator('#start[open]').waitFor({state:'detached'})
    assert.equal((await profile()).look,'qiushi-blue')
    await page.locator('#boatCard').waitFor()
    await page.locator('#missionHub.tracking').waitFor()
    await page.setViewportSize({width:844,height:390})
    await page.locator('#stage.rotated').waitFor({state:'detached'})
    await pick('xixi','light')
    await menu.locator('.qw-ticket .qw-warning').waitFor()
    await menu.getByRole('button',{name:'取消',exact:true}).tap()
    await dismiss()
    assert.ok(await page.locator('#boatCard').isVisible())
    assert.ok(await page.locator('#missionHub.tracking').isVisible())
    await pick('xixi','light')
    await go('xixi','light','世纪之光')
    const xixi=await firstStation('xixi')
    await pick('huajiachi','garden')
    await go('huajiachi','garden','植物园')
    const huajiachi=await firstStation('huajiachi')
    await pick('yuquan','gate')
    await go('yuquan','gate')
    await checkJourneyReports(session,start)
    await show('y','travel')
    await tab('journal').tap()
    await menu.locator('.qw-book').filter({hasText:'拾遗 1 / 3'}).waitFor()
    assert.match(await menu.locator('.qw-book').innerText(),/寻荷 1 \/ 3/)
    assert.equal(await menu.locator('.qw-book').getByText('玉泉',{exact:true}).count(),1)
    await dismiss()

    // Some browsers restore a frozen document, others perform a new load.
    // Neither path may replay a consumed ticket or lose a finished station.
    const cached=[]
    for(const [method,area] of [['goBack','huajiachi'],['goForward','yuquan']]){
      await page[method]({waitUntil:'commit',timeout:90000})
      await ready(area)
      cached.push(await page.evaluate(()=>window.returnedFromCache===true))
      assert.equal(new URL(page.url()).searchParams.has('travel'),false)
      assert.equal(await page.locator('dialog[data-world-menu][open] [data-world-depart]').count(),0)
      assert.deepEqual(await stored('xixi.adventure.1'),xixi)
      assert.deepEqual(await stored('huajiachi.adventure.1'),huajiachi)
      assert.ok((await stored('yuquan.v1.journal')).photos.includes(0))
      const result=await profile()
      assert.deepEqual([result.look,result.face],['qiushi-blue','zhixia'])
      assert.deepEqual(result.journey.visited,['yuquan','zhoushan','xixi','huajiachi'])
      assert.ok(result.journey.rides.includes('scooter')&&result.journey.rides.includes('kayak'))
      assert.ok(result.journey.collections.includes('yuquan.photos.0'))
      assert.equal(result.journey.scores['xixi.light'],xixi.best[0])
      assert.equal(result.journey.scores['huajiachi.garden'],huajiachi.best[0])
    }
    trip.verify()
    console.log('World trip: shared outfit, clock, failed save, cancellation, kayak, poem, lotus and photo restored. BFCache:',cached)
  }finally{await trip.close()}
}

// Seed only an isolated browser context. Two actual game tabs edit the same
// profile, then hand the passport to one another to finish the four stages.
export async function testLegacyTrip(session){
  const old={
    'yuquan.v1.journal':{outfit:7,jobs:{finale:{time:200,best:194,medal:1,count:1}},photos:[1]},
    'yuquan.v1.options':{clock:14,autoTime:false,weather:'spring',music:false},
    'zhoushan.explorer.3':{look:1,face:3,anchor:'2',custom:null},
    'xixi.explorer.3':{look:1,face:3,anchor:'1',custom:null},
    'huajiachi.explorer.3':{look:2,face:2,anchor:'1',custom:null},
    'zhoushan.missions.1':{regatta:48.93,beacon:35},
    'zhoushan.tower.1':35,
    'xixi.adventure.1':{best:[91,0,0],next:1,practice:70},
    'huajiachi.adventure.1':{best:[85,0,0],next:1,practice:82},
  }
  const trip=await openTrip(session,old)
  try{
    const home=await trip.player()
    await home.page.goto(session.hosted+'?travel=yuquan&anchor=gate&retain=1#demo',{waitUntil:'domcontentloaded'})
    await home.ready('yuquan')
    await home.selected(10,0)
    assert.equal(await home.editor.locator('[data-base]').count(),4)
    assert.equal(home.page.url(),session.hosted+'?retain=1#demo')
    const first=await home.profile()
    assert.equal(first.choice,'pending')
    assert.deepEqual(await home.stored('yuquan.v1.journal'),old['yuquan.v1.journal'],
      '选择旧形象前，抵达校门和毕业奖励不能提前写回原存档')
    // Playwright may disable native BFCache. Exercise the persisted pageshow
    // handler explicitly as well as the real history trip above.
    await home.page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})))
    await home.selected(10,0)
    assert.equal((await home.profile()).choice,'pending','恢复页面不应替玩家跳过旧形象选择')
    assert.ok(await home.editor.locator('[data-world-look="10"]').isEnabled())
    await home.editor.locator('[data-preset=zhoushan]').tap()
    await home.selected(1,3)
    assert.equal(await home.editor.locator('[data-preset=xixi]').getAttribute('aria-pressed'),'true')
    for(const [name,value] of Object.entries(old))assert.deepEqual(await home.stored(name),value,name)
    await home.editor.getByRole('button',{name:'暂时跳过'}).tap()
    await home.editor.waitFor({state:'detached'})
    assert.equal((await home.profile()).choice,'skipped')
    await home.page.waitForFunction(()=>JSON.parse(localStorage.getItem('yuquan.v1.journal')).intro===true)
    await home.character()
    await home.selected(10,0)
    await home.change({face:2})

    const away=await trip.player()
    await away.page.goto(await home.target('zhoushan')+'?travel=zhoushan&anchor=dock',{waitUntil:'domcontentloaded'})
    await away.ready('zhoushan')
    await away.character()
    await away.selected(1,3)
    await away.save()
    assert.equal((await home.profile()).choice,'shared')
    await home.page.bringToFront()
    await home.save({conflict:true})
    assert.equal((await home.profile()).look,'songfeng')
    await home.cancel()
    await home.character()
    await home.selected(1,3)

    // Edit from the local picker while the other tab updates preferences.
    // A conflicting outfit must preserve both drafts and never move us.
    await away.page.bringToFront()
    await away.key('Escape')
    await away.page.locator('.qs-pause [data-act="anchor"]').tap()
    const picker=away.page.locator('#start[open]')
    await picker.locator('#choices [data-point="0"]').tap()
    await picker.locator('#startCharacter').tap()
    await away.selected(1,3)
    await away.change({look:3})
    await home.page.bringToFront()
    await home.cancel()
    await home.key('t')
    await home.button('阵雨').tap()
    await home.button('春樱').tap()
    await home.tab('character').tap()
    await home.selected(1,3)
    await home.change({look:10,face:2})
    await home.save()
    await home.menu.waitFor()
    await away.page.bringToFront()
    await away.selected(3,3)
    await away.save({conflict:true})
    await away.selected(3,3)
    assert.equal((await away.profile()).look,'graduation')
    await away.cancel()
    assert.equal(await picker.locator('#choices [data-point="0"]').getAttribute('aria-pressed'),'true')
    await picker.locator('#startCharacter').tap()
    await away.selected(10,2)
    await away.cancel()
    await picker.locator('#back').tap()
    await away.page.locator('#place').filter({hasText:'皮划艇码头'}).waitFor()
    await away.key('t')
    await home.page.bringToFront()

    // Keep both settings pages open. A storage event or a background save
    // must not turn the old choice on screen into a silent overwrite.
    await home.tab('settings').tap()
    await home.menu.locator('[data-preference=weather]').tap()
    await home.button('山雾').waitFor()
    await away.page.bringToFront()
    await away.button('阵雨').tap()
    assert.equal((await away.profile()).weather,'rain')
    await home.page.bringToFront()
    await home.button('山雾').tap()
    await home.menu.locator('.qw-message.qw-warning').filter({hasText:'另一页面'}).waitFor()
    assert.equal(await home.button('阵雨').getAttribute('aria-pressed'),'true')
    assert.equal((await home.profile()).weather,'rain')
    await home.button('春樱').tap()
    assert.equal((await away.profile()).weather,'spring')
    await home.tab('journal').tap()
    await home.button('盖章').tap()
    await home.button('前往舟山').waitFor()
    await home.page.close()

    await away.page.bringToFront()
    await away.key('Escape')
    for(const [area,name,place] of [['zhoushan','舟山','皮划艇码头'],['xixi','西溪','世纪之光'],['huajiachi','华家池','植物园']]){
      if(area!=='zhoushan'){
        await away.button('前往'+name).tap()
        await away.menu.locator('[data-world-depart]').tap()
        await away.ready(area)
      }
      await away.page.locator('#place').filter({hasText:place}).waitFor()
      await away.character()
      await away.selected(10,2)
      await away.cancel()
      await away.key('9')
      await away.button('盖章').tap()
    }
    assert.match(await away.menu.innerText(),/四校信使/)
    const p=await away.profile()
    assert.deepEqual([p.look,p.face,p.clock,p.autoTime,p.weather,p.music],['graduation','zhixia',14,false,'spring',false])
    assert.deepEqual(p.presets,first.presets)
    assert.deepEqual(p.journey.stamps,['campus-letter','six-gates','first-poem','first-lotus'])
    assert.equal(p.journey.times['zhoushan.beacon'],35)
    assert.equal(p.journey.scores['xixi.practice'],70)
    // A real Yuquan play session can add hours, badges and default fields.
    for(const [name,value] of Object.entries(old)){
      const current=await away.stored(name)
      if(name==='yuquan.v1.journal'){
        for(const [key,v] of Object.entries(value))assert.deepEqual(current[key],v,key)
      }else assert.deepEqual(current,value,name)
    }
    trip.verify()
    console.log('Legacy trip: old presets, skip, two-tab outfit and weather conflicts, graduation jacket and four stamps verified.')
  }finally{await trip.close()}
}
