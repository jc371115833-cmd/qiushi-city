import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {notices,readAreas} from '../tools/areas.mjs'
import {startSession} from '../tools/live.mjs'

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
    const title=passport?'#begin':'#title [data-act=start]'
    const titlePanel=passport?'#start':'#title'
    const radar='.hud-radar'
    const pauseButton='.hud-tools [aria-label="暂停 Esc"]'
    const pause='.qs-pause:visible'
    const atlas='#atlas'
    const world='dialog[data-world-menu][open]'
    const visible=selector=>at(selector).waitFor()
    const hit=async selector=>{
      const covered=await at(selector).evaluateAll(els=>els.filter(el=>{
        const r=el.getBoundingClientRect()
        return !r.width||!r.height||!el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
      }).map(el=>el.id||el.getAttribute('aria-label')||el.outerHTML.slice(0,60)))
      assert.deepEqual(covered,[],area.id+' '+selector)
    }
    try{
      await page.addInitScript(()=>{Element.prototype.requestFullscreen=undefined})
      await page.goto(hosted+area.path.slice(1),{waitUntil:'domcontentloaded',timeout:90000})
      await at(lake?'[data-boot][hidden]':'[data-boot].done').waitFor({state:'attached',timeout:90000})
      await visible(title)
      if(passport)assert.equal(await at('#choices [data-point]').count(),17)
      else if(mountain)assert.equal(await at('#choices [data-point]').count(),32)
      else assert.ok((await at('#title .seal').textContent()).includes(area.name.replace(/校区$/,'')))
      if(analytics){
        await reports('view')
        assert.equal(collected.slice(start).filter(e=>e.area===area.id&&e.event==='enter').length,0)
      }
      if(lake){
        await tap('#title [data-act=credits]')
        const [licence]=await Promise.all([page.waitForEvent('download'),tap('#licence')])
        assert.equal(await readFile(await licence.path(),'utf8'),notices(catalog))
        await tap('#activity [data-close]')
        await tap('#title [data-home-setup]')
        assert.equal(await at('#activity [data-spawn]').count(),17)
        await tap('#activity [data-spawn=bridge]')
        await visible('#activity [data-spawn=bridge][aria-pressed=true]')
        await tap('#activity [data-close]')
        await visible(title)
      }else if(area.id!=='yuquan'&&!passport){
        await tap('#title [data-act=credits]')
        const licence=at('dialog[data-home-sheet][open] a[download="YUQUAN.txt"]')
        await licence.waitFor()
        assert.equal(await licence.evaluate(async link=>(await fetch(link.href)).text()),notices(catalog))
        await tap('dialog[data-home-sheet][open] button[aria-label="返回主菜单"]')
        await closed('dialog[data-home-sheet][open]')
        await tap('#title [data-home-setup]')
        await visible('#choices button[data-point="0"]')
        await at('#choices button[data-point="0"]').tap({trial:true})
        const reward=at('#looks [data-look="10"]')
        assert.ok(await reward.isDisabled())
        await tap('#back')
        await visible(title)
        // Emulate another tab finishing the finale in this isolated save.
        await page.evaluate(()=>localStorage.setItem('yuquan.v1.journal',
          JSON.stringify({jobs:{finale:{time:200,best:194,count:1,medal:1}}})))
        await tap('#title [data-home-setup]')
        assert.ok(await reward.isEnabled())
        assert.equal(await reward.getAttribute('title'),null)
        await tap('#back')
        await visible(title)
      }
      await tap(title)
      await closed(titlePanel)
      await visible('.rotated #hud '+radar)
      await hit('.hud-radar,.hud-tools [aria-label="暂停 Esc"],.hud-tools [aria-label="拍照 P"]')
      await tap('#clock')
      await visible(world+' [data-world-tab=settings][aria-pressed=true]')
      await key('Escape')
      await closed(world)
      await tap(pauseButton)
      await visible(pause)
      if(analytics){
        const [play]=await reports('enter')
        const [suspended]=await reports('pause')
        assert.equal(suspended.play,play.play)
      }
      assert.deepEqual(await at(pause+' .qp-grid button').evaluateAll(bs=>bs.map(b=>b.dataset.act)),
        ['map','missions','world.character','garage','world.journal','world.travel','world.settings','how'])
      await hit(pause+' .qp-grid button')
      await tap(pause+' [data-act=map]')
      await visible(atlas)
      if(mountain){
        await visible('#places [data-id=bridge]')
        await tap('#places [data-id=bridge]')
        await at('#map-box strong').filter({hasText:'情人桥'}).waitFor()
        await at('#travel[aria-label*="情人桥"]').tap({trial:true})
      }
      if(!lake)await hit('#landmarkTab,#buildingTab,#fleetTab,[data-map-panel],[data-map-travel],.atlas-close')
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
        await hit(lake?'#atlas header button,#findPlace,#go,#plan':'#atlas .atlas-head button,#atlas #find-open,#map-tools button:not([hidden])')
      }
      if(lake){
        await tap('#vehicles')
        assert.equal(await at('.hn-stops button').count(),10)
        await tap('#stops')
        assert.equal(await at('.hn-stops button').count(),17)
        await at('#findPlace').fill('qszzzz-no-match')
        assert.ok(await at('#go').isDisabled())
        await at('#findPlace').fill("Qi'er")
        await tap('#atlas [data-place=bridge]')
        await at('.hn-target strong').filter({hasText:'启尔桥'}).waitFor()
        await tap('#worldTravel')
      }else{
        await tap('#buildingTab')
        await visible('#entryList button >> nth=0')
        await tap('#fleetTab')
        await visible('#fleet button >> nth=0')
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
        await tap('[data-map-travel]')
      }
      await visible(world+' [data-world-tab=travel][aria-pressed=true]')
      await key('Escape')
      await closed(world)
      await closed(atlas)
      await page.setViewportSize({width:1024,height:600})
      await closed('.rotated')
      await key('h')
      const guide=lake?'#activity #panel-label':mountain?'#quality':passport?'#guideLanguage':'.guide .key-card >> nth=0'
      await visible(guide)
      await key('Escape')
      await closed(guide)
      if(lake){
        await key('j')
        await visible('#activity [data-light="0"]')
        assert.equal(await at('#activity [data-light]').count(),3)
        await key('Escape')
        await closed('#activity')
      }else if(mountain){
        await key('j')
        await visible('#sketchbook')
        await key('Escape')
        await closed('#shade')
      }else{
        await key('i')
        await visible('#buildingTab[aria-pressed=true]')
        await key('Escape')
        await closed(atlas)
      }
      await key('Escape')
      await visible(pause)
      await key('k')
      await visible(world+' [data-world-tab=character][aria-pressed=true]')
      await key('Escape')
      await closed(world)
      await closed(pause)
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
        const url=hosted+area.path.slice(1)+'?travel=yuquan&anchor=library'
        await page.goto(url,{waitUntil:'domcontentloaded'})
        await at('[data-boot].done').waitFor({state:'attached',timeout:90000})
        await at('#district').filter({hasText:'图书馆'}).waitFor()
        assert.equal(page.url(),url)
        await key('Escape')
        await tap(pause+' [data-act=leave]')
        await tap(pause+' [data-act=exit]')
        await tap('#title [data-home-setup]')
        await tap('[data-home-point=stadium]')
        await at('#district').filter({hasText:'田径场'}).waitFor()
        assert.equal(page.url(),url)
      }
      assert.deepEqual(errors,[])
      console.log('Shared home, controls, maps, pause and resume',area.id)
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
