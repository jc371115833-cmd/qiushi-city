import assert from 'node:assert/strict'

// Exercise a shareable origin entirely against the local release ZIP.
// Neither the system clipboard, share sheet nor an external server is used.
export async function testInvitations({browser,origin,analytics,catalog}){
  const context=await browser.newContext({viewport:{width:844,height:390},hasTouch:true,isMobile:true})
  const page=await context.newPage()
  const site='https://campus.example',errors=[]
  page.setDefaultTimeout(process.env.CI?90000:30000)
  page.on('pageerror',error=>errors.push(error.message))
  await context.route(/^https?:/,async route=>{
    const url=new URL(route.request().url())
    if(url.origin===site){
      if(analytics&&url.pathname==='/_qiushi')return route.fulfill({status:204})
      if(url.pathname.startsWith('/game/')){
        const response=await route.fetch({url:origin+url.pathname+url.search})
        if(!response.ok())errors.push(url.href)
        return route.fulfill({response})
      }
    }
    errors.push('Unexpected request '+url.href)
    await route.abort()
  })
  await page.addInitScript(()=>{
    Object.defineProperties(navigator,{
      clipboard:{value:{async writeText(value){
        if(!window.allowCopy)throw new DOMException('Denied','NotAllowedError')
        window.copied=value
      }}},
      canShare:{value:()=>true},
      share:{value:async data=>{
        window.shared=data
        throw new DOMException('Cancelled','AbortError')
      }},
    })
  })
  const at=selector=>page.locator(selector)
  const click=selector=>at(selector).tap()
  try{
    const entry=site+'/game/zhoushan/'
    await page.goto(entry+'?travel=zhoushan&anchor=dock&source=test#personal',{waitUntil:'domcontentloaded'})
    await at('#place').filter({hasText:'皮划艇码头'}).waitFor()
    const original=page.url()
    await page.keyboard.press('y')
    await click('[data-invite-open]')
    const area=at('[data-invite-area]'),stop=at('[data-invite-stop]')
    await area.waitFor()
    assert.equal(await area.inputValue(),'zhoushan')
    assert.equal(await area.locator('option').count(),catalog.areas.length)
    await click('[data-invite-copy]')
    const fallback=at('.qw-invite input')
    await fallback.waitFor()
    assert.equal(await fallback.inputValue(),entry+'?travel=zhoushan&anchor=gate')
    assert.ok(await fallback.evaluate(el=>el.selectionStart===0&&el.selectionEnd===el.value.length))
    await area.selectOption('xixi')
    await stop.selectOption('light')
    assert.ok(await fallback.isHidden())
    const href=site+'/game/xixi/index.html?travel=xixi&anchor=light'
    await click('[data-invite-edition="night"]')
    const save=at('[data-invite-save]')
    assert.equal(await save.getAttribute('download'),'Qiushi-City-xixi-light-night.png')
    await at('.qw-invite img').evaluate(img=>img.decode())
    assert.ok(await save.evaluate(a=>a.href.startsWith('data:image/png;base64,')&&a.href===document.querySelector('.qw-invite img').src))
    await page.evaluate(()=>{window.allowCopy=true})
    await click('[data-invite-copy]')
    assert.equal(await page.evaluate(()=>window.copied),href)
    await click('[data-invite-share]')
    assert.deepEqual(await page.evaluate(()=>window.shared),{
      title:'GTA：求是之城',text:'西溪 · 世纪之光',url:href,
    })
    assert.equal(await at('.qw-message.qw-warning').count(),0)
    await page.keyboard.press('Escape')
    assert.ok(await at('[data-invite-open]').evaluate(el=>el===document.activeElement))
    assert.equal(page.url(),original)
    await page.keyboard.press('Escape')
    await at('dialog[data-world-menu][open]').waitFor({state:'hidden'})
    await page.goto(href,{waitUntil:'domcontentloaded'})
    await at('#place').filter({hasText:'世纪之光'}).waitFor()
    assert.equal(page.url(),href.split('?')[0])
    assert.deepEqual(errors,[])
    console.log('Travel invitation: clipboard fallback, share cancellation and direct landing on Xixi')
  }finally{
    await page.close()
    await context.unrouteAll({behavior:'wait'})
    await context.close()
  }
}
