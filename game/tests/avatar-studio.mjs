import assert from 'node:assert/strict'

// Run on a fresh web page. The workshop suite owns installation controls.
// Exercise the same save both before the module exists and after disabling it.
export async function checkOptionalPortrait(page,hosted,setEnabled){
  const at=selector=>page.locator(selector)
  const assetRequests=[]
  const record=req=>{if(/\/hazumi(?:-[\w-]+)?\.glb/.test(req.url()))assetRequests.push(req.url())}
  const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('qiushi.profile.2')).portrait)
  const rendered=id=>at('.q-preview[data-model=detailed][data-character="'+id+'"]').waitFor()
  page.on('request',record)
  try{
    await page.goto(hosted+'?student=shuning#studio',{waitUntil:'domcontentloaded'})
    await rendered('base')
    await at('#q-name').fill('春晓')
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
      await rendered('base')
      assert.equal(await at('#q-hazumi').getAttribute('aria-pressed'),'true')
      assert.equal(await at('#q-name').inputValue(),'春晓')
      assert.ok(await at('#q-save').isDisabled())
      assert.deepEqual(await read(),saved)
    }
    await fallback()
    assert.deepEqual(assetRequests,[],'Opening an old profile must not install its model')
    await at('#q-hazumi').click()
    const prompt=at('[data-workshop-panel][open]')
    await prompt.locator('[data-id=hazumi][data-action=install]').waitFor()
    await prompt.locator('[data-id=hazumi][data-action=suppress]').click()
    await prompt.waitFor({state:'detached'})
    await at('#q-hazumi').click()
    await at('[data-workshop-panel][data-view=detail] [data-id=hazumi][data-action=install]').waitFor()
    assert.equal(await prompt.locator('[data-action=suppress]').count(),0)
    await prompt.locator('[data-action=close]').click()
    await fallback()
    assert.deepEqual(assetRequests,[],'Viewing a module prompt must not start the download')
    await setEnabled('hazumi',true)
    await rendered('hazumi')
    await at('#q-save:enabled').waitFor()
    assert.equal(await at('#q-intensity').inputValue(),'71')
    await at('[data-expression="6"]').click()
    await at('#q-intensity').press('ArrowLeft')
    assert.equal(await at('#q-intensity').inputValue(),'70')
    await at('#q-reset').click()
    assert.equal(await at('[data-expression="2"]').getAttribute('aria-pressed'),'true')
    assert.equal(await at('#q-intensity').inputValue(),'71')
    await setEnabled('hazumi',false)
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
  const enter=menu.locator('[data-world-studio]')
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
  const selected=menu.locator('[data-world-face="'+base+'"][aria-pressed=true]')
  const nose=editor.locator('[data-shape=nose]')
  const name=editor.locator('#q-name')
  const open=async(face=base)=>{
    await click(enter)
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
    assert.ok(await menu.isVisible(),'editing should return to the handbook')
    assert.ok(await enter.evaluate(el=>document.activeElement===el),'focus returns to the editor button')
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
    await page.keyboard.press('k')
    await selected.waitFor()
    // The travel option uses the same confirmation as leaving campus.
    // Cancelling must preserve an unsaved wardrobe selection and the live page.
    const url=page.url()
    const oldLook=await menu.locator('[data-world-look][aria-pressed=true]').getAttribute('data-world-look')
    const draftLook=oldLook==='0'?'1':'0'
    const draftFace=(base+1)%4
    await click(menu.locator('[data-world-face="'+draftFace+'"]'))
    await click(menu.locator('[data-world-look="'+draftLook+'"]'))
    await click(menu.locator('[data-world-studio-travel]'))
    await menu.locator('[data-world-depart]').waitFor()
    assert.match(await menu.locator('.qw-ticket h2').innerText(),/角色工坊/)
    assert.match(await menu.locator('.qw-ticket h3').innerText(),/捏脸/)
    await click(menu.getByRole('button',{name:'取消',exact:true}))
    assert.equal(page.url(),url)
    assert.equal(await menu.locator('[data-world-look][aria-pressed=true]').getAttribute('data-world-look'),draftLook)
    assert.equal(await menu.locator('[data-world-face][aria-pressed=true]').getAttribute('data-world-face'),String(draftFace))
    assert.deepEqual(await read(),initial)
    await click(menu.locator('[data-world-look="'+oldLook+'"]'))
    // A name-only save on a different preset cannot erase the earlier sculpt.
    await open(draftFace)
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
    await edit('[data-base="'+((base+1)%4)+'"]')
    await page.keyboard.press('Escape')
    await returned()
    assert.deepEqual(await read(),initial,'Esc must discard all fields')

    // Editing a single slider must also update the same face in place.
    await open()
    await name.fill(nickname)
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
    assert.match(await selected.innerText(),/自定/)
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
    await edit('#q-cancel')
    await returned()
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
    await click(menu.locator('[data-world-wear]'))
    assert.match(await menu.locator('.qw-message').innerText(),/另一页/)
    await open()
    assert.equal(await nose.inputValue(),String(value))
    await name.fill('另一份草稿')
    await edit('#q-save')
    assert.match(await editor.locator('#q-warning').innerText(),/另一页/)
    assert.deepEqual(await read(),peer,'a background save must not give a stale draft permission to overwrite a peer')
    await edit('#q-cancel')
    await returned()
    // The handbook holds the exact snapshot being edited until dismissal.
    await click(menu.locator('.qw-close'))
    await menu.waitFor({state:'detached'})
    await page.keyboard.press('k')
    await open()
    assert.equal(await nose.inputValue(),'27')
    await edit('#q-original')
    await edit('#q-undo')
    assert.equal(await nose.inputValue(),'27')
    await edit('#q-redo')
    await edit('#q-save')
    await returned()
    assert.equal((await read()).portrait.original,true)
    assert.doesNotMatch(await selected.innerText(),/自定/)

    // A cached page may miss the storage event entirely. On restoration
    // neither the stale editor nor a cached default face should survive.
    await open()
    await remote(initial.portrait,false)
    await menu.waitFor({state:'detached'})
    assert.equal(await editor.count(),0)
    await page.keyboard.press('k')
    await open()
    assert.equal(await name.inputValue(),initial.portrait.name)
    assert.equal(await nose.inputValue(),String(initial.portrait.nose))
    await edit('#q-cancel')
    await returned()
    await click(menu.locator('.qw-close'))
    await menu.waitFor({state:'detached'})
    assert.deepEqual(await read(),initial)
    assert.deepEqual(leaks,[],'nickname and portrait fields may not be sent over HTTP')
  }finally{page.off('request',observe)}
}
