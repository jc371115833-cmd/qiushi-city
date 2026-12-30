import {releaseMouse} from './mouse.mjs'
import {checkToolbar} from './compact-toolbar.mjs'
import assert from 'node:assert/strict'
import {chooseArea} from '../tools/live.mjs'
import {live} from '../areas/yuquan/tools/live.mjs'
import {checkJump,testSupercar} from '../areas/zhoushan/tools/release.mjs'

// Hold the actual model requests until input has been exercised. A fixed
// timeout could let fast machines finish loading before the first key.
async function enterWhileLoading(page,errors,{hosted,holdModels}){
  // The tower is assembled before the controls exist. Stall the two
  // character models only, leaving scenery available during this test.
  const character=path=>/\/(?:student|heads)-[^/]+\.glb$/.test(path)
  // The same avatar may already be cached from Yuquan. Exercise the loading
  // gate even when the second area references exactly the same URLs.
  await page.route(/\/(?:student|heads)-[^/]+\.glb$/,route=>route.continue())
  const release=holdModels(character)
  try{
    await Promise.all([page.waitForRequest(r=>character(r.url()),{timeout:60000}),chooseArea(page,'zhoushan')])
    const back=page.locator('#loading:not(.done) [data-destination=yuquan]')
    await back.waitFor()
    // The models now start downloading before the controls are bound.
    await page.locator('#jump').waitFor({state:'attached',timeout:60000})
    for(const k of ['c','k','r','g','j','l','e','Space','t','h','v','m','b','n','x','/'])await page.keyboard.press(k)
    assert.deepEqual(errors,[])
    assert.equal(await page.locator('dialog[open],#hud.off').count(),0)
    assert.equal(await page.locator('#time').textContent(),'晴昼')
    assert.equal(await page.locator('[data-mode="0"]').getAttribute('aria-pressed'),'true')
    await page.keyboard.press('Tab')
    assert.ok(await back.evaluate(link=>link===document.activeElement))
    assert.equal(await back.evaluate(link=>link.href),hosted+'index.html')
    await back.click({trial:true})
  }finally{
    release()
  }
  await page.locator('#start[open]').waitFor({timeout:90000})
  assert.equal(page.url(),hosted+'zhoushan/index.html')
  console.log('Delayed models: shortcuts ignored, return link available, campus title opened')
}

// Create genuine progress, then visit both pages twice through their menus.
export async function testTrip(session){
  const {browser,hosted:url,origin,collected,analytics}=session
  const start=collected.length
  const waitForEvents=(match,count)=>session.waitForEvents(match,count,start)
  const {page,tap,key,requests,errors,finish}=await live(browser,{url})
  await tap('start')
  await page.locator('#hud').waitFor()
  await key('p')
  await page.waitForFunction(()=>document.querySelector('#photo').classList.contains('recognized'))
  await key('Space')
  await page.locator('#album img').waitFor({state:'visible'})
  await tap('photoBack')
  await key('b');await page.locator('[data-local-garage]').click();await tap('section.kit');await tap('outfit.3')
  await page.locator('[data-act="outfit.3"].selected').waitFor()
  await key('Escape')
  await tap('pause');await tap('leave');await tap('exit')
  const journal=()=>page.evaluate(()=>localStorage.getItem('yuquan.v1.journal'))
  const explorer=()=>page.evaluate(()=>localStorage.getItem('zhoushan.explorer.3'))
  const before=await journal()
  await enterWhileLoading(page,errors,session)
  assert.match(await page.locator('[data-home-resume]').innerText(),/玉泉/)
  await page.locator('[data-home-setup]').click()
  await page.locator('#faces [data-face="3"]').click()
  await page.locator('#looks [data-look="1"]').click()
  await page.locator('#choices [data-point="3"]').click()
  await page.locator('#begin').click()
  assert.equal(await page.evaluate(()=>document.querySelector('#start').contains(document.activeElement)),false)
  const saved=await explorer()
  assert.deepEqual(JSON.parse(saved),{face:3,look:1,anchor:'3',custom:null})
  assert.equal(await journal(),before)
  await checkJump(page)
  await releaseMouse(page)
  await page.locator('#hudMore').click()
  await page.locator('#personal').click()
  // A draft is not a committed change, even after a cached round trip.
  await page.locator('#faces [data-face="0"]').click()
  await page.locator('#choices [data-point="0"]').click()
  await page.locator('[data-switch-area]').click()
  await page.locator('[data-world-area="yuquan"] [data-world-anchor="gate"]').click()
  await page.locator('[data-world-depart]').click()
  await page.locator('#load.done[hidden]').waitFor({state:'attached',timeout:90000})
  assert.ok([url,url+'index.html'].includes(page.url()))
  await page.locator('#hud').waitFor()
  await tap('pause');await tap('leave');await tap('exit')
  assert.match(await page.locator('[data-act=start]').textContent(),/继续探索/)
  // Verify the restored game state through the UI, not just storage.
  await tap('start')
  await page.locator('#hud').waitFor()
  await key('h');await tap('progress');await tap('record.picture')
  assert.deepEqual(await page.locator('.postmarks .visited').evaluateAll(nodes=>nodes.map(n=>n.dataset.act)),['viewPhoto.0'])
  await tap('garage');await tap('section.kit')
  // The shared island outfit is active. The old Yuquan preset remains available to older builds.
  assert.equal(await page.locator('.locker .outfit.selected').count(),0)
  assert.equal(JSON.parse(await journal()).outfit,3)
  await tap('back');await tap('pause');await tap('leave');await tap('exit')
  assert.equal(await explorer(),saved)
  const after=await journal()
  await chooseArea(page,'zhoushan')
  await page.locator('#start[open]').waitFor({timeout:90000})
  await page.locator('[data-home-setup]').click()
  for(const selector of ['#faces [data-face="3"]','#looks [data-look="1"]','#choices [data-point="3"]']){
    assert.equal(await page.locator(selector).getAttribute('aria-pressed'),'true',selector)
  }
  await page.locator('#begin').click()
  await page.locator('#action').filter({hasText:'上艇'}).waitFor()
  assert.equal(await explorer(),saved)
  assert.equal(await journal(),after)
  assert.ok(requests.every(r=>r.startsWith(url)||(analytics&&r===origin+'/_qiushi')))
  if(analytics){
    for(const area of ['yuquan','zhoushan'])await waitForEvents(e=>e.area===area&&e.event==='enter',1)
  }else assert.deepEqual(collected,[])
  console.log('Restored Yuquan photo and outfit, Zhoushan face, look and pier spawn')
  await key('f')
  await page.locator('#boatCard').waitFor()
  await key('Space')
  assert.ok(await page.locator('#jump').evaluate(button=>button.hidden&&!button.disabled))
  await key('f')
  await page.locator('#boatCard').waitFor({state:'hidden'})
  await testSupercar(page,key)
  await key('j')
  const missions=page.locator('#missionBoard[open] [data-mission]')
  assert.deepEqual(await missions.evaluateAll(nodes=>nodes.map(n=>n.dataset.mission).sort()),
    ['beacon','courier','regatta','survey'])
  assert.equal(await page.locator('#missionBoard #welcome').count(),0)
  await page.locator('[data-mission="survey"]').click()
  await page.locator('#missionHub.tracking').filter({hasText:'观测广场'}).waitFor()
  await page.locator('#missionHub').click()
  await page.locator('#missionAbort').click()
  assert.equal(await page.locator('#missionHub.tracking').count(),0)
  assert.equal(await explorer(),saved)
  assert.equal(await journal(),after)
  if(analytics){
    const jobs=await waitForEvents(e=>e.area==='zhoushan'&&e.job==='survey',2)
    assert.deepEqual(jobs.map(e=>e.event).sort(),['job_abort','job_start'])
    assert.equal(jobs[0].attempt,jobs[1].attempt)
  }
  console.log('Zhoushan keyboard jump, kayak brake, mission start and abandon passed')
  assert.ok(requests.every(r=>r.startsWith(url)||(analytics&&r===origin+'/_qiushi')))
  await finish()
}

// Exercise the same controls on both campuses. An adjacent visit can return
// through the browser cache, so always wait for the destination's own picker.
export async function testHangzhouTrip(session){
  const {browser,hosted,origin,analytics,collected}=session
  const {page,requests,finish}=await live(browser,{url:hosted,touch:true,width:844,height:390})
  await page.addInitScript(()=>{Element.prototype.requestFullscreen=undefined})
  const stored=key=>page.evaluate(k=>localStorage.getItem(k),key)
  const journal=await stored('yuquan.v1.journal')
  const explorer=id=>stored(id+'.explorer.3').then(JSON.parse)
  const visit=async id=>{
    await chooseArea(page,id,true)
    await page.locator('html[data-area="'+id+'"] #start[open]').waitFor({timeout:90000})
    assert.equal(page.url(),hosted+id+'/index.html')
    assert.equal(await page.locator('#title h1').textContent(),'GTA：求是之城')
    await page.locator('[data-home-setup]').tap()
  }
  const profiles=[
    ['xixi','世纪之光',{face:1,look:1,anchor:'1',custom:null}],
    ['huajiachi','紫藤长廊',{face:2,look:2,anchor:'2',custom:null}]
  ]
  const controls=({face,look,anchor})=>[
    '#faces [data-face="'+face+'"]','#looks [data-look="'+look+'"]','#choices [data-point="'+anchor+'"]'
  ]
  for(const [id,name,profile] of profiles){
    const start=collected.length
    await visit(id)
    assert.equal(await explorer(id),null)
    for(const selector of controls(profile))await page.locator(selector).tap()
    // Escape should dismiss only the switcher, without starting a game or
    // losing the player's unconfirmed selection in the dialog underneath.
    await page.locator('[data-switch-area]').tap()
    const picker=page.locator('[data-area-picker][open]')
    await picker.waitFor()
    // The in-game view toolbar also uses a nav element. On a phone, its
    // fixed positioning must not push any destination out of the dialog.
    const size=page.viewportSize()
    for(const [width,height] of [[568,320],[390,844],[size.width,size.height]]){
      await page.setViewportSize({width,height})
      const clipped=await picker.evaluate(dialog=>{
        const box=dialog.getBoundingClientRect()
        return [...dialog.querySelectorAll('a,button')].filter(el=>{
          const r=el.getBoundingClientRect()
          return !r.width||!r.height||r.left<box.left||r.right>box.right||r.top<box.top||r.bottom>box.bottom
        }).map(el=>el.textContent)
      })
      assert.deepEqual(clipped,[],id+' 切换菜单超出对话框 '+width+'×'+height)
    }
    await page.keyboard.press('Escape')
    await page.locator('[data-area-picker][open]').waitFor({state:'detached'})
    assert.ok(await page.locator('#start[open]').isVisible())
    assert.equal(await explorer(id),null)
    assert.equal(await page.locator('#begin span').textContent(),'从'+name+'出发')
    await page.locator('#begin').tap()
    await page.waitForFunction(label=>document.querySelector('#place')?.textContent===label,name)
    assert.deepEqual(await explorer(id),profile)
    if(analytics){
      await session.waitForEvents(e=>e.area===id&&e.event==='enter',1,start)
      await session.waitForEvents(e=>e.area===id&&e.event==='place'&&e.place===Number(profile.anchor),1,start)
    }
    await checkToolbar(page)
    await page.locator('#hudMore').tap()
    await page.locator('#personal').tap()
    for(const selector of controls({face:0,look:0,anchor:'0'}))await page.locator(selector).tap()
    assert.deepEqual(await explorer(id),profile)
    // Discard the unconfirmed draft. The next title link still offers all
    // local starting points, whereas travel in a live game goes directly in.
    await page.reload({waitUntil:'domcontentloaded'})
    await page.locator('#start[open]').waitFor({timeout:90000})
  }
  for(const [id,name,profile] of profiles){
    await visit(id)
    assert.equal(await page.locator('#begin span').textContent(),'从'+name+'出发')
    // The last confirmed outfit travels. Spawn anchors remain local.
    const {look,face}=profiles.at(-1)[2]
    for(const selector of controls({...profile,look,face})){
      assert.equal(await page.locator(selector).getAttribute('aria-pressed'),'true',id+' '+selector)
    }
  }
  await visit('zhoushan')
  await chooseArea(page,'yuquan',true)
  await page.locator('html[data-area="yuquan"] #load.done[hidden]').waitFor({state:'attached',timeout:90000})
  for(const [id,,profile] of profiles)assert.deepEqual(await explorer(id),profile)
  assert.equal(await explorer('zhoushan'),null)
  assert.equal(await stored('yuquan.v1.journal'),journal)
  // Looking at other campuses (or a draft outfit) must not change the last actual visit.
  assert.equal(await stored('qiushi.last-area.1'),'huajiachi')
  const resume=page.locator('[data-home-resume]')
  assert.match(await resume.textContent(),/华家池/)
  await resume.tap()
  await page.locator('html[data-area=huajiachi] #place').filter({hasText:'紫藤长廊'}).waitFor({timeout:90000})
  assert.equal(page.url(),hosted+'huajiachi/index.html')
  assert.equal(await page.locator('#start[open]').count(),0)
  for(const [id,,profile] of profiles)assert.deepEqual(await explorer(id),profile)
  assert.ok(requests.every(r=>r.startsWith(hosted)||(analytics&&r===origin+'/_qiushi')))
  await finish()
  console.log('Touch trip: restored Xixi and Huajiachi anchors and one outfit, cancelled picker and resumed the last played campus')
}
