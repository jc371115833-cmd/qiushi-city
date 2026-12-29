import {clickHud} from '../../../../tests/mouse.mjs'
import assert from 'node:assert/strict'
import {startSession} from '../../../../tools/live.mjs'

const {browser,url,close}=await startSession('zhijiang')
const errors=[]
try{
  const page=await browser.newPage({viewport:{width:1160,height:680}})
  page.setDefaultTimeout(60000)
  page.on('pageerror',e=>errors.push(e.message))
  const key=s=>page.keyboard.press(s)
  const click=s=>clickHud(page.locator(s))
  const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('zhijiang.journal.1')))
  const boot=()=>page.locator('[data-boot][hidden]').waitFor({state:'attached'})
  const turn=async(prefix,n)=>{
    for(let i=0;i<Math.abs(n);i++)await click('#'+prefix+(n<0?'Down':'Up'))
  }
  await page.goto(url,{waitUntil:'domcontentloaded'})
  await boot()
  assert.equal(await read(),null)
  await click('#begin')
  await key('j');await click('#start')
  for(const [i,[hour,minute]] of [[-4,1],[2,-4],[5,-3]].entries()){
    if(i===1){
      await page.reload({waitUntil:'domcontentloaded'})
      await boot()
      await page.locator('#resume').filter({hasText:'图书馆'}).waitFor()
      const anchor=(await read()).anchor
      await click('#resume')
      await page.locator('#place').filter({hasText:'图书馆'}).waitFor()
      assert.equal((await read()).anchor,anchor)
    }
    if(i)await key('j')
    await click('#jumpTo')
    await key('e')
    await click('#check')
    assert.equal((await read()).next,i)
    await turn('hour',hour);await turn('min',minute);await click('#check')
    assert.equal((await read()).next,i+1)
  }
  await key('j');await click('#jumpTo');await key('e')
  await page.locator('#card').waitFor()
  assert.equal((await read()).complete,true)
  await page.reload({waitUntil:'domcontentloaded'})
  await boot()
  await click('#begin');await key('j')
  const card=page.waitForEvent('download')
  await click('#card')
  const file=await card
  assert.equal(file.suggestedFilename(),'之江校区-月轮钟声.png')
  assert.equal(await file.failure(),null)
  await click('#start');await click('#giveUp')
  assert.equal((await read()).complete,true)
  assert.equal((await read()).next,-1)
  await key('Escape')
  await page.evaluate(()=>localStorage.setItem('zhijiang.journal.1','{"anchor":"gate"}'))
  await click('#time')
  await page.locator('#warning').filter({hasText:'另一页'}).waitFor()
  assert.deepEqual(await read(),{anchor:'gate'})
  await page.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new Error('blocked')}}))
  await page.reload({waitUntil:'domcontentloaded'})
  await boot();await click('#begin')
  await page.locator('#warning').filter({hasText:'无法保存'}).waitFor()
  await key('j');await click('#start');await click('#jumpTo')
  await page.locator('#action').filter({hasText:'拨准旧表'}).waitFor()
  assert.deepEqual(errors,[])
  console.log('之江校时三站、敲钟、断点恢复、明信片、冲突和存储不可用场景通过。')
}finally{await close()}
