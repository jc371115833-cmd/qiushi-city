import {releaseMouse} from '../../../../tests/mouse.mjs'
import assert from 'node:assert/strict'
import {startSession} from '../../../../tools/live.mjs'

const {browser,url,close}=await startSession('xixi')
try{
  const page=await browser.newPage({viewport:{width:1280,height:800}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(90000)
  await page.goto(url,{waitUntil:'domcontentloaded'})
  await page.locator('#begin').click()
  await releaseMouse(page)
  const action=name=>page.locator('#adventureBoard [data-act="'+name+'"]')
  assert.equal(await page.locator('#missionHub kbd').textContent(),'J')
  await page.locator('#missionHub').click()
  await action('start').click()
  for(let stage=0;stage<3;stage++){
    await page.keyboard.press('j')
    await action('jump').click()
    await page.locator('.typeblocks').waitFor()
    await page.locator('.gameTools .clue').click()
    for(const letter of await page.locator('.verse span').allInnerTexts()){
      await page.locator('[data-tile]').filter({hasText:letter}).click()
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
  assert.equal(card.suggestedFilename(),'西溪手记·纪念明信片.png')
  assert.equal(await card.failure(),null)
  assert.deepEqual(errors,[])
  console.log('西溪三站挑战、读档及明信片导出通过')
}finally{await close()}
