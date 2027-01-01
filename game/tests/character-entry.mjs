import assert from 'node:assert/strict'
import {setModule} from './lingxiao.mjs'

// Observe the first user-visible scene in the real ZIP. Delay the cached
// GLB read through the browser, leaving the game and its download unchanged.
function observeEntry(bytes){
  const failure=new URL(location.href).searchParams.get('travel')!=='yuquan'
  const check=window.outfitCheck={requests:0,frames:0}
  const create=URL.createObjectURL,fetchFile=window.fetch,files=new Set()
  URL.createObjectURL=function(blob){
    const url=create.call(URL,blob)
    if(blob.type==='model/gltf-binary'&&blob.size===bytes)files.add(url)
    return url
  }
  window.fetch=async(...args)=>{
    if(files.has(args[0]?.url??args[0])&&++check.requests===1){
      if(failure)throw Error('Simulated local model failure')
      await new Promise(resolve=>setTimeout(resolve,2300))
    }
    return fetchFile(...args)
  }
  const tools=window.__THREE_DEVTOOLS__=new EventTarget()
  tools.addEventListener('observe',({detail:scene})=>{
    if(!scene.isScene)return
    const before=scene.onBeforeRender
    scene.onBeforeRender=function(renderer,world,camera,...args){
      const canvas=renderer.domElement,target=renderer.getRenderTarget()
      if(camera.isPerspectiveCamera&&(!target||target.depthTexture)&&canvas.isConnected&&
        canvas.clientWidth>=innerWidth*.69&&document.querySelector('.hud-radar')?.getClientRects().length&&
        !document.querySelector('#title')?.getClientRects().length&&
        !document.querySelector('[data-boot]:not([hidden]):not(.done)')?.getClientRects().length){
        let model=scene.getObjectByName('CampusGuest')
        let wearing=!!model
        for(;model;model=model.parent)wearing&&=model.visible
        if(!check.frames++)check.first=wearing
        check.wearing=wearing
      }
      return before.call(this,renderer,world,camera,...args)
    }
  })
}

export async function testCharacterEntry({browser,hosted,catalog}){
  const context=await browser.newContext({serviceWorkers:'block',viewport:{width:844,height:390},hasTouch:true,isMobile:true})
  const page=await context.newPage()
  const at=s=>page.locator(s)
  const stored=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('qiushi.profile.2')).portrait)
  const errors=[],downloads=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',r=>{if(/\/deepseek-[\w-]+\.glb$/.test(r.url()))downloads.push(r.url())})
  page.setDefaultTimeout(90000)
  try{
    await page.goto(hosted+'#home')
    await setModule(page,'deepseek')
    await page.goto(hosted+'?student=deepseek#studio',{waitUntil:'domcontentloaded'})
    await at('[data-guest="9"]').tap()
    await at('.q-preview[data-model=detailed][data-character=deepseek]').waitFor()
    await at('#q-name').fill('沐晨')
    assert.equal(await at('[data-workshop-panel][open]').count(),0)
    await at('#q-save:enabled').tap()
    await at('.q-directory').waitFor()
    const selected=await stored()
    const bytes=await page.evaluate(()=>JSON.parse(document.getElementById('qiushi-modules').textContent)
      .deepseek.files.find(file=>file.asset).size)
    const other=catalog.areas.find(a=>a.id==='haining')??catalog.areas.find(a=>a.id==='zhoushan')
    // One init script per page. Use the normal travel parameter to select
    // the second case without introducing a game-only test switch.
    await page.addInitScript(observeEntry,bytes)
    const land=async id=>{
      const area=catalog.areas.find(a=>a.id===id)
      await page.goto(hosted+area.path.slice(1)+'?travel='+id,{waitUntil:'domcontentloaded'})
      await page.waitForFunction(()=>window.outfitCheck.frames>=2)
      const trace=await page.evaluate(()=>window.outfitCheck)
      assert.equal(trace.requests,1,id+' reuses the installed asset')
      assert.equal(trace.first,id==='yuquan',id+' first visible frame')
      assert.deepEqual(await stored(),selected)
    }
    await land('yuquan')
    if(other){
      await land(other.id)
      const panel=at('[data-workshop-panel][open]')
      await page.keyboard.press('Escape')
      await at('.qs-pause:visible [data-workshop]').tap()
      await panel.locator('[data-tab=downloads]').tap()
      await panel.locator('[data-id=deepseek][data-action=retry]').tap()
      await page.waitForFunction(()=>window.outfitCheck.requests===2)
      await panel.locator('[data-action=close]').tap()
      await at('.qs-pause:visible').waitFor()
      await page.keyboard.press('Escape')
      await at('.qs-pause:visible').waitFor({state:'hidden'})
      await page.waitForFunction(()=>window.outfitCheck.wearing)
      assert.deepEqual(await stored(),selected)
    }
    assert.equal(downloads.length,1,'retrying a decode must reuse verified bytes')
    assert.deepEqual(errors,[])
    console.log('Saved outfit on entry: first frame, cross-campus reuse and local retry')
  }finally{await context.close()}
}
