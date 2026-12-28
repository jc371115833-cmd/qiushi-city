import assert from 'node:assert/strict'
import {chooseArea} from '../tools/live.mjs'
import {live} from '../areas/yuquan/tools/live.mjs'
import {checkJump,testSupercar} from '../areas/zhoushan/tools/release.mjs'

// Hold the actual model requests until input has been exercised. A fixed
// timeout could let fast machines finish loading before the first key.
async function enterWhileLoading(page,errors,{hosted,holdModels}){
  const release=holdModels()
  try{
    await Promise.all([page.waitForRequest('**/*.glb',{timeout:60000}),chooseArea(page,'zhoushan')])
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
  console.log('Delayed models: shortcuts ignored, return link available, character picker opened')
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
  await key('b');await tap('section.kit');await tap('outfit.3')
  await key('Escape')
  await tap('pause');await tap('leave');await tap('exit')
  const journal=()=>page.evaluate(()=>localStorage.getItem('yuquan.v1.journal'))
  const explorer=()=>page.evaluate(()=>localStorage.getItem('zhoushan.explorer.3'))
  const before=await journal()
  await enterWhileLoading(page,errors,session)
  await page.locator('#faces [data-face="3"]').click()
  await page.locator('#looks [data-look="1"]').click()
  await page.locator('#choices [data-point="3"]').click()
  await page.locator('#begin').click()
  const saved=await explorer()
  assert.deepEqual(JSON.parse(saved),{face:3,look:1,anchor:'3',custom:null})
  assert.equal(await journal(),before)
  await checkJump(page)
  await key('c')
  // A draft is not a committed change, even after a cached round trip.
  await page.locator('#faces [data-face="0"]').click()
  await page.locator('#choices [data-point="0"]').click()
  await chooseArea(page,'yuquan')
  await page.locator('#load.done[hidden]').waitFor({state:'attached',timeout:90000})
  assert.ok([url,url+'index.html'].includes(page.url()))
  assert.match(await page.locator('[data-act=start]').textContent(),/继续探索/)
  // Verify the restored game state through the UI, not just storage.
  await tap('start')
  await page.locator('#hud').waitFor()
  await key('h');await tap('progress');await tap('record.picture')
  assert.deepEqual(await page.locator('.postmarks .visited').evaluateAll(nodes=>nodes.map(n=>n.dataset.act)),['viewPhoto.0'])
  await tap('garage');await tap('section.kit')
  assert.ok(await page.locator('[data-act="outfit.3"].selected').isVisible())
  await tap('back');await tap('pause');await tap('leave');await tap('exit')
  assert.equal(await explorer(),saved)
  const after=await journal()
  await chooseArea(page,'zhoushan')
  await page.locator('#start[open]').waitFor({timeout:90000})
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
  await key('e')
  await page.locator('#boatCard').waitFor()
  await key('Space')
  assert.ok(await page.locator('#jump').evaluate(button=>button.hidden&&!button.disabled))
  await key('e')
  await page.locator('#boatCard').waitFor({state:'hidden'})
  await testSupercar(page,key)
  await key('n')
  assert.equal(await page.locator('#missionBoard[open] [data-mission]').count(),3)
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
