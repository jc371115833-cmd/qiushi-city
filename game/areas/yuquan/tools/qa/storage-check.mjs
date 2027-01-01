import {strict as assert} from 'node:assert'
import {startSession,live,mapleJacket} from '../live.mjs'

const {browser,url,close}=await startSession()
try{
  const {page,tap,finish}=await live(browser,{url})
  // Closing an unused title screen must not invalidate another fresh tab.
  const savedKeys=()=>page.evaluate(()=>[
    localStorage.getItem('yuquan.v1.journal'),localStorage.getItem('yuquan.v1.options')
  ])
  assert.deepEqual(await savedKeys(),[null,null])
  await page.reload({waitUntil:'domcontentloaded'})
  await page.locator('#load.done[hidden]').waitFor({state:'attached',timeout:90000})
  assert.deepEqual(await savedKeys(),[null,null])
  await tap('settings')
  const menu=page.locator('[data-world-menu][open]')
  const note=menu.locator('#storage-note')
  const warn=note.filter({hasText:'其他页面已更新存档'})
  await menu.locator('[data-preference=weather]').click()
  assert.equal(await note.evaluate(el=>el.hidden),true)

  await menu.locator('input[name=clock]').fill('915')
  const auto=menu.locator('[data-option=time][value=auto]')
  for(const on of [true,false]){
    await auto.click()
    assert.equal(await auto.getAttribute('aria-pressed'),String(on))
    const {clock,autoTime}=JSON.parse((await savedKeys())[1])
    assert.deepEqual([clock,autoTime],[15.25,on])
    assert.match(await menu.locator('[role=status]:not(#storage-note)').innerText(),/已保存/)
    assert.equal(await note.evaluate(el=>el.hidden),true)
  }

  // The old tab must not overwrite either the new local entry or the shared
  // outfit. Leave its settings open while the other tab writes both records.
  const snapshot=()=>page.evaluate(()=>[client.g.journal.intro,client.profile.state.look])
  assert.deepEqual(await snapshot(),[false,'qiushi-blue'])
  const clock=await menu.locator('input[name=clock]').elementHandle()
  const other=await page.context().newPage()
  const errors=[]
  other.on('pageerror',error=>errors.push(error.message))
  await other.goto(url,{waitUntil:'domcontentloaded'})
  await other.locator('#load.done[hidden]').waitFor({state:'attached',timeout:90000})
  await other.locator('[data-act=start]').click()
  await other.keyboard.press('b')
  await other.locator('[data-local-garage]').click()
  await other.keyboard.press('Escape')
  await mapleJacket(other)
  await page.bringToFront()
  await warn.waitFor()
  assert.deepEqual(await clock.evaluate(el=>[el.isConnected,el.value]),[true,'915'])
  await menu.locator('[data-preference=display]').click()
  await warn.waitFor()
  assert.equal(JSON.parse((await savedKeys())[0]).intro,true)
  assert.deepEqual(await snapshot(),[false,'qiushi-blue'])
  await page.reload({waitUntil:'domcontentloaded'})
  await page.locator('#load.done[hidden]').waitFor({state:'attached',timeout:90000})
  assert.deepEqual(await snapshot(),[true,'maple-red'])
  await tap('settings')
  await menu.locator('[data-preference=display][aria-pressed=true]').waitFor()
  assert.equal(await note.evaluate(el=>el.hidden),true)
  assert.deepEqual(errors,[])
  await other.close()
  await finish()
  console.log('Idle reload, two tabs, outfit change, storage warning and pagehide/reload preserved the newer save')
}finally{await close()}
