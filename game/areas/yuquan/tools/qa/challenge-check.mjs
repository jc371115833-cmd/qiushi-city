import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {startSession} from '../live.mjs'

// Serve a public-looking origin entirely from local Vite. Never touch the
// user's clipboard, share sheet, live game or analytics server.
const site='https://campus.example'
export async function checkChallenge({base,browser},touch=false){
  const width=touch?844:1280,height=touch?390:720
  const context=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch})
  const page=await context.newPage(),errors=[]
  page.setDefaultTimeout(60000)
  page.on('pageerror',e=>errors.push(e.message))
  await context.routeWebSocket(/.*/,()=>{})
  await context.route(/^https?:/,async route=>{
    const url=new URL(route.request().url())
    if(url.origin!==site&&url.origin!==new URL(base).origin){errors.push('Unexpected request '+url.origin);return route.abort()}
    const response=await route.fetch({url:new URL(url.pathname+url.search,base).href})
    return route.fulfill({response})
  })
  await page.addInitScript(()=>{
    Object.defineProperties(navigator,{
      clipboard:{value:{async writeText(value){
        if(!window.allowCopy)throw new DOMException('Denied','NotAllowedError')
        window.copied=value
      }}},
      canShare:{value:()=>true},
      share:{value:async data=>{window.shared=data;throw new DOMException('Cancelled','AbortError')}},
    })
  })
  const at=selector=>page.locator(selector)
  const click=selector=>touch?at(selector).tap():at(selector).click()
  const tap=action=>click('[data-act="'+action+'"]:visible')
  const pause=()=>touch?tap('pause'):page.keyboard.press('Escape')
  const target=()=>page.evaluate(()=>window.client.g.active?.descent?.challenge)
  const snap=async name=>{
    await page.waitForTimeout(300)
    await page.screenshot({path:'artifacts/challenge/'+name+width+'.jpg',quality:90})
  }
  const title='[data-act="downhill"]'
  const visit=async hash=>{
    await page.goto(site+'/?inspect&ref=private'+hash,{waitUntil:'domcontentloaded'})
    await at('#load.done').waitFor({state:'attached'})
    await at('#load').waitFor({state:'hidden'})
    await at(title).waitFor()
    assert.equal(await page.evaluate(()=>client.mode()),'title')
  }
  try{
    await mkdir('artifacts/challenge',{recursive:true})
    const hash='#downhill=1.12.5234',goal={pages:12,centiseconds:5234}
    await visit('#downhill=1.999.5234')
    assert.doesNotMatch(await at(title).innerText(),/接受挑战/)
    await page.evaluate(hash=>{location.hash=hash},hash)
    await at(title).filter({hasText:'52.34'}).waitFor()
    await snap('title')
    await tap('downhill')
    assert.deepEqual(await target(),goal)
    await at('#task').filter({hasText:'52.34'}).waitFor()
    await snap('ride')
    await pause()
    await at('#panel-root.pause').waitFor()
    await tap('startJob.downhill')
    assert.deepEqual(await target(),goal)

    // Accelerate time using the real simulation and board steering. No score,
    // completion or medal is injected. The panel opens via the regular event.
    const complete=steer=>page.evaluate(async steer=>{
      const {neutral}=await import('/areas/yuquan/src/state.ts')
      const {g,events}=client
      for(let i=0;i<4500&&g.active;i++){
        const board=g.active.descent,controls=neutral()
        if(steer)controls.x=board.next?.side??0
        g.tick(1/60,controls)
        if(g.events.length)events()
      }
      return {pages:g.journal.hillPages,centiseconds:Math.round(g.journal.jobs.downhill.best*100)}
    },steer)
    const own=await complete(true)
    assert.equal(own.pages,13)
    await at('[data-verdict=more]').waitFor()
    await snap('result')
    await tap('hillInvite')
    const card=at('.hill-invite img')
    await card.waitFor()
    await card.evaluate(img=>img.decode())
    await snap('invite')
    await click('[data-invite-copy]')
    const fallback=at('.hill-invite input')
    await fallback.waitFor()
    assert.ok(await fallback.evaluate(el=>el.selectionStart===0&&el.selectionEnd===el.value.length))
    const link=site+'/#downhill=1.13.'+own.centiseconds
    assert.equal(await fallback.inputValue(),link)
    await page.keyboard.press('Escape')
    await at('[data-verdict=more]').waitFor()
    await tap('hillInvite')
    await page.evaluate(()=>{window.allowCopy=true})
    await click('[data-invite-copy]')
    assert.equal(await page.evaluate(()=>window.copied),link)
    await click('[data-invite-share]')
    assert.equal(await page.evaluate(()=>window.shared.url),link)
    assert.doesNotMatch(await at('.hill-invite [role=status]').innerText(),/未完成/)
    const downloaded=page.waitForEvent('download')
    await click('[data-invite-save]')
    await (await downloaded).saveAs('artifacts/challenge/invite'+width+'.png')
    await tap('back')
    await tap('startJob.downhill')
    assert.deepEqual(await target(),goal)
    await complete(false)
    await at('[data-verdict=fewer]').waitFor()
    await snap('miss')
    assert.equal(await at('[data-act=hillInvite]').count(),0)
    await tap('startJob.downhill')
    assert.deepEqual(await target(),goal)
    await pause()
    await tap('abort')
    assert.equal(await page.evaluate(()=>client.g.active),null)
    await tap('missions')
    await tap('pickJob.downhill')
    await tap('startJob.downhill')
    assert.equal(await target(),undefined)

    // Enter by a fresh invitation. Starting normally leaves the target dormant.
    await page.goto('about:blank')
    await visit(new URL(link).hash)
    assert.match(await at(title).innerText(),/13 页/)
    await tap('start')
    assert.equal(await page.evaluate(()=>client.g.active),null)
    assert.equal(await page.evaluate(()=>client.g.journal.hillPages),13)
    if(!touch){
      // No link to the developer's computer on localhost. The original score
      // card and free exploration remain available without the share sheet.
      await page.goto(base+'?inspect',{waitUntil:'domcontentloaded'})
      await at('#load.done').waitFor({state:'attached'})
      await at('#load').waitFor({state:'hidden'})
      await tap('downhill')
      assert.equal(await target(),undefined)
      await complete(true)
      assert.equal(await at('[data-act=hillInvite]').count(),0)
      await at('[data-act=rollSave]').waitFor()
      await tap('back')
      assert.equal(await page.evaluate(()=>client.g.active),null)
    }
    assert.deepEqual(errors,[])
    console.log('Longboard invitation',width,'px',own,'accepted, retried, shared and declined')
  }finally{
    // Let pending media responses finish before disposing route.fetch's
    // request context. A closed tab cannot initiate more requests.
    await page.close()
    await context.unrouteAll({behavior:'wait'})
    await context.close()
  }
}

if(import.meta.url===pathToFileURL(process.argv[1]).href){
  const session=await startSession()
  try{for(const touch of [false,true])await checkChallenge(session,touch)}
  finally{await session.close()}
}
