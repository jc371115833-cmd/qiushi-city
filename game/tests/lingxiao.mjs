import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {readAreas} from '../tools/areas.mjs'
import {startSession} from '../tools/live.mjs'

// Use the lobby and a real saved portrait. The touch route keeps the default
// pilot, so the same suite also covers the original cast without a save.
const models=['student-knit','student-pleat','lanky','business-1','business-2','fire-f','fire-m','military-1','military-2']
export async function setModule(page,id,enabled=true){
  const panel=page.locator('dialog[data-workshop-panel][open]')
  if(!await panel.isVisible())await page.locator('[data-workshop]:visible').first().click()
  const button=name=>panel.locator('[data-action="'+name+'"][data-id="'+id+'"]').first()
  await panel.waitFor()
  await panel.locator('.ws-content:not([aria-busy="true"])').waitFor()
  if(enabled){
    if(await button('install').isVisible())await button('install').click()
    else if(await button('enable').isVisible())await button('enable').click()
    await button('disable').waitFor({timeout:90000})
  }else{
    await button('disable').click()
    await button('enable').waitFor()
  }
  await panel.locator('[data-action=close]').click()
  await panel.waitFor({state:'hidden'})
}

async function chooseGuest(page,hosted){
  const panel=page.locator('dialog[data-workshop-panel][open]')
  await page.locator('[data-workshop]:visible').first().click()
  await panel.locator('[data-action=bundle]').click()
  await panel.locator('[data-action=install][data-id=bundle]').click()
  for(const id of models)await panel.locator('[data-action=disable][data-id="'+id+'"]').first().waitFor({state:'attached',timeout:90000})
  await panel.locator('[data-action=close]').click()

  await page.goto(hosted+'#studio',{waitUntil:'domcontentloaded'})
  const at=selector=>page.locator(selector)
  await at('#q-studio').waitFor()
  await at('#q-progress').waitFor({state:'hidden'})
  assert.equal(await at('[data-natural]').count(),2,'原有写实人物仍应可选')
  await at('[data-cast=guests]').click()
  for(const i of models.keys()){
    const card=at('#q-guests [data-guest="'+i+'"]')
    await card.click()
    await at('#q-save:enabled').waitFor()
    assert.equal(await card.getAttribute('aria-pressed'),'true')
    assert.ok(await card.locator('img').evaluate(img=>img.naturalWidth>0))
  }
  await at('#q-stage').click()
  await at('#q-stage-close').click()
  await at('#q-name').fill('晨曦')
  await at('#q-save').click()
  await at('.q-directory').waitFor()
}

// Enter through real travel links and observe the instrument panel. No
// simulation hooks: this also catches swallowed keys and unreachable buttons.
export async function testLingxiao({browser,hosted},ids=[],touch=false){
  const {areas}=readAreas()
  for(const id of ids)assert.ok(areas.some(area=>area.id===id),id)
  const page=await browser.newPage({hasTouch:touch,isMobile:touch,
    viewport:touch?{width:844,height:390}:{width:1280,height:720}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
  const at=selector=>page.locator(selector)
  const phase=name=>at('#lx-hud[data-phase="'+name+'"]').waitFor()
  const toggle=()=>touch?at('#lx-toggle').tap():page.keyboard.press('8')
  const entry=at('#lx-entry')
  let anchor
  async function checkAnchor(button){
    const result=await button.evaluate(node=>{
      const r=node.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2
      return {x,y,reachable:node.contains(document.elementFromPoint(x,y))&&!node.disabled}
    })
    assert.ok(result.reachable,'机甲按钮必须可点且不被其他操作遮挡')
    anchor??=result
    assert.ok(Math.abs(result.x-anchor.x)<1&&Math.abs(result.y-anchor.y)<1,'穿甲、起飞、空中卸甲和回穿应在七校共用同一位置')
  }
  page.setDefaultTimeout(30000)
  try{
    await page.goto(hosted+'#home',{waitUntil:'domcontentloaded'})
    await setModule(page,'lingxiao')
    if(!touch)await chooseGuest(page,hosted)
    for(const {id,path} of areas){
      if(ids.length&&!ids.includes(id))continue
      console.log('Lingxiao',id,touch?'touch':'keyboard')
      await page.goto(hosted+path.slice(1)+'?travel='+id+'&anchor=gate',{waitUntil:'domcontentloaded'})
      await at('#lx-entry[data-available=true]').waitFor({timeout:90000})
      await checkAnchor(entry)
      if(!touch){
        const {guest,files}=await page.evaluate(()=>({
          guest:JSON.parse(localStorage.getItem('qiushi.profile.2')).portrait.guest,
          files:performance.getEntriesByType('resource').map(r=>new URL(r.name).pathname.split('/').pop())
        }))
        assert.equal(guest,models.length-1,'旅行后应保留工坊选择')
        assert.ok(models.filter(m=>files.some(f=>f.startsWith(m+'-')&&f.endsWith('.glb')||f===m+'.glb')).every(m=>m===models[guest]),id)
      }
      assert.equal(await at('html').getAttribute('data-area'),id)
      const checkRecall=!touch&&id==='zhoushan'
      if(checkRecall)await page.keyboard.press('o')
      if(touch)await entry.tap()
      else await page.keyboard.press('8')
      await phase('ready')
      await checkAnchor(at('#lx-toggle'))
      const finish=at('#lx-finish b')
      const color=await finish.textContent()
      if(touch)await at('#lx-finish').tap()
      else await page.keyboard.press('7')
      await page.waitForFunction(prev=>document.querySelector('#lx-finish b').textContent!==prev,color)
      if(!touch){
        // An armored pilot must not get stuck at the aerial camera slot.
        for(const mode of [1,0]){
          await page.keyboard.press('c')
          await at('[data-mode="'+mode+'"][aria-pressed=true]').first().waitFor({state:'attached'})
        }
        if(await page.evaluate(()=>!!document.pointerLockElement))await page.keyboard.press('Backquote')
        await page.waitForFunction(()=>!document.pointerLockElement)
        await page.mouse.move(640,360)
        await page.mouse.down({button:'right'})
        await page.mouse.move(692,370,{steps:4})
        await page.mouse.up({button:'right'})
        await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
        assert.equal(await at('#lx-hud.lx-cooling').count(),0,'拖动环视不能误发射胸炮')
      }
      await toggle()
      await phase('fly')
      await checkAnchor(at('#lx-toggle'))
      await page.waitForFunction(()=>Number(document.querySelector('#lx-alt').textContent)>1)
      if(checkRecall){
        // The standalone avatar editor and the journal must both preserve
        // the flight. The journal's recall button obeys Shift+R's restriction.
        await page.keyboard.press('Shift+r')
        await phase('fly')
        await page.keyboard.press('k')
        await at('#q-avatar[open]').waitFor()
        await page.keyboard.press('Escape')
        await at('#q-avatar[open]').waitFor({state:'hidden'})
        await phase('fly')
        // Direct on-foot shortcuts (including 9) are locked in flight.
        // The manual remains accessible through travel.
        await page.keyboard.press('y')
        await at('dialog[open] [data-world-tab=journal]').click()
        await at('dialog[open] [data-world-tab=journal][aria-pressed=true]').waitFor()
        await at('dialog[open] [data-spot=recall]').click()
        await at('dialog[data-world-menu][open]').waitFor({state:'hidden'})
        await phase('fly')
      }
      if(touch){
        const button=at('[data-lx="chest"]')
        await button.tap({trial:true})
        const rect=await button.boundingBox()
        const device=await page.context().newCDPSession(page)
        try{
          await device.send('Input.dispatchTouchEvent',{type:'touchStart',
            touchPoints:[{x:rect.x+rect.width/2,y:rect.y+rect.height/2}]})
          await at('#lx-reticle.heavy').waitFor()
          await device.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
        }finally{await device.detach()}
      }else{
        await page.keyboard.down('4')
        await at('#lx-reticle.heavy').waitFor()
        await page.keyboard.up('4')
      }
      await at('#lx-hud.lx-cooling').waitFor()
      // Re-arm before touchdown and verify that physics returns to flight.
      await toggle()
      const recall=at('#lx-toggle[aria-keyshortcuts="G"]')
      await recall.waitFor()
      await checkAnchor(recall)
      if(touch)await recall.tap()
      else await page.keyboard.press('g')
      await phase('fly')
      await checkAnchor(at('#lx-toggle'))
      await toggle()
      await entry.waitFor()
      await checkAnchor(entry)
      assert.ok(await at('#lx-hud').isHidden())
      assert.deepEqual(errors,[])
    }
  }catch(error){
    console.error(errors,await page.evaluate(()=>[document.documentElement.dataset.area,
      document.querySelector('#lx-hud')?.dataset.phase,document.body.innerText.slice(0,350)]))
    throw error
  }finally{await page.close()}
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const args=process.argv.slice(2)
  const {browser,base,close}=await startSession(readAreas().home)
  try{await testLingxiao({browser,hosted:base},args.filter(id=>id!=='--touch'),args.includes('--touch'))}
  finally{await close()}
}
