import assert from 'node:assert/strict'
import {startSession} from '../../../../tools/live.mjs'
import {checkJump,testSupercar} from '../release.mjs'

const {browser,url,close}=await startSession('zhoushan')
try{
  const page=await browser.newPage({viewport:{width:1366,height:768}})
  page.setDefaultTimeout(90000)
  const key=k=>page.keyboard.press(k)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const place=name=>page.locator('#place').filter({hasText:name}).waitFor()
  const mode=i=>page.locator('[data-mode="'+i+'"][aria-pressed=true]').waitFor({state:'attached'})
  const start=async index=>{
    await key('c')
    await page.locator('#choices [data-point="'+index+'"]').click()
    await page.locator('#begin').click()
  }

  await page.goto(url+'?start=south',{waitUntil:'domcontentloaded'})
  await page.locator('#action').filter({hasText:'和小潮聊聊'}).waitFor()
  await key('m')
  await page.locator('#places button').nth(3).click()
  await page.locator('#action').filter({hasText:'上艇'}).waitFor()
  await page.evaluate(()=>{
    for(const key of ['R','E']){
      for(const type of ['keydown','keyup'])
        window.dispatchEvent(new KeyboardEvent(type,{code:'Key'+key,key:key.toLowerCase(),bubbles:true}))
    }
  })
  await page.locator('#missionBoard[open] #welcome').filter({hasText:'小潮'}).waitFor()
  await page.locator('[data-mission=survey]').click()
  await page.locator('#missionHub.tracking').waitFor()
  await key('n')
  await page.locator('#missionAbort').click()
  await page.locator('#missionHub.tracking').waitFor({state:'detached'})
  await key('n')
  await page.locator('#missionBoard[open]').waitFor()
  assert.equal(await page.locator('#welcome').count(),0)
  assert.equal(await page.locator('#missionBoard [data-mission]:enabled').count(),4)
  await page.locator('[data-mission=beacon]').click()
  await page.locator('#missionHub.tracking').filter({hasText:'点亮灯塔'}).waitFor()
  const time=name=>page.locator('#time').filter({hasText:name}).waitFor()
  await time('夜间')
  await key('n')
  await page.locator('[data-job=beacon] #missionAbort').click()
  await page.locator('#missionHub.tracking').waitFor({state:'detached'})
  await key('t')
  await time('晴昼')

  // A free visit can light the tower but cannot award mission credit.
  await key('b')
  await page.locator('#findEntry').fill('启真塔')
  await page.locator('#entryList .enter').filter({hasText:'启真塔'}).click()
  const action=name=>page.locator('#action').filter({hasText:name}).waitFor()
  await action('登上观景台')
  await key('e')
  await action('切换夜间')
  await key('e')
  await action('点亮灯塔')
  await key('e')
  await page.locator('#skipVista').click()
  await action('返回塔内')
  await key('e')
  await action('登上观景台')
  await key('n')
  await page.locator('#missionBoard[open] strong').filter({hasText:'0 / 4 完成 · 0 积分'}).waitFor()
  await key('n')
  await key('t')
  await time('晴昼')

  await start(1)
  await place('图书馆')
  await checkJump(page)
  await key('b')
  await page.locator('#findEntry').fill('智海楼')
  await page.locator('#entryList .enter').filter({hasText:'智海楼·图书馆侧门'}).click()
  await place('智海楼')
  for(const [i,name] of [[15,'遵义北楼'],[16,'校医院'],[17,'大学精神石']]){
    await key('m')
    const row=page.locator('#places button').nth(i)
    assert.match(await row.textContent(),new RegExp(name))
    await row.click()
    await place(name)
    await mode(i===17?1:0)
  }
  await key('1')
  await mode(0)
  for(const model of ['veloce','fulmine','brezza','ombra','lunga']){
    await testSupercar(page,key,model)
  }

  await start(17)
  await place('大学精神石')
  // An ordinary visit must offer the saved anchor, without a direct-start URL.
  await page.goto(url,{waitUntil:'domcontentloaded'})
  await page.locator('#start[open]').waitFor()
  assert.equal(await page.locator('#choices [aria-pressed=true]').getAttribute('data-point'),'17')
  await page.locator('#begin').click()
  await place('大学精神石')
  await mode(1)
  assert.deepEqual(errors,[])
  console.log('舟山南门迎新、委托中止、夜游启真塔、图书馆、智海楼、北区、试驾与精神石锚点通过')
}finally{await close()}
