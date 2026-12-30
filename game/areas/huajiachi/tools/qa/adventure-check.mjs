import {releaseMouse} from '../../../../tests/mouse.mjs'
import assert from 'node:assert/strict'
import {photographDragonfly} from '../pond.mjs'
import {startSession} from '../../../../tools/live.mjs'

const {browser,url,close}=await startSession('huajiachi')
try{
  const page=await browser.newPage({viewport:{width:1280,height:800}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(90000)
  const bookmark={x:-34.5,z:-205,y:0.079,yaw:-2.897,name:'和平岛'}
  await page.addInitScript(point=>{
    if(!localStorage.getItem('huajiachi.explorer.3'))
      localStorage.setItem('huajiachi.explorer.3',JSON.stringify({look:0,face:0,anchor:'saved',custom:point}))
  },bookmark)
  await page.goto(url+'?inspect',{waitUntil:'domcontentloaded'})
  await page.locator('#begin').click()
  const oldSpot=await page.evaluate(()=>({
    saved:JSON.parse(localStorage.getItem('huajiachi.explorer.3')).custom,
    actual:window.client.pos.toArray(),
  }))
  assert.deepEqual(oldSpot.saved,bookmark)
  const [x,y,z]=oldSpot.actual
  assert.ok(Math.hypot(x+14.8,z+219)<0.01 && Math.abs(y-0.14)<0.01,'旧锚点应落在曲桥中央')
  await releaseMouse(page)
  const action=name=>page.locator('#adventureBoard [data-act="'+name+'"]')
  assert.equal(await page.locator('#missionHub kbd').textContent(),'J')
  await page.locator('#missionHub').click()
  await action('start').click()
  for(let stage=0;stage<3;stage++){
    await page.keyboard.press('j')
    await action('jump').click()
    await page.locator('.lilyPond').waitFor()
    await page.locator('.gameTools .clue').click()
    for(let shot=0;shot<=stage;shot++){
      await photographDragonfly(page)
      // A shot has a short cooldown in game time. The next target is distinct.
      await page.waitForTimeout(750)
    }
    await action('journal').waitFor()
    await action('close').click()
  }
  // A new page must still show the collected stamps and allow card export.
  await page.reload({waitUntil:'domcontentloaded'})
  await page.locator('#begin').click()
  await releaseMouse(page)
  await page.locator('#missionHub').click()
  const download=page.waitForEvent('download')
  await action('card').click()
  const card=await download
  assert.equal(card.suggestedFilename(),'华家池手记·纪念明信片.png')
  assert.equal(await card.failure(),null)
  assert.deepEqual(errors,[])
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('huajiachi.explorer.3')).custom),bookmark)
  console.log('华家池旧桥锚点恢复、三站挑战、读档及明信片导出通过')
}finally{await close()}
