import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {readAreas} from '../tools/areas.mjs'
import {startSession} from '../tools/live.mjs'

// Keep both fingers down while the OS takes over from CSS rotation. The
// previous pinch is obsolete even when the logical canvas is still 844 × 390.
async function checkPhotoTurn(page){
  const cdp=await page.context().newCDPSession(page)
  const touch=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
  const pair=(first,radius,portrait=false)=>[-1,1].map((sign,i)=>({
    id:first+i,x:portrait?195:422+sign*radius,y:portrait?422+sign*radius:195,
  }))
  const focal=page.locator('#focal')
  const before=await focal.textContent()
  try{
    await touch('touchStart',pair(1,45,true))
    await page.setViewportSize({width:844,height:390})
    await page.locator('#stage:not(.rotated)').waitFor()
    await touch('touchMove',pair(1,105))
    await touch('touchEnd',[])
    await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))))
    assert.equal(await focal.textContent(),before,'old fingers zoomed after a turn')
    await touch('touchStart',pair(3,45))
    await touch('touchMove',pair(3,105))
    await touch('touchEnd',[])
    await page.waitForFunction(previous=>document.querySelector('#focal').textContent!==previous,before)
  }finally{await cdp.detach()}
  await page.setViewportSize({width:390,height:844})
  await page.locator('#stage.rotated').waitFor()
}

// Shared by the release run and standalone checks. Start and finish in free roam.
export async function checkPhoto(page,area,shareTest=false){
  const campus=area.shortName??area.name.replace(/校区$/,'')
  const at=selector=>page.locator(selector)
  const key=k=>page.keyboard.press(k)
  const tap=action=>at(`:is(#photo,#album):visible [data-act="${action}"]`).tap()
  const closed=async()=>{
    await at('#photo:visible,#album:visible').waitFor({state:'hidden'})
    await at('.hud-radar').waitFor()
    assert.equal(await at('dialog[open],.qs-pause:visible').count(),0)
    assert.equal(await at('#album img').count(),0)
  }
  const camera=async()=>{
    await at('#photo').waitFor()
    await page.waitForFunction(()=>document.querySelector('#focal')?.textContent.endsWith(' mm'))
    assert.ok((await at('#photo .lens-info').textContent()).includes(campus))
    assert.equal(await at('.hud-radar').isVisible(),false)
  }
  const album=async()=>{
    await at('#album img').waitFor()
    await page.waitForFunction(()=>document.querySelector('#album img')?.naturalWidth)
    assert.ok((await at('#album img').getAttribute('alt')).includes(campus))
    assert.equal(await at('#photo').isVisible(),false)
  }
  const download=async(action,extension)=>{
    const [file]=await Promise.all([page.waitForEvent('download'),tap(action)])
    assert.ok(file.suggestedFilename().endsWith(extension))
    assert.ok(file.suggestedFilename().includes(campus))
    return readFile(await file.path())
  }
  await at('.hud-tools [aria-label="拍照 P"]').tap()
  await camera()
  const time=await at('#clock').textContent()
  const focal=await at('#focal').textContent()
  await tap('photoPlus')
  await page.waitForFunction(old=>document.querySelector('#focal').textContent!==old,focal)
  await tap('photoMinus')
  await page.waitForFunction(old=>document.querySelector('#focal').textContent===old,focal)
  const avatar=at('#photo [data-act=avatar]')
  const before=await avatar.getAttribute('aria-pressed')
  await avatar.tap()
  assert.notEqual(await avatar.getAttribute('aria-pressed'),before)
  await avatar.tap()
  await tap('snap')
  await album()
  const size=await at('#game,#world').evaluate(canvas=>[canvas.width,canvas.height])
  const jpeg=await download('savePicture','-明信片.jpg')
  assert.equal(jpeg.readUInt16BE(0),0xffd8)
  assert.ok(jpeg.length>4000)
  if(shareTest){
    const share=at('#album [data-share-card]')
    assert.equal(await page.evaluate(()=>window.sharedShots.length),0)
    await share.tap()
    await page.waitForFunction(()=>window.sharedShots.length===1)
    const [sent]=await page.evaluate(()=>window.sharedShots)
    assert.deepEqual(sent,['files','image/jpeg',jpeg.length])
    assert.ok(await share.isEnabled())
    await album()
  }
  const raw=await download('saveClean','.png')
  assert.equal(raw.readUInt32BE(0),0x89504e47)
  assert.deepEqual([raw.readUInt32BE(16),raw.readUInt32BE(20)],size)
  assert.ok(raw.length>4000)
  await tap('retake')
  await camera()
  assert.equal(await at('#album img').count(),0)
  if(area.id==='xixi')await checkPhotoTurn(page)
  await key('Space')
  await album()
  assert.equal(await at('#clock').textContent(),time)
  await tap('photoBack')
  await closed()
  // WebViews and some external keyboards supply a key but no physical code.
  const labelOnly=label=>page.evaluate(key=>{
    for(const type of ['keydown','keyup'])
      document.activeElement.dispatchEvent(new KeyboardEvent(type,{key,bubbles:true,cancelable:true}))
  },label)
  await labelOnly('p')
  await camera()
  const original=await at('#focal').textContent()
  await labelOnly('+')
  await page.waitForFunction(old=>document.querySelector('#focal').textContent!==old,original)
  await labelOnly('-')
  await page.waitForFunction(old=>document.querySelector('#focal').textContent===old,original)
  await labelOnly(' ')
  await album()
  await labelOnly('Escape')
  await closed()
  for(const close of ['p','Escape']){
    await key('p')
    await camera()
    await key(close)
    await closed()
  }
}

// Also inspect first-person, aerial and portrait modes, independently of the
// main tour so their view preferences never alter the rest of a release test.
async function checkModes(page){
  for(const [key,mode,expected] of [['2',1,'第一人称'],['3',2,'航拍'],['1',0,'人像']]){
    // Shortcut and shutter can be handled before the next physics tick.
    // Do not give an out-of-date third-person camera a frame to catch up.
    await page.evaluate(key=>{
      for(const value of key==='1'?['1','6','p']:[key,'p']){
        const code=value==='p'?'KeyP':'Digit'+value
        for(const type of ['keydown','keyup'])
          document.activeElement.dispatchEvent(new KeyboardEvent(type,{key:value,code,bubbles:true,cancelable:true}))
      }
    },key)
    const selected=page.locator(`[data-mode="${mode}"][aria-pressed=true]`)
    await selected.waitFor({state:'attached'})
    await page.waitForFunction(label=>document.querySelector('#photo-target').textContent.includes(label),expected)
    if(mode!==2)assert.equal(await page.locator('#photo [data-act=avatar]').isVisible(),mode===0)
    await page.keyboard.press('Enter')
    await page.locator('#album img').waitFor()
    await page.keyboard.press('Enter')
    await selected.waitFor({state:'attached'})
    assert.equal(await page.locator('#hud').evaluate(hud=>hud.inert),false)
    if(!mode){
      const selfie=page.locator('#selfie')
      assert.equal(await selfie.getAttribute('aria-pressed'),'true')
      // Two taps between HUD frames must expose each change, even if the
      // next P shortcut freezes the HUD before it can poll the player.
      assert.deepEqual(await selfie.evaluate(button=>{
        const toggle=()=>{ button.click();return button.getAttribute('aria-pressed') }
        return [toggle(),toggle()]
      }),['false','true'])
      await page.keyboard.press('6')
      assert.equal(await selfie.getAttribute('aria-pressed'),'false')
    }
  }
}

export async function testPhoto({browser,hosted,catalog},only=[]){
  for(const area of catalog.areas){
    if(only.length&&!only.includes(area.id))continue
    const context=await browser.newContext({
      viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:1,
    })
    const page=await context.newPage()
    page.setDefaultTimeout(process.env.CI?90000:25000)
    const errors=[]
    page.on('pageerror',err=>errors.push(err.message))
    page.on('response',r=>{if(r.status()>=400)errors.push([r.status(),r.url()])})
    try{
      await page.addInitScript(()=>{
        Element.prototype.requestFullscreen=undefined
        window.sharedShots=[]
        Object.defineProperties(navigator,{
          canShare:{value:data=>data.files?.length===1&&data.files[0] instanceof File},
          share:{value:async data=>{
            window.sharedShots.push([...Object.keys(data),data.files[0].type,data.files[0].size])
            throw new DOMException('Dismissed','AbortError')
          }},
        })
      })
      const path=area.path.slice(1)+(area.id==='yuquan'?'?travel=yuquan&anchor=gate':'')
      await page.goto(hosted+path,{waitUntil:'domcontentloaded',timeout:90000})
      await page.locator('[data-boot].done').waitFor({state:'attached',timeout:90000})
      if(area.id!=='yuquan')await page.locator('#title [data-act=start]').tap()
      await page.locator('.rotated .hud-radar').waitFor()
      await checkPhoto(page,area,true)
      if(area.id!=='yuquan')await checkModes(page)
      assert.deepEqual(errors,[])
      console.log('Camera, zoom, downloads, retake and resume',area.id)
    }finally{await context.close()}
  }
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const catalog=readAreas(),only=process.argv.slice(2)
  for(const id of only)assert.ok(catalog.areas.some(a=>a.id===id),'未登记的校区 '+id)
  const {browser,base,close}=await startSession(catalog.home)
  try{await testPhoto({browser,hosted:base,catalog},only)}
  finally{await close()}
}
