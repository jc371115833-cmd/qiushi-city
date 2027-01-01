import assert from 'node:assert/strict'

// Delay image decoding on this page only. Sample the model the player can
// see each frame, including the transitions between try-on and undo.
async function watchPortraitFrames(page){
  const handle=await page.evaluateHandle(()=>{
    const original=window.createImageBitmap
    let frame=0,samples=0
    const mismatches=[]
    if(original)window.createImageBitmap=async(...args)=>{
      await new Promise(resolve=>setTimeout(resolve,140))
      return original(...args)
    }
    const audit=()=>{
      const preview=document.querySelector('.q-preview'),canvas=preview.querySelector('canvas')
      const requested=document.querySelector('#q-hazumi').getAttribute('aria-pressed')==='true'?'hazumi':'base'
      if(canvas.clientWidth&&getComputedStyle(canvas).visibility==='visible'){
        samples++
        if(preview.dataset.character!==requested)mismatches.push([requested,preview.dataset.character])
      }
      frame=requestAnimationFrame(audit)
    }
    audit()
    return ()=>{
      window.createImageBitmap=original
      cancelAnimationFrame(frame)
      return {samples,mismatches}
    }
  })
  return async()=>{
    const {samples,mismatches}=await handle.evaluate(stop=>stop())
    await handle.dispose()
    assert.ok(samples>0)
    assert.deepEqual(mismatches,[],'never show an earlier skin while loading its replacement')
  }
}

// Run on a fresh web page. Try-on is a draft until the user explicitly saves.
// Exercise the same save both before the module exists and after disabling it.
export async function checkOptionalPortrait(page,hosted,setEnabled){
  const at=selector=>page.locator(selector)
  const assetRequests=[]
  const record=req=>{if(/\/hazumi(?:-[\w-]+)?\.glb/.test(req.url()))assetRequests.push(req.url())}
  const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('qiushi.profile.2')).portrait)
  const rendered=id=>at('.q-preview[data-model=detailed][data-character="'+id+'"]').waitFor()
  page.on('request',record)
  try{
    await page.goto(hosted+'?student=chatgpt-mini#studio',{waitUntil:'domcontentloaded'})
    const card=at('#q-module-preview[data-outfit=chatgpt-mini]')
    await card.waitFor()
    assert.match(await card.innerText(),/ChatGPT/)
    assert.equal(await at('#q-figure').isVisible(),false)
    assert.ok(await at('#q-save').isDisabled())
    await card.click()
    await at('[data-workshop-panel][open] [data-id=chatgpt-mini][data-action=install]').waitFor()
    await page.keyboard.press('Escape')
    await at('[data-workshop-panel][open]').waitFor({state:'detached'})
    await card.waitFor()
    await at('[data-cast=anime]').click()
    await at('#q-figure').waitFor()
    await page.goto(hosted+'?student=shuning#studio',{waitUntil:'domcontentloaded'})
    await rendered('base')
    await at('#q-name').fill('春晓')
    await at('[data-section=clothes]').click()
    await at('[data-world-look="4"]').click()
    await at('[data-section=characters]').click()
    const prompt=at('[data-workshop-panel][open]')
    const workshopAction=action=>prompt.locator('[data-id=hazumi][data-action="'+action+'"]').first()
    const draft=async()=>{
      assert.equal(await at('#q-name').inputValue(),'春晓')
      assert.equal(await at('[data-template="1"]').getAttribute('aria-pressed'),'true')
      assert.equal(await at('[data-world-look="4"]').getAttribute('aria-pressed'),'true')
      assert.equal(await at('[data-uniform="1"]').getAttribute('aria-pressed'),'true')
    }
    await at('#q-hazumi').click()
    await workshopAction('install').waitFor()
    assert.equal(await prompt.locator('[data-action=suppress]').count(),0)
    await page.keyboard.press('Escape')
    await prompt.waitFor({state:'detached'})
    await draft()
    assert.deepEqual(assetRequests,[],'Cancelling a card prompt must not fetch the character')
    await at('#q-save').click()
    await at('.q-directory').waitFor()
    const saved=await page.evaluate(()=>{
      const key='qiushi.profile.2',value=JSON.parse(localStorage.getItem(key))
      value.portrait={...value.portrait,hazumi:true,expression:2,intensity:71}
      localStorage.setItem(key,JSON.stringify(value))
      return value.portrait
    })
    await page.goto(hosted+'?restore=old#studio',{waitUntil:'domcontentloaded'})
    const fallback=async()=>{
      await at('#q-module-preview[data-outfit=hazumi]').waitFor()
      assert.equal(await at('#q-figure').isVisible(),false)
      assert.equal(await at('#q-hazumi').getAttribute('aria-pressed'),'true')
      assert.equal(await at('#q-name').inputValue(),'春晓')
      assert.ok(await at('#q-save').isDisabled())
      assert.deepEqual(await read(),saved)
    }
    await fallback()
    assert.deepEqual(assetRequests,[],'Opening an old profile must not install its model')
    await at('#q-hazumi').click()
    await workshopAction('install').waitFor()
    assert.equal(await prompt.locator('[data-action=suppress]').count(),0)
    await prompt.locator('[data-action=dismiss]').click()
    await fallback()
    assert.deepEqual(assetRequests,[],'Viewing a module prompt must not start the download')
    await at('[data-template="1"]').click()
    await rendered('base')
    await at('[data-section=clothes]').click()
    await at('[data-world-look="4"]').click()
    await at('[data-section=characters]').click()
    await at('#q-hazumi').click()
    await workshopAction('download').click()
    await workshopAction('enable').waitFor({timeout:90000})
    await prompt.locator('[data-action=dismiss]').click()
    await prompt.waitFor({state:'detached'})
    await draft()
    assert.equal(await at('#q-hazumi .q-addon').textContent(),'需启用')
    assert.deepEqual(await read(),saved)
    const audit=await watchPortraitFrames(page)
    await at('#q-hazumi').click()
    await workshopAction('enable').click()
    await prompt.locator('[data-action=dismiss].ws-primary').click()
    await rendered('hazumi')
    await at('#q-save:enabled').waitFor()
    await at('#q-undo').click()
    await rendered('base')
    await draft()
    // Starting a new try-on from the full Workshop preserves the same editor.
    await at('#welcome [data-workshop]').click()
    await workshopAction('try').click()
    await rendered('hazumi')
    await at('#q-save:enabled').waitFor()
    assert.equal(await at('#q-studio').count(),1)
    await audit()
    assert.deepEqual(await read(),saved)
    assert.equal(await at('#q-intensity').inputValue(),'71')
    await at('[data-expression="6"]').click()
    await at('#q-intensity').press('ArrowLeft')
    assert.equal(await at('#q-intensity').inputValue(),'70')
    await at('#q-reset').click()
    assert.equal(await at('[data-expression="2"]').getAttribute('aria-pressed'),'true')
    assert.equal(await at('#q-intensity').inputValue(),'71')
    // A returning player can click a saved character before even one cached
    // file has been checked. Hold the first read until the editor is usable.
    await page.addInitScript(()=>{
      if(!location.search.includes('restore=checking')||typeof Cache==='undefined')return
      const match=Cache.prototype.match
      const gate=new Promise(resolve=>{window.finishCacheCheck=resolve})
      Cache.prototype.match=async function(...args){
        if(String(args[0]).includes('hazumi'))await gate
        return match.apply(this,args)
      }
    })
    await page.goto(hosted+'?restore=checking#studio',{waitUntil:'domcontentloaded'})
    await at('#q-hazumi:disabled').waitFor()
    assert.equal(await at('#q-hazumi .q-addon').textContent(),'校验中')
    assert.equal(await at('#q-module-preview').isDisabled(),true)
    await at('#welcome [data-workshop]').click()
    await prompt.locator('.ws-content[aria-busy=true]').waitFor()
    assert.equal(await workshopAction('install').count(),0)
    await page.evaluate(()=>window.finishCacheCheck())
    await workshopAction('try').waitFor()
    await prompt.locator('[data-action=close]').click()
    await at('#q-hazumi:enabled').click()
    await rendered('hazumi')
    assert.equal(await prompt.count(),0)
    assert.deepEqual(await read(),saved)
    // A direct lobby try-on cannot rely on the handbook stylesheet, which
    // is first loaded when a campus starts. It must own a usable viewport.
    await page.goto(hosted+'?restore=old#home')
    await at('#welcome [data-workshop]').click()
    await workshopAction('try').click()
    const overlay=at('#q-avatar[open]')
    await overlay.waitFor()
    assert.ok(await overlay.locator('#q-figure').evaluate(canvas=>canvas.clientWidth>240&&canvas.clientHeight>240))
    await rendered('hazumi')
    await overlay.locator('#q-save:enabled').waitFor()
    assert.equal(await overlay.locator('#q-intensity').inputValue(),'71')
    await page.keyboard.press('Escape')
    await prompt.waitFor()
    assert.deepEqual(await read(),saved)
    await setEnabled('hazumi',false)
    await page.goto(hosted+'?restore=old#studio')
    await fallback()
    assetRequests.length=0
    await page.reload({waitUntil:'domcontentloaded'})
    await fallback()
    assert.deepEqual(assetRequests,[],'A disabled module must not load on refresh')
  }finally{page.off('request',record)}
}

// Enter after the lobby has saved the student's portrait. Leave the same
// student in the same scene, ready to continue the chosen campus story.
export async function checkAvatarStudio(page,{touch=false}={}){
  const menu=page.locator('dialog[data-world-menu][open]')
  const editor=page.locator('#q-avatar[open]')
  const click=control=>touch?control.tap():control.click()
  const edit=selector=>click(editor.locator(selector))
  const read=()=>page.evaluate(()=>{
    const {portrait,face,look,choice}=JSON.parse(localStorage.getItem('qiushi.profile.2'))
    return {portrait,face,look,choice,legacy:localStorage.getItem('qiushi.avatar.v1')}
  })
  const remote=(portrait,notify)=>page.evaluate(({portrait,notify})=>{
    const key='qiushi.profile.2',oldValue=localStorage.getItem(key)
    const state=JSON.parse(oldValue)
    const newValue=JSON.stringify({...state,portrait,revision:state.revision+1})
    localStorage.setItem(key,newValue)
    if(notify)dispatchEvent(new StorageEvent('storage',{key,oldValue,newValue,storageArea:localStorage}))
    else dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}))
  },{portrait,notify})
  const initial=await read()
  const {base}=initial.portrait
  const nose=editor.locator('[data-shape=nose]')
  const name=editor.locator('#q-name')
  const open=async(face=base)=>{
    await page.keyboard.press('k')
    await editor.waitFor()
    assert.equal(await menu.count(),0,'K opens the editor directly')
    await editor.locator('#q-progress[hidden]').waitFor({state:'attached'})
    assert.ok(await editor.locator('#q-figure').isVisible())
    const preset=editor.locator('[data-base="'+face+'"]')
    const selected=editor.locator('.q-cast [aria-pressed=true]')
    if(await selected.count())assert.equal(face,Number(await selected.getAttribute('data-template'))*2)
    else assert.equal(await preset.getAttribute('aria-pressed'),'true')
    assert.ok(await editor.evaluate(dialog=>{
      const r=dialog.getBoundingClientRect()
      return r.x>=-1&&r.y>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1
    }),'studio must fit the visible screen')
  }
  const returned=async()=>{
    await editor.waitFor({state:'detached'})
    assert.equal(await menu.count(),0,'leaving a shortcut editor must return to the live campus')
    assert.ok(await page.locator('#hud').isVisible())
  }
  const nickname='QStu8Canary'
  const leaks=[]
  const observe=req=>{
    if(!/^https?:/.test(req.url()))return
    const data=[req.url(),req.postData()??'',...Object.values(req.headers())].join('\n')
    if(data.includes(nickname)||/qiushi\.avatar\.v1|(?:%22|")cheek(?:%22|")(?:%3a|:)/i.test(data))leaks.push(req.resourceType())
  }
  page.on('request',observe)
  try{
    await open()
    const url=page.url()
    // An IME can confirm the candidate after compositionend while still
    // reporting 229. Neither confirmation nor dismissal may close the editor.
    await name.evaluate(input=>{
      for(const key of ['Enter','Escape']){
        const event=new KeyboardEvent('keydown',{key,code:key,bubbles:true,cancelable:true,keyCode:229})
        if(event.keyCode!==229)Object.defineProperty(event,'keyCode',{value:229})
        if(!input.dispatchEvent(event))throw Error('Nickname composition consumed '+key)
      }
    })
    assert.ok(await editor.isVisible())
    assert.deepEqual(await read(),initial)
    const oldLook=await editor.locator('[data-world-look][aria-pressed=true]').getAttribute('data-world-look')
    const draftLook=oldLook==='0'?'1':'0'
    const draftFace=(base+1)%4
    await edit('[data-base="'+draftFace+'"]')
    await edit('[data-section=clothes]')
    await edit('[data-world-look="'+draftLook+'"]')
    // Cancelling nested UI must preserve unsaved edits and the live campus.
    await edit('#q-stage')
    await page.locator('.q-orbit').waitFor()
    await page.keyboard.press('Escape')
    await page.locator('.q-orbit').waitFor({state:'detached'})
    if(await editor.locator('#q-workshop').isVisible()){
      await edit('#q-workshop')
      await page.locator('[data-workshop-panel][open]').waitFor()
      await page.keyboard.press('Escape')
      await page.locator('[data-workshop-panel][open]').waitFor({state:'detached'})
    }
    assert.equal(page.url(),url)
    assert.equal(await editor.locator('[data-world-look][aria-pressed=true]').getAttribute('data-world-look'),draftLook)
    assert.equal(await editor.locator('[data-base][aria-pressed=true]').getAttribute('data-base'),String(draftFace))
    assert.deepEqual(await read(),initial)
    await edit('[data-world-look="'+oldLook+'"]')
    // A name-only save on a different preset cannot erase the earlier sculpt.
    await name.fill(nickname)
    await edit('#q-save')
    await returned()
    const renamed=await read()
    assert.notEqual(renamed.face,initial.face)
    assert.deepEqual(renamed.portrait,{...initial.portrait,name:nickname})
    await open(draftFace)
    await edit('[data-template="'+initial.portrait.template+'"]')
    assert.equal(await nose.inputValue(),String(initial.portrait.nose))
    await name.fill(initial.portrait.name)
    await edit('#q-save')
    await returned()
    assert.deepEqual(await read(),initial)

    await open()
    assert.equal(await editor.locator('[data-shape]').count(),36)
    await name.fill(nickname)
    await page.keyboard.press('k')
    assert.equal(await name.inputValue(),nickname+'k')
    await edit('[data-base="'+((base+1)%4)+'"]')
    await page.keyboard.press('Escape')
    await returned()
    assert.deepEqual(await read(),initial,'Esc must discard all fields')

    // Editing a single slider must also update the same face in place.
    await open()
    await name.fill(nickname)
    await edit('[data-section=face]')
    await edit('[data-tab="3"]')
    const bridge=editor.locator('[data-shape="bridgeWidth"]')
    const pin=editor.locator('.q-pin[data-key="bridgeWidth"]')
    await pin.waitFor()
    if(!touch){
      // One completed gesture edits two measurements and yields one undo step.
      await pin.hover()
      const box=await pin.boundingBox()
      await page.mouse.down()
      try{
        await page.mouse.move(box.x+box.width/2+12,box.y+box.height/2+14,{steps:4})
      }finally{await page.mouse.up()}
      const after=[await bridge.inputValue(),await nose.inputValue()]
      assert.notEqual(after[0],String(initial.portrait.bridgeWidth))
      assert.notEqual(after[1],String(initial.portrait.nose))
      await page.keyboard.press('Control+z')
      assert.equal(await bridge.inputValue(),String(initial.portrait.bridgeWidth))
      assert.equal(await nose.inputValue(),String(initial.portrait.nose))
      await page.keyboard.press('Control+Shift+z')
      assert.deepEqual([await bridge.inputValue(),await nose.inputValue()],after)
      await edit('#q-undo')
    }
    const value=initial.portrait.nose===-100?100:-100
    await nose.press(value===100?'End':'Home')
    assert.equal(await nose.inputValue(),String(value))
    const compare=editor.locator('#q-compare')
    await compare.focus()
    await page.keyboard.down('Space')
    try{
      assert.equal(await compare.getAttribute('aria-pressed'),'true')
      assert.equal(await pin.isVisible(),false)
    }finally{await page.keyboard.up('Space')}
    assert.equal(await compare.getAttribute('aria-pressed'),'false')
    assert.equal(await nose.inputValue(),String(value))
    await edit('#q-save')
    await returned()
    const saved={...initial,portrait:{...initial.portrait,name:nickname,nose:value}}
    assert.deepEqual(await read(),saved)

    // A peer has committed new measurements during this edit. Deliver the
    // browser event explicitly so the same test also works on file://.
    await open()
    await edit('[data-base="'+((base+1)%4)+'"]')
    const peer={...saved,portrait:{...saved.portrait,nose:27}}
    await remote(peer.portrait,true)
    await edit('#q-save')
    assert.match(await editor.locator('#q-warning').innerText(),/另一页/)
    assert.deepEqual(await read(),peer,'a stale draft may update neither portrait nor outfit')
    await edit('#q-undo')
    // A checkpoint can refresh the shared state without replacing the
    // selection on screen. Applying it or opening another editor from it
    // must still compare against the outfit shown before the interruption.
    await page.evaluate(()=>{
      const previous=Object.getOwnPropertyDescriptor(document,'hidden')
      Object.defineProperty(document,'hidden',{value:true,configurable:true})
      try{document.dispatchEvent(new Event('visibilitychange'))}
      finally{
        if(previous)Object.defineProperty(document,'hidden',previous)
        else delete document.hidden
        document.dispatchEvent(new Event('visibilitychange'))
      }
    })
    assert.equal(await nose.inputValue(),String(value))
    await name.fill('另一份草稿')
    await edit('#q-save')
    assert.match(await editor.locator('#q-warning').innerText(),/另一页/)
    assert.deepEqual(await read(),peer,'a background save must not give a stale draft permission to overwrite a peer')
    await edit('#q-cancel')
    await returned()
    // Once the editor is dismissed, reopening must pick up the other tab.
    await open()
    assert.equal(await nose.inputValue(),'27')
    await edit('#q-original')
    await edit('#q-undo')
    assert.equal(await nose.inputValue(),'27')
    await edit('#q-redo')
    await edit('#q-save')
    await returned()
    assert.equal((await read()).portrait.original,true)

    // A cached page may miss the storage event entirely. On restoration
    // neither the stale editor nor a cached default face should survive.
    await open()
    await remote(initial.portrait,false)
    await editor.waitFor({state:'detached'})
    assert.equal(await menu.count(),0)
    await open()
    assert.equal(await name.inputValue(),initial.portrait.name)
    assert.equal(await nose.inputValue(),String(initial.portrait.nose))
    await edit('#q-cancel')
    await returned()
    assert.deepEqual(await read(),initial)
    assert.deepEqual(leaks,[],'nickname and portrait fields may not be sent over HTTP')
  }finally{page.off('request',observe)}
}
