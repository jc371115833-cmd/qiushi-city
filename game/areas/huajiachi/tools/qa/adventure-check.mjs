import assert from 'node:assert/strict'
import {startSession} from '../../../../tools/live.mjs'

const {browser,url,close}=await startSession('huajiachi')
try{
  const page=await browser.newPage({viewport:{width:1280,height:800}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(90000)
  await page.goto(url,{waitUntil:'domcontentloaded'})
  await page.locator('#begin').click()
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
      await page.waitForFunction(()=>document.querySelector('.aim')?.getAttribute('fill')==='#ffdf698a')
      await page.keyboard.press('Space')
      // A shot has a short cooldown in game time. The next target is distinct.
      await page.waitForTimeout(750)
    }
    await action('journal').waitFor()
    await action('close').click()
  }
  // A new page must still show the collected stamps and allow card export.
  await page.reload({waitUntil:'domcontentloaded'})
  await page.locator('#begin').click()
  await page.locator('#missionHub').click()
  const download=page.waitForEvent('download')
  await action('card').click()
  const card=await download
  assert.equal(card.suggestedFilename(),'华家池手记·纪念明信片.png')
  assert.equal(await card.failure(),null)
  assert.deepEqual(errors,[])
  console.log('华家池三站挑战、读档及明信片导出通过')
}finally{await close()}
