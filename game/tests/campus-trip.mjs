import {releaseMouse} from './mouse.mjs'
import {checkToolbar} from './compact-toolbar.mjs'
import assert from 'node:assert/strict'
import {chooseArea} from '../tools/live.mjs'
import {live,mapleJacket} from '../areas/yuquan/tools/live.mjs'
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

// The shared editor sits over the picker. It may save an appearance, but
// neither opening nor closing it can confirm a location or start a visit.
async function editFromStart(page,{face,look,anchor},action,touch=false){
  const click=selector=>touch?page.locator(selector).tap():page.locator(selector).click()
  const point='#choices [data-point="'+anchor+'"]'
  if(action!=='read')await click(point)
  assert.equal(await page.locator(point).getAttribute('aria-pressed'),'true')
  await click('#startCharacter')
  const studio=page.locator('#q-avatar[open]')
  await studio.locator('#q-progress[hidden]').waitFor({state:'attached'})
  for(const [section,selector] of [
    ['characters','[data-base="'+face+'"]'],['clothes','[data-world-look="'+look+'"]'],
  ]){
    await click('#q-avatar [data-section="'+section+'"]')
    if(action!=='read')await click('#q-avatar '+selector)
    assert.equal(await studio.locator(selector).getAttribute('aria-pressed'),'true',selector)
  }
  await click(action==='save'?'#q-save':'#q-cancel')
  await studio.waitFor({state:'detached'})
  assert.ok(await page.locator('#start[open]').isVisible())
  assert.equal(await page.locator(point).getAttribute('aria-pressed'),'true')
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
  await mapleJacket(page)
  await tap('pause');await tap('leave');await tap('exit')
  const journal=()=>page.evaluate(()=>localStorage.getItem('yuquan.v1.journal'))
  const explorer=()=>page.evaluate(()=>localStorage.getItem('zhoushan.explorer.3'))
  const before=await journal()
  // A former visitor's island preset must remain readable to an older build.
  const legacy={face:2,look:0,anchor:'0',custom:null}
  await page.evaluate(record=>localStorage.setItem('zhoushan.explorer.3',JSON.stringify(record)),legacy)
  await enterWhileLoading(page,errors,session)
  assert.match(await page.locator('[data-home-resume]').innerText(),/玉泉/)
  await page.locator('[data-home-setup]').click()
  const selected={face:3,look:1,anchor:'3'}
  await editFromStart(page,selected,'save')
  assert.deepEqual(JSON.parse(await explorer()),legacy)
  await page.locator('#begin').click()
  assert.equal(await page.evaluate(()=>document.querySelector('#start').contains(document.activeElement)),false)
  const saved=await explorer()
  assert.deepEqual(JSON.parse(saved),{...legacy,anchor:'3'})
  assert.equal(await journal(),before)
  await checkJump(page)
  await releaseMouse(page)
  await page.locator('#hudMore').click()
  await page.locator('#personal').click()
  // A draft is not a committed change, even after a cached round trip.
  await editFromStart(page,{face:0,look:0,anchor:'0'},'cancel')
  assert.equal(await explorer(),saved)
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
  await page.locator('.profile .outfit-view').evaluate(image=>image.decode())
  await tap('back')
  // The shared island outfit is active. The old Yuquan preset remains intact.
  await key('k')
  const editor=page.locator('#q-avatar[open]')
  await editor.locator('[data-base="'+selected.face+'"][aria-pressed=true]').waitFor({state:'attached'})
  await editor.locator('[data-section=clothes]').click()
  await editor.locator('[data-world-look="'+selected.look+'"][aria-pressed=true]').waitFor()
  await editor.locator('#q-cancel').click()
  await editor.waitFor({state:'detached'})
  assert.equal(JSON.parse(await journal()).outfit,JSON.parse(before).outfit)
  await tap('pause');await tap('leave');await tap('exit')
  assert.equal(await explorer(),saved)
  const after=await journal()
  await chooseArea(page,'zhoushan')
  await page.locator('#start[open]').waitFor({timeout:90000})
  await page.locator('[data-home-setup]').click()
  await editFromStart(page,selected,'read')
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
  // A new legacy record stores the original three-colour fallback captured
  // on arrival. Character edits only affect the shared profile.
  const profiles=[
    ['xixi','世纪之光',{face:1,look:1,anchor:'1'},{face:0,look:0,anchor:'1',custom:null}],
    ['huajiachi','紫藤长廊',{face:2,look:2,anchor:'2'},{face:1,look:1,anchor:'2',custom:null}]
  ]
  for(const [id,name,profile,local] of profiles){
    const start=collected.length
    await visit(id)
    assert.equal(await explorer(id),null)
    await editFromStart(page,profile,'save',true)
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
    assert.deepEqual(await explorer(id),local)
    if(analytics){
      await session.waitForEvents(e=>e.area===id&&e.event==='enter',1,start)
      await session.waitForEvents(e=>e.area===id&&e.event==='place'&&e.place===Number(profile.anchor),1,start)
    }
    await checkToolbar(page)
    await page.locator('#hudMore').tap()
    await page.locator('#personal').tap()
    await editFromStart(page,{face:0,look:0,anchor:'0'},'cancel',true)
    assert.deepEqual(await explorer(id),local)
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
    await editFromStart(page,{...profile,look,face},'read',true)
  }
  await visit('zhoushan')
  await chooseArea(page,'yuquan',true)
  await page.locator('html[data-area="yuquan"] #load.done[hidden]').waitFor({state:'attached',timeout:90000})
  for(const [id,,,local] of profiles)assert.deepEqual(await explorer(id),local)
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
  for(const [id,,,local] of profiles)assert.deepEqual(await explorer(id),local)
  assert.ok(requests.every(r=>r.startsWith(hosted)||(analytics&&r===origin+'/_qiushi')))
  await finish()
  console.log('Touch trip: restored Xixi and Huajiachi anchors and one outfit, cancelled picker and resumed the last played campus')
}
