import {strict as assert} from 'node:assert'
import {startSession,live} from '../live.mjs'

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
  await page.locator('[data-world-menu][open]').getByRole('button',{name:'本校设置'}).click()
  const note=page.locator('#storage-note')
  assert.match(await note.innerText(),/保存在此浏览器/)

  await page.evaluate(()=>{client.g.hour=15.25})
  await tap('toggle.autoTime')
  assert.equal(JSON.parse((await savedKeys())[1]).clock,15.25)

  // Both pages must share a storage origin. Let a real garage action write
  // while the older title screen is still open, then reload the older tab.
  const other=await page.context().newPage()
  const errors=[]
  other.on('pageerror',error=>errors.push(error.message))
  await other.goto(url,{waitUntil:'domcontentloaded'})
  await other.locator('#load.done[hidden]').waitFor({state:'attached',timeout:90000})
  await other.locator('[data-act=start]').click()
  await other.keyboard.press('b')
  await other.locator('[data-local-garage]').click()
  await other.locator('[data-act="section.kit"]').click()
  await other.locator('[data-act="outfit.3"]').click()
  await note.filter({hasText:'其他页面已更新存档'}).waitFor()
  assert.equal(await page.evaluate(()=>client.g.journal.outfit),0)
  await page.reload({waitUntil:'domcontentloaded'})
  await page.locator('#load.done[hidden]').waitFor({state:'attached',timeout:90000})
  assert.equal(await page.evaluate(()=>client.g.journal.outfit),3)
  await tap('settings')
  await page.locator('[data-world-menu][open]').getByRole('button',{name:'本校设置'}).click()
  assert.match(await note.innerText(),/保存在此浏览器/)
  assert.deepEqual(errors,[])
  await other.close()
  await finish()
  console.log('Idle reload, two tabs, outfit change, storage warning and pagehide/reload preserved the newer save')
}finally{await close()}
