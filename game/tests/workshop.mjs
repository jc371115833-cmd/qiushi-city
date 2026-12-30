import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {readAreas,byId} from '../tools/areas.mjs'
import {startSession} from '../tools/live.mjs'

// Use only published controls, events and the build's own file URLs. The
// lobby covers downloads without allocating a 3D world for every assertion.
export async function testWorkshop({browser,hosted},lobbyOnly=false){
  const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true})
  page.setDefaultTimeout(process.env.CI?90000:25000)
  const errors=[],requests=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',r=>requests.push(r.url()))
  const panel=page.locator('dialog[data-workshop-panel][open]')
  const at=selector=>panel.locator(selector)
  const button=(name,id='')=>at(`[data-action="${name}"]${id?'[data-id="'+id+'"]':''}:visible`)
  const tap=(name,id)=>button(name,id).tap()
  const tab=name=>at('[data-tab="'+name+'"]').tap()
  const close=async()=>{await tap('close');await panel.waitFor({state:'detached'})}
  const trigger=id=>page.evaluate(id=>window.dispatchEvent(new CustomEvent('qiushi-workshop',{detail:{id}})),id)
  const suit='lingxiao'
  const lobby=()=>page.locator('#welcome [data-workshop]').tap()
  const checkFit=async()=>{
    assert.deepEqual(await panel.evaluate(root=>{
      const blocked=[]
      for(const el of root.querySelectorAll('header button, nav button, .ws-tools input,.ws-tools select')){
        const r=el.getBoundingClientRect()
        if(r.width&&!el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))blocked.push(el.outerHTML.slice(0,90))
      }
      const content=root.querySelector('.ws-content')
      if(content.scrollWidth>content.clientWidth+1)blocked.push('horizontal overflow')
      return blocked
    }),[])
  }
  try{
    await page.goto(hosted+'#home',{waitUntil:'domcontentloaded'})
    await page.locator('#welcome [data-workshop]').waitFor()
    const files=await page.evaluate(()=>{
      const node=document.getElementById('qiushi-modules')
      const root=new URL(node.dataset.root,location.href)
      return Object.fromEntries(Object.entries(JSON.parse(node.textContent)).map(([id,m])=>
        [id,new URL(m.files.find(f=>f.asset).url,root).href]))
    })
    await trigger(suit)
    await tap('dismiss')
    await trigger(suit)
    await tap('suppress',suit)
    await trigger(suit)
    assert.equal(await panel.count(),0)
    await lobby()
    await checkFit()
    assert.equal(await at('[data-module]').count(),Object.keys(files).length)
    await tab('settings')
    await tap('restore',suit)
    await close()
    await trigger(suit)
    await button('install',suit).waitFor()
    await page.keyboard.press('Escape')
    await panel.waitFor({state:'detached'})
    assert.equal(await page.locator('#welcome #q-enter').isVisible(),true)
    assert.deepEqual(requests.filter(url=>Object.values(files).includes(url)),[],'Browsing must not fetch optional files')

    await lobby()
    await at('input[type=search]').fill('凌霄')
    assert.equal(await at('[data-module]').count(),1)
    await tap('detail',suit)
    let release
    const delay=new Promise(resolve=>{release=resolve})
    await page.route(files[suit],async route=>{await delay;await route.abort().catch(()=>{})},{times:1})
    const held=page.waitForRequest(files[suit])
    await tap('install',suit)
    await held
    try{
      await at('[data-progress="lingxiao"]').waitFor()
      await tap('cancel',suit)
    }finally{release()}
    await button('download',suit).waitFor()
    await page.route(files[suit],route=>route.fulfill({body:'incomplete'}),{times:1})
    await tap('download',suit)
    await at('[role=alert]').waitFor()
    await tap('retry',suit)
    await button('enable',suit).waitFor()
    await tap('enable',suit)
    await at('.ws-status[data-on=true]').waitFor()
    await tap('master')
    await at('[data-action=master][aria-checked=false]').waitFor()
    await button('disable',suit).waitFor()
    await at('.ws-status[data-on=false]').waitFor()
    await tap('master')
    await at('.ws-status[data-on=true]').waitFor()
    await tap('disable',suit)
    await button('enable',suit).waitFor()
    await at('[data-setting=hotkey]').selectOption('F7')
    await tap('effects',suit)
    await at('[data-action=effects][aria-checked=false]').waitFor()
    await tap('uninstall',suit)
    await tap('back')
    await tap('uninstall',suit)
    await tap('confirm',suit)
    await button('install',suit).waitFor()
    await tap('install',suit)
    await at('.ws-status[data-on=true]').waitFor()
    assert.equal(await at('[data-setting=hotkey]').inputValue(),'F7','Uninstall should keep preferences')
    await tap('clear',suit)
    await tap('back')
    assert.equal(await at('[data-setting=hotkey]').inputValue(),'F7')
    await tap('clear',suit)
    await tap('confirm',suit)
    await at('[data-action=effects][aria-checked=true]').waitFor()
    assert.equal(await at('[data-setting=hotkey]').inputValue(),'8')
    await tap('back')
    await tab('mine')
    assert.equal(await at('[data-module]').count(),1)
    await tab('featured')
    await tap('bundle')
    assert.equal(await at('[data-module]').count(),9)
    await tap('install','bundle')
    await at('.ws-status[data-on=true]').nth(8).waitFor({timeout:90000})
    await tap('back')
    await tab('downloads')
    assert.equal(await at('[data-module]').count(),10)
    assert.ok(!requests.includes(files.hazumi),'Hazumi is separate from the nine-character pack')
    await tab('storage')
    await at('[data-usage]').filter({hasText:/MB/}).waitFor()
    await checkFit()
    await close()
    if(!lobbyOnly){
      const area=byId(readAreas(),'yiwu')
      await page.goto(hosted+area.path.slice(1),{waitUntil:'domcontentloaded',timeout:90000})
      await page.locator('[data-boot].done').waitFor({state:'attached',timeout:90000})
      await page.locator('#title #chooseLanguage').tap()
      await page.locator('html[lang=en] #title [data-workshop]').tap()
      await checkFit()
      assert.equal(await at('h2').innerText(),'Qiushi Workshop')
      await tab('mine')
      await at('[data-module]').nth(9).waitFor()
      await close()
      await page.locator('#title [data-act=settings]').tap()
      const world=page.locator('dialog[data-world-menu][open]')
      await world.locator('[data-workshop]').tap()
      await at('input[type=search]').fill('student')
      await page.keyboard.press('Escape')
      await panel.waitFor({state:'detached'})
      assert.equal(await world.isVisible(),true,'Closing the workshop must not close the handbook')
      await page.keyboard.press('Escape')
      await world.waitFor({state:'hidden'})
      await page.locator('#title [data-act=start]').tap()
      await page.locator('#hudPause').tap()
      const paused=page.locator('.qs-pause:visible')
      await paused.locator('[data-workshop]').tap()
      await page.setViewportSize({width:390,height:844})
      await page.locator('#stage.rotated').waitFor()
      await checkFit()
      await tab('mine')
      await tap('disable',suit)
      await button('enable',suit).waitFor()
      await close()
      assert.equal(await paused.isVisible(),true,'Closing the workshop must keep the pause sheet')
      await paused.locator('[data-act=back]').tap()
      await page.locator('#hudPause').waitFor()
      await page.keyboard.press('8')
      await button('enable',suit).waitFor()
      assert.equal(await at('[data-action=install]').count(),0,'A disabled suit is already installed')
      await tap('dismiss')
      await panel.waitFor({state:'detached'})
      await page.keyboard.press('8')
      await tap('enable',suit)
      await at('.ws-status[data-on=true]').waitFor()
      await close()
      await page.locator('#lx-entry[data-available=true]').waitFor()
      assert.equal(await page.locator('#lx-hud[data-phase=ready]').count(),0,'Enabling must not suit up')
    }
    assert.deepEqual(errors,[])
    console.log('Workshop downloads, cancellation, retry, permissions, settings, storage and pack passed',lobbyOnly?'(lobby)':'(including English)')
  }catch(error){
    console.error('Workshop',errors,await panel.allTextContents().then(text=>text.join(' ').slice(0,450)))
    throw error
  }finally{await page.close()}
}

// Verify scoped files in the real ZIP, including a partial browser eviction.
// Navigation must not repair files on the user's behalf.
export async function testWorkshopCache({browser,hosted}){
  const page=await browser.newPage()
  const {setModule}=await import('./lingxiao.mjs')
  const lobby=()=>page.goto(hosted+'#home',{waitUntil:'domcontentloaded'})
  const open=()=>page.locator('#welcome [data-workshop]').click()
  const panel=page.locator('dialog[data-workshop-panel][open]')
  try{
    await lobby()
    await setModule(page,'lingxiao')
    const evicted=await page.evaluate(async()=>{
      const node=document.getElementById('qiushi-modules')
      const root=new URL(node.dataset.root,location.href)
      const files=JSON.parse(node.textContent).lingxiao.files
      const cache=await caches.open('qiushi.workshop.1:'+root.href)
      if(!files.every(f=>f.url.startsWith('assets/')))throw Error('Use the production build')
      for(const f of files){
        const hit=await cache.match(new URL(f.url,root))
        if(!hit||(await hit.blob()).size!==f.size)throw Error('Missing verified file '+f.url)
      }
      const data=new URL(files.find(f=>f.asset).url,root).href
      if(!await cache.delete(data))throw Error('Cannot evict module')
      return data
    })
    let requests=0
    page.on('request',r=>{if(r.url()===evicted)requests++})
    await page.reload()
    await open()
    const retry=panel.locator('[data-action=retry][data-id=lingxiao]')
    await retry.waitFor()
    const master=panel.locator('[data-action=master]')
    for(const enabled of [false,true]){
      await master.click()
      await panel.locator('[data-action=master][aria-checked='+enabled+']').waitFor()
      assert.equal(await panel.locator('[data-action=install][data-id=lingxiao]').count(),1,
        'Missing files cannot be restored by changing an unrelated preference')
    }
    assert.equal(requests,0)
    await panel.locator('[data-action=install][data-id=lingxiao]').click()
    await panel.locator('[data-action=disable][data-id=lingxiao]').waitFor()
    assert.ok(requests>0)
    console.log('Workshop cache eviction, integrity and explicit recovery passed')
  }finally{await page.close()}
}

// Simulate a compatible recording update with unchanged code. With workers
// disabled, object URL lifetimes also show which version the host is using.
export async function testWorkshopUpdate({browser,hosted}){
  const page=await browser.newPage({serviceWorkers:'block'})
  try{
    const {setModule}=await import('./lingxiao.mjs')
    await page.goto(hosted+'#home')
    await setModule(page,'lingxiao')
    const urls=await page.evaluate(async()=>{
      const node=document.getElementById('qiushi-modules')
      const root=new URL(node.dataset.root,location.href)
      const name='qiushi.workshop.1:'+root.href
      const file=JSON.parse(node.textContent).lingxiao.files.find(f=>f.asset)
      const current=new URL(file.url,root).href,old='assets/suit-00000000.mp3'
      const cache=await caches.open(name)
      await cache.put(new URL(old,root),await cache.match(current))
      await cache.delete(current)
      await new Promise((resolve,reject)=>{
        const open=indexedDB.open(name)
        open.onerror=()=>reject(open.error)
        open.onsuccess=()=>{
          const db=open.result,tx=db.transaction('records','readwrite')
          tx.oncomplete=()=>{db.close();resolve()}
          tx.onabort=()=>reject(tx.error)
          const records=tx.objectStore('records'),get=records.get('modules')
          get.onsuccess=()=>{
            const state=get.result
            state.items.lingxiao.bundle.files.find(f=>f.asset).url=old
            records.put(state,'modules')
          }
        }
      })
      return {current,old:new URL(old,root).href,name}
    })
    await page.addInitScript(()=>{
      const create=URL.createObjectURL,revoke=URL.revokeObjectURL
      const audio=window.workshopAudio={created:[],revoked:[]}
      URL.createObjectURL=blob=>{
        const url=create.call(URL,blob)
        if(blob.type==='audio/mpeg')audio.created.push(url)
        return url
      }
      URL.revokeObjectURL=url=>{
        if(audio.created.includes(url))audio.revoked.push(url)
        revoke.call(URL,url)
      }
    })
    await page.reload()
    await page.locator('#welcome [data-workshop]').click()
    const card=page.locator('[data-module=lingxiao]')
    const status=()=>page.evaluate(async({name,old,current})=>{
      const cache=await caches.open(name)
      const {created,revoked}=window.workshopAudio
      return [!!await cache.match(old),!!await cache.match(current),created.length,revoked.length]
    },urls)
    await card.locator('.ws-status[data-on=true]').waitFor()
    await page.route(urls.current,r=>r.fulfill({body:'invalid'}),{times:1})
    await card.locator('[data-action=update]').click()
    await card.locator('[data-action=retry]').waitFor()
    assert.deepEqual(await status(),[true,false,1,0])
    await card.locator('[data-action=retry]').click()
    await card.locator('[data-action=disable]').waitFor()
    assert.deepEqual(await status(),[false,true,2,1])
    console.log('Workshop data update preserved the active copy on failure and replaced it on retry')
  }finally{await page.close()}
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const {browser,base,close}=await startSession(readAreas().home)
  try{await testWorkshop({browser,hosted:base},process.argv.includes('--lobby'))}
  finally{await close()}
}
