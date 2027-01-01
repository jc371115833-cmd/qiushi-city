import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {notices,readAreas} from '../tools/areas.mjs'
import {startSession} from '../tools/live.mjs'
import {checkPhoto} from './photo.mjs'

// Some engines keep the original contacts when the OS takes over from CSS
// rotation. A stale move cannot steer again until the player touches down.
async function checkHeldRotation(page,yuquan=false){
  const cdp=await page.context().newCDPSession(page)
  const pad=yuquan?'#stick':'#joystick'
  const stage=yuquan?'#viewport':'#stage'
  const stop=yuquan?'#actions [data-key=Space]':'#brake'
  const touch=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
  const point=async(selector,id)=>{
    const r=await page.locator(selector).boundingBox()
    return {id,x:r.x+r.width/2,y:r.y+r.height/2}
  }
  const released=async()=>{
    assert.equal(await page.locator(pad+'.active,'+stop+'.held').count(),0)
    assert.equal(await page.locator(pad).evaluate(el=>el.firstElementChild.style.transform),'')
  }
  try{
    const stick=await point(pad,1),brake=await point(stop,2)
    await touch('touchStart',[stick,brake])
    await touch('touchMove',[{...stick,x:stick.x+34},brake])
    await page.locator(pad+'.active').waitFor()
    await page.locator(stop+'.held').waitFor()
    await page.setViewportSize({width:844,height:390})
    await page.locator(stage+':not(.rotated)').waitFor()
    await released()
    await touch('touchMove',[await point(pad,1),await point(stop,2)])
    await released()
    await touch('touchEnd',[])
    await touch('touchStart',[await point(pad,3)])
    await page.locator(pad+'.active').waitFor()
    await touch('touchEnd',[])
    await released()
  }finally{
    await cdp.detach()
  }
  await page.setViewportSize({width:390,height:844})
  await page.locator(stage+'.rotated').waitFor()
}

// Exercise the same public controls in Vite and in both production packages.
// A rotated portrait phone also catches native dialogs that escape the stage.
export async function testInterface({browser,hosted,catalog,analytics,waitForEvents,collected},only=[]){
  for(const area of catalog.areas){
    if(only.length&&!only.includes(area.id))continue
    const start=collected?.length??0
    const reports=(event,count=1)=>waitForEvents(e=>e.area===area.id&&e.event===event,count,start)
    const context=await browser.newContext({
      viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:1,
    })
    const page=await context.newPage()
    page.setDefaultTimeout(process.env.CI?90000:25000)
    const errors=[]
    page.on('pageerror',err=>errors.push(err.message))
    page.on('response',r=>{if(r.status()>=400)errors.push([r.status(),r.url()])})
    const at=selector=>page.locator(selector)
    const tap=selector=>at(selector).tap()
    const key=name=>page.keyboard.press(name)
    const closed=selector=>at(selector).waitFor({state:'hidden'})
    const passport=area.id==='yiwu',mountain=area.id==='zhijiang',lake=area.id==='haining'
    const title='#title [data-act=start]'
    const titlePanel='#title'
    const radar='.hud-radar'
    const pauseButton=area.id==='yuquan'?'.hud-tools [aria-label="暂停 Esc"]':'#hudPause'
    const pause='.qs-pause:visible'
    const atlas='#atlas'
    const world='dialog[data-world-menu][open]'
    const visible=selector=>at(selector).waitFor()
    const studio='#q-avatar[open]'
    const clothes=async()=>{
      await tap('#startCharacter')
      await tap(studio+' [data-section=clothes]')
      await visible(studio+' .q-looks')
    }
    const cancelClothes=async()=>{
      await key('Escape')
      await closed(studio)
      await visible('#startCharacter')
    }
    const hold=async selector=>{
      await visible(selector)
      await hit(selector)
      const box=await at(selector).boundingBox()
      await page.mouse.move(box.x+box.width/2,box.y+box.height/2)
      await page.mouse.down()
      try{await visible(selector+'.held')}
      finally{await page.mouse.up()}
      await closed(selector+'.held')
    }
    const hit=async selector=>{
      for(const target of selector.split(',')){
        assert.ok(await at(target).count(),area.id+' 缺少控件 '+target)
      }
      const covered=await at(selector).evaluateAll(els=>els.filter(el=>{
        const r=el.getBoundingClientRect()
        return !r.width||!r.height||!el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
      }).map(el=>el.id||el.getAttribute('aria-label')||el.outerHTML.slice(0,60)))
      assert.deepEqual(covered,[],area.id+' '+selector)
    }
    try{
      if(lake)await page.addInitScript(()=>localStorage.setItem('qiushi.last-area.1','yuquan'))
      if(area.id==='yuquan')await page.addInitScript(()=>{
        // Observe the real audio elements without changing their playback.
        window.campusAudio=[]
        window.Audio=new Proxy(window.Audio,{construct(target,args){
          const audio=new target(...args)
          window.campusAudio.push(audio)
          return audio
        }})
      })
      await page.addInitScript(()=>{Element.prototype.requestFullscreen=undefined})
      await page.goto(hosted+area.path.slice(1),{waitUntil:'domcontentloaded',timeout:90000})
      await at(lake?'[data-boot][hidden]':'[data-boot].done').waitFor({state:'attached',timeout:90000})
      await visible(title)
      const seal=area.shortName??area.name.replace(/校区$/,'')
      assert.equal(await at('#title .seal').textContent(),seal)
      await at(title).focus()
      await key('t')
      await visible(world+' [data-preference=weather][aria-pressed=true]')
      await key('Escape')
      await closed(world)
      if(lake){
        // In the analytics package, the survey makes a third footer action.
        // Wrapping it on a small phone used to cover the resume shortcut.
        await page.setViewportSize({width:320,height:480})
        await page.evaluate(()=>document.fonts.ready)
        await hit('#title [data-home-resume],#title .home-foot button')
        assert.ok(await at('#title [data-home-resume]').evaluate(el=>
          el.getBoundingClientRect().bottom<=document.querySelector('#title .home-foot').getBoundingClientRect().top
        ),'海宁标题页底部的按钮不能遮挡继续上次')
        await page.setViewportSize({width:390,height:844})
        await tap('#title [data-act=settings]')
        await at(world+' input[name=volume]').evaluate(input=>{
          input.value='15'
          input.dispatchEvent(new Event('change',{bubbles:true}))
        })
        await key('Escape')
        await closed(world)
        const volume=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('qiushi.profile.2')).volume)
        assert.equal(await volume(),.15)
        await tap('#title [data-act=mute]')
        assert.equal(await volume(),0)
        await tap('#title [data-act=mute]')
        assert.equal(await volume(),.15,'海宁解除静音应恢复玩家设置的音量')
      }
      if(passport){
        await hit('#title .home-tools button:not([hidden]),#title .home-options button')
        await tap('#title #chooseLanguage')
        await tap('#title [data-act=settings]')
        await visible(world+' [data-world-tab=settings][aria-pressed=true]')
        await key('Escape')
        await closed(world)
        await visible(title)
        assert.match(await at('#begin span').textContent(),/Play/)
        await tap('#title #chooseLanguage')
      }
      if(analytics){
        await reports('view')
        assert.equal(collected.slice(start).filter(e=>e.area===area.id&&e.event==='enter').length,0)
      }
      if(area.id!=='yuquan'){
        await tap('#title [data-act=credits]')
        const licence=at('dialog[data-home-sheet][open] a[download="YUQUAN.txt"]')
        await licence.waitFor()
        assert.equal(await licence.evaluate(async link=>(await fetch(link.href)).text()),notices(catalog))
        await tap('dialog[data-home-sheet][open] button[aria-label="返回主菜单"]')
        await closed('dialog[data-home-sheet][open]')
      }
      await tap('#title [data-home-setup]')
      if(area.id==='yuquan'){
        const sheet='dialog[data-home-sheet][open]'
        await tap(sheet+' input[type=checkbox]')
        await clothes()
        await cancelClothes()
        assert.equal(await at(sheet+' input[type=checkbox]').isChecked(),false,'换装不应重置起点页的屏幕方向')
        await key('Escape')
        await closed(sheet)
      }
      if(area.id!=='yuquan'&&!lake){
        await page.setViewportSize({width:320,height:480})
        await hit(mountain?'#begin,#wide,#back,#startCharacter':'#startCharacter,#begin,#wide,#start [data-switch-area]')
        await page.setViewportSize({width:390,height:844})
      }
      if(lake){
        assert.equal(await at('#activity [data-spawn]').count(),18)
        await visible('#activity [data-spawn=bay]')
        await tap('#activity [data-spawn=bridge]')
        await visible('#activity [data-spawn=bridge][aria-pressed=true]')
        await clothes()
        await cancelClothes()
        await visible('#activity [data-spawn=bridge][aria-pressed=true]')
        await tap('#activity [data-close]')
        await visible(title)
      }else if(area.id!=='yuquan'){
        if(mountain){
          await visible('#setup #choices')
          assert.equal(await at('#choices [data-point]').count(),32)
          const picked=at('#choices [aria-pressed=true]')
          const look=at(studio+' [data-world-look][aria-pressed=true]')
          const start=await picked.getAttribute('data-spawn')
          await tap('#choices [data-spawn=main]')
          await clothes()
          const before=await look.getAttribute('data-world-look')
          await at(studio+' [data-world-look][aria-pressed=false]:enabled').first().tap()
          assert.notEqual(await look.getAttribute('data-world-look'),before)
          await cancelClothes()
          assert.equal(await picked.getAttribute('data-spawn'),'main')
          await tap('#back')
          await visible(title)
          await tap('#title [data-home-setup]')
          assert.equal(await picked.getAttribute('data-spawn'),start)
          await clothes()
          assert.equal(await look.getAttribute('data-world-look'),before)
          await cancelClothes()
        }
        if(passport){
          assert.equal(await at('#choices [data-point]').count(),17)
          await hit('#studio #chooseLanguage,#startCharacter')
        }
        await visible('#choices button[data-point="0"]')
        await at('#choices button[data-point="0"]').tap({trial:true})
        const last=at('#chart [data-point]').last()
        if(await last.isVisible()){
          await last.focus()
          await key('Space')
          const selected=at('#choices [aria-pressed="true"]')
          assert.equal(await selected.getAttribute('data-point'),await last.getAttribute('data-point'))
          assert.ok(await selected.evaluate(row=>{
            const a=row.getBoundingClientRect(),b=row.parentElement.getBoundingClientRect()
            return a.top>=b.top-1&&a.bottom<=b.bottom+1
          }),'点选起点图钉后应看得到对应列表项')
        }
        const reward=at(studio+' [data-world-look="10"]')
        await clothes()
        assert.ok(await reward.isDisabled())
        assert.match(await reward.getAttribute('title'),/玉泉完成毕业巡游/)
        await cancelClothes()
        await tap('#back')
        await visible(title)
        // Another tab finishes the finale. Reopening the shared editor must
        // unlock the jacket and replace its lock message in either language.
        await page.evaluate(()=>localStorage.setItem('yuquan.v1.journal',
          JSON.stringify({jobs:{finale:{time:200,best:194,count:1,medal:1}}})))
        for(const [index,label] of (passport?['毕业限定','Graduation','毕业限定']:['毕业限定']).entries()){
          if(index)await tap('#title #chooseLanguage')
          await tap('#title [data-home-setup]')
          await clothes()
          assert.ok(await reward.isEnabled())
          assert.equal(await reward.getAttribute('title'),null)
          assert.equal(await reward.locator('span').textContent(),label)
          await cancelClothes()
          await tap('#back')
          await visible(title)
        }
      }
      await tap(title)
      await closed(titlePanel)
      await visible('.rotated #hud '+radar)
      assert.equal(await page.evaluate(()=>!!document.pointerLockElement),false,'触屏进入不能锁定鼠标')
      await hit('.hud-radar,.hud-tools [aria-label="暂停 Esc"],.hud-tools [aria-label="拍照 P"]')
      await hit('[data-gesture=wave],[data-gesture=punch],[data-gesture=kick]')
      await tap('[data-gesture=wave]')
      await hold(area.id==='yuquan'?'#actions [data-key=ShiftLeft]':'#run')
      if(area.id!=='yuquan'){
        assert.equal(await at('#run').getAttribute('aria-pressed'),'false')
        assert.match(await at('#prompt .prompt-card').first().textContent(),/方向键.*移动鼠标|arrows.*Move mouse/)
        assert.match(await at('#prompt .hud-gesture').textContent(),/摇杆.*拖动|stick.*Drag/)
      }
      const primary=at('#touch-bar > [data-hud-action]')
      assert.deepEqual(await primary.evaluateAll(rows=>rows.map(row=>row.dataset.hudAction)),['perspective','garage','reset'])
      await hit('#touch-bar > button')
      await tap('#hudMore')
      await visible('#hudShortcuts:not([hidden])')
      await hit('#hudShortcuts button')
      assert.equal(await at('#hudMore').getAttribute('aria-expanded'),'true')
      await key('Escape')
      await closed('#hudShortcuts')
      assert.equal(await at('#hudMore').getAttribute('aria-expanded'),'false')
      assert.equal(await at(pause).count(),0,'关闭快捷操作不应进入暂停')
      await tap('#hudMore')
      await tap('#hudShortcuts [data-hud-action=character]')
      await visible(studio+' [data-section=characters]')
      await closed('#hudShortcuts')
      await closed(world)
      await key('Escape')
      await closed(studio)
      await closed(pause)
      if(mountain){
        await tap('#hudMore')
        await tap('#personal')
        await visible('#setup[data-playing] #choices')
        await hit('#back,#begin')
        await tap('#back')
        await closed('#setup')
        await visible('.rotated #hud '+radar)
        await tap('#touch-bar [data-hud-action=perspective]')
        await visible('#hud[data-view="2"]')
        await tap('#touch-bar [data-hud-action=reset]')
        await visible('#hud[data-view="1"]')
        await tap('#touch-bar [data-hud-action=garage]')
        await tap('[data-local-garage]')
        await visible('#fleetTab[aria-pressed=true]')
        await key('Escape')
        await closed(atlas)
      }
      await tap('#clock')
      await visible(world+' [data-world-tab=settings][aria-pressed=true]')
      await visible(world+' [data-preference=weather][aria-pressed=true]')
      await key('Escape')
      await closed(world)
      await at(pauseButton).focus()
      await key('Space')
      await visible(pause)
      await key('Escape')
      await closed(pause)
      await tap(pauseButton)
      await visible(pause)
      if(analytics){
        const [play]=await reports('enter')
        const [suspended]=await reports('pause')
        assert.equal(suspended.play,play.play)
      }
      assert.deepEqual(await at(pause+' .qp-grid button').evaluateAll(bs=>bs.map(b=>b.hasAttribute('data-workshop')?'workshop':b.dataset.act)),
        ['map','missions','world.travel','world.character','world.garage','workshop','world.journal','world.settings','how'])
      await hit(pause+' .qp-grid button')
      await tap(pause+' [data-act="world.settings"]')
      await visible(world+' [data-preference=display][aria-pressed=true]')
      await key('t')
      await visible(world+' [data-preference=weather][aria-pressed=true]')
      await key('Escape')
      await visible(pause)
      await key('t')
      await visible(world+' [data-preference=weather][aria-pressed=true]')
      await key('Escape')
      await visible(pause+' [data-act="world.settings"]:focus')
      await tap(pause+' [data-act=map]')
      await visible(atlas)
      await hit('#landmarkTab,#buildingTab,#fleetTab,[data-map-panel],[data-map-travel],.atlas-close')
      // A phone held either way may have only 480 × 320 CSS pixels.
      // Check the actual hit target after each landscape layout settles.
      for(const [width,height] of [[480,320],[320,480],[390,844]]){
        await page.setViewportSize({width,height})
        await page.waitForFunction(([w,h])=>{
          const box=document.querySelector('#atlas')
          const portrait=innerHeight>innerWidth
          const rotated=!!document.querySelector('#stage.rotated,#viewport.rotated')
          return rotated===portrait&&box.clientWidth>w*.78&&box.clientWidth<=w&&box.clientHeight<=h
        },[Math.max(width,height),Math.min(width,height)])
        await hit('#atlas .atlas-head button,#atlas #find-open,#map-tools button:not([hidden])')
      }
      await tap('#buildingTab')
      await visible('#entryList button >> nth=0')
      await tap('#fleetTab')
      await visible('#fleet button >> nth=0')
      if(lake)assert.equal(await at('#fleet button[data-row]').count(),10)
      await tap('#landmarkTab')
      await tap('#find-open')
      await at('#find-query').fill('qszzzz-no-match')
      await visible('#find-rows .find-empty')
      await key('Escape')
      assert.equal(await at('#find-query').inputValue(),'')
      await visible('#find-rows [aria-selected=true]')
      await key('ArrowDown')
      await key('Enter')
      await closed('#find-area')
      await visible('#map-box strong')
      for(const act of ['zoomIn','zoomOut','locate','mapHome'])await tap('#map-tools [data-act='+act+']')
      if(mountain){
        await tap('#places [data-id=bridge]')
        await at('#map-box strong').filter({hasText:'情人桥'}).waitFor()
        await at('#map-box [data-act=travel]').tap({trial:true})
      }else if(lake){
        assert.equal(await at('#places button[data-row]').count(),18)
        await visible('#places button[data-id=bay]')
        await tap('#find-open')
        await at('#find-query').fill("Qi'er")
        await at('#find-rows [data-row]').filter({hasText:'启尔桥'}).tap()
        await at('#map-box strong').filter({hasText:'启尔桥'}).waitFor()
        await at('#map-box [data-act=travel]').tap({trial:true})
      }
      await tap('[data-map-travel]')
      await visible(world+' [data-world-tab=travel][aria-pressed=true]')
      await key('ArrowRight')
      await visible(world+' [data-world-tab=journal][aria-pressed=true]')
      await key('ArrowLeft')
      await visible(world+' [data-world-tab=travel][aria-pressed=true]')
      await key('k')
      await visible(studio)
      await key('Escape')
      await closed(studio)
      await visible(world+' [data-world-tab=travel][aria-pressed=true]')
      if(catalog.areas.length>1){
        await tap('[data-invite-open]')
        await visible('[data-invite-area]')
        assert.equal(await at('[data-invite-area]').inputValue(),area.id)
        assert.ok(await at('[data-invite-copy]').isHidden()&&await at('[data-invite-share]').isHidden())
        await at('.qw-invite img').evaluate(img=>img.decode())
        await hit('[data-invite-area],[data-invite-stop],[data-invite-save]')
        await key('Escape')
        await visible('[data-invite-open]')
      }
      await key('Escape')
      await closed(world)
      await closed(atlas)
      await checkPhoto(page,area)

      // A preview must never teleport, accept a task or erase a manual route.
      await key('m')
      await visible(atlas)
      await tap('#landmarkTab')
      // Directory order changes with progress. Pick a destination outside
      // the arrival radius so the route stays active after closing the board.
      const distant=at('#places button[data-row]').filter({has:at('em').filter({hasText:/^\d{3,} m$/})}).first()
      await distant.tap()
      await visible('#map-box [data-act=travel]')
      await tap('#map-box [data-act=route]')
      await closed(atlas)
      const tasks='#hud .hud-task:not(.hud-route)'
      const route='#hud .hud-route'
      const board='.task-board:visible'
      await visible(route)
      await visible(tasks)
      await hit(tasks+','+route)
      await tap(tasks)
      await visible(board)
      const pick=at(board+' [data-task-pick][aria-pressed=false]').first()
      await pick.waitFor()
      const selected=await pick.getAttribute('data-task-pick')
      await pick.tap()
      await visible(board+' [data-job="'+selected+'"]')
      await hit(board+' .tb-actions button:visible')
      const steps=at(board+' .tb-route')
      if(await steps.count()){
        const previous=await steps.evaluate(el=>el.open)
        await steps.locator('summary').focus()
        await key('Enter')
        assert.equal(await steps.evaluate(el=>el.open),!previous,'展开步骤不应接取任务')
      }
      await key('Escape')
      await closed(board)
      await tap(route)
      await visible(atlas)
      await tap('#map-tools [data-act=fitTrip]')
      await tap('#map-box [data-act=unpin]')
      await key('Escape')
      await closed(atlas)
      await closed(route)
      await key('j')
      await visible(board)
      await key('Escape')
      await closed(board)
      // A rotated phone must leave all riding actions reachable. A held
      // boost or brake must be released before the next walk starts.
      await key('b')
      if(area.id==='yuquan'){
        await tap('[data-borrow=bike]')
        await visible('#drive .gauge')
        await checkHeldRotation(page,true)
        await tap('#actions [data-key=KeyF]')
        await closed('#drive .gauge')
      }else{
        await tap('[data-local-garage]')
        await visible('#fleetTab[aria-pressed=true]')
        await at('#fleet button[data-status=单车]').first().tap()
        await tap('#map-box [data-act=travel]')
        await closed(atlas)
        // The mountain shuttle menu boards a bike as part of the transfer.
        if(!mountain)await at('#indoor .hud-interaction').filter({hasText:'骑单车'}).tap()
        await visible('#hud.riding-bike')
        const buttons=['#run','#brake','#action']
        for(const id of buttons)await visible(id)
        await hit(buttons.join(','))
        assert.equal(await at('#rideStatus .fuel i').count(),14)
        for(const id of buttons.slice(0,2))await hold(id)
        await checkHeldRotation(page)
        await tap('#action')
        await closed('#hud.riding-bike')
        assert.equal(await at('#run').getAttribute('aria-pressed'),'false')
      }
      await page.setViewportSize({width:1024,height:600})
      await closed('.rotated')
      await key('h')
      const guide=mountain?'#guide-settings':passport?'#guideLanguage':'.guide .key-card >> nth=0'
      await visible(guide)
      const intro=at('.welcome:visible')
      await intro.waitFor()
      const controls=at('.key-card:visible')
      await controls.first().waitFor()
      assert.equal(await intro.count(),1)
      const overflow=await intro.evaluate(node=>{
        const panel=node.closest('#panel, #guide')
        return panel?panel.scrollWidth-panel.clientWidth:Infinity
      })
      assert.ok(overflow<=1,area.id+' 操作指南超出面板 '+overflow+'px')
      assert.ok((await controls.first().innerText()).trim().length>4)
      await key('Escape')
      await closed(guide)
      await intro.waitFor({state:'hidden'})
      if(lake){
        await key('j')
        await visible(board+' [data-task-pick=bridge]')
        assert.equal(await at(board+' [data-task-pick]').count(),3)
        await key('Escape')
        await closed(board)
      }else if(mountain){
        await key('j')
        await tap('[data-task-pick=sketch]')
        await tap('#sketchbook')
        await visible('#panel [data-house=green]')
        await key('Escape')
        await closed('#shade')
      }
      await key('i')
      await visible('#buildingTab[aria-pressed=true]')
      await key('Escape')
      await closed(atlas)
      await key('Escape')
      await visible(pause)
      await key('k')
      await visible(studio+' [data-section=characters]')
      await closed(world)
      await key('Escape')
      await closed(studio)
      await visible(pause)
      await key('Escape')
      await closed(pause)
      if(area.id==='yuquan'){
        assert.ok(await page.evaluate(()=>window.campusAudio.some(audio=>audio.loop&&!audio.paused)),
          '从角色页返回暂停再继续游戏后，玉泉环境声仍被挂起')
      }
      assert.equal(await page.evaluate(()=>!!document.activeElement?.closest('dialog:not([open])')),false,
        '关闭手册后焦点不能滞留在隐藏的按钮上')
      await key('Escape')
      await tap(pause+' [data-act=leave]')
      await key('Escape')
      await visible(pause+' .qp-resume')
      await tap(pause+' [data-act=leave]')
      await tap(pause+' [data-act=exit]')
      await visible(title)
      await tap(title)
      await closed(titlePanel)
      await visible('#hud '+radar)
      assert.equal(await page.evaluate(()=>localStorage.getItem('qiushi.last-area.1')),area.id)
      if(analytics){
        const starts=await reports('enter',2)
        const exits=await reports('exit')
        assert.equal(starts.length,2,'返回标题后只开启一局')
        assert.equal(exits.length,1)
        assert.equal(starts[0].play,exits[0].play)
        assert.notEqual(starts[0].play,starts[1].play)
      }
      if(area.id==='yuquan'){
        // Some embedded browsers won't let the game clean an arrival URL.
        // Re-entering from the title must still respect a new explicit choice.
        await page.addInitScript(()=>{
          history.replaceState=()=>{throw new DOMException('Unavailable','SecurityError')}
        })
        const verifyArrival=async (from,point)=>{
          if(!analytics)return
          const [start]=await waitForEvents(e=>e.area==='yuquan'&&e.event==='enter',1,from)
          const visiting=e=>e.play===start.play&&e.event==='place'
          await waitForEvents(e=>visiting(e)&&e.place===point,1,from)
          assert.deepEqual(collected.slice(from).filter(visiting).map(e=>e.place),[point])
        }
        const library=collected?.length??0
        const url=hosted+area.path.slice(1)+'?travel=yuquan&anchor=library'
        await page.goto(url,{waitUntil:'domcontentloaded'})
        await at('[data-boot].done').waitFor({state:'attached',timeout:90000})
        await at('#district').filter({hasText:'图书馆'}).waitFor()
        await verifyArrival(library,4)
        assert.equal(page.url(),url)
        await key('Escape')
        await tap(pause+' [data-act=leave]')
        await tap(pause+' [data-act=exit]')
        await tap('#title [data-home-setup]')
        const stadium=collected?.length??0
        await tap('[data-home-point=stadium]')
        await at('#district').filter({hasText:'田径场'}).waitFor()
        await verifyArrival(stadium,8)
        assert.equal(page.url(),url)
      }
      assert.deepEqual(errors,[])
      console.log('Shared home, controls, navigation, tasks, camera, pause and resume',area.id)
    }catch(error){
      console.error(area.id,errors,await page.locator('dialog[open],#panel:visible').evaluateAll(bs=>bs.map(b=>[b.id,b.className,b.innerText.slice(0,125)])))
      throw error
    }finally{await context.close()}
  }
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const catalog=readAreas(),only=process.argv.slice(2)
  for(const id of only)assert.ok(catalog.areas.some(a=>a.id===id),'未登记的校区 '+id)
  const {browser,base,close}=await startSession(catalog.home)
  try{await testInterface({browser,hosted:base,catalog},only)}
  finally{await close()}
}
