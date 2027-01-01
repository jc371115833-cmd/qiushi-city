import {clickHud} from '../../../../tests/mouse.mjs'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {startSession} from '../../../../tools/live.mjs'

const {browser,url,close}=await startSession('zhijiang')
const errors=[]
const scenery=process.env.QIUSHI_SCENERY==='1'

async function visit(touch){
  const viewport=touch?{width:390,height:844}:{width:1366,height:820}
  const page=await browser.newPage({viewport,hasTouch:touch,isMobile:touch,acceptDownloads:true})
  const path='artifacts/zj-press-'+viewport.width+'-'
  page.setDefaultTimeout(45000)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{
    if(/Shader Error|VALIDATE_STATUS|INVALID_FRAMEBUFFER|WebGL: INVALID_|GL_INVALID_/.test(m.text()))errors.push(m.text())
  })
  const click=s=>touch?page.locator(s).tap():clickHud(page.locator(s))
  const key=s=>page.keyboard.press(s)
  const paper=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('zhijiang.journal.1')).paper)
  const screenshot=async name=>{
    if(scenery)await page.screenshot({path:path+name+'.jpg',quality:95})
  }
  async function fit(name){
    const excess=await page.locator('#panel.press-ui').evaluate(el=>el.scrollWidth-el.clientWidth)
    assert.ok(excess<3,name+' 横向溢出 '+excess+' px')
    await screenshot(name)
  }
  async function start(){
    await page.goto(url,{waitUntil:'domcontentloaded'})
    await page.locator('[data-boot][hidden]').waitFor({state:'attached'})
    await click('[data-home-setup]')
    await click('[data-spawn="clock"]')
    if(touch)await page.uncheck('#wide')
    await click('#begin')
    await page.locator('#missionHub').waitFor()
  }
  async function journal(){
    if(touch)await click('#missionHub')
    else await key('j')
    await click('[data-task-pick=paper]')
    assert.equal(await page.locator('#paper').count(),1,'纸飞机与校刊不得共用 DOM id')
    await click('#readGazette')
  }
  async function speak(name){
    await page.locator('#action').filter({hasText:'校刊 · 找'+name}).waitFor()
    if(touch)await click('#action')
    else await key('e')
    await page.locator('#panel.press-ui').waitFor()
    if(await page.locator('#panel.press-talk').count())assert.ok((await page.locator('.press-byline').innerText()).includes(name))
  }
  async function print(topic,reply,frame,layout,title){
    await click('#selectPhoto')
    await page.locator('#frame-1 canvas').waitFor()
    await fit(topic+'-pictures')
    const photos=await page.locator('.press-frames canvas').evaluateAll(nodes=>nodes.map(canvas=>{
      const c=canvas.getContext('2d')
      const data=c.getImageData(0,0,canvas.width,canvas.height).data
      const samples=[]
      for(let i=0;i<data.length;i+=1244)samples.push(data[i+1])
      return samples
    }))
    assert.equal(photos.length,2)
    for(const values of photos)assert.ok(Math.max(...values)-Math.min(...values)>75,'底片缺少层次')
    assert.notDeepEqual(photos[0],photos[1])
    await click('#backQuote')
    await click('#selectPhoto')
    await click('#frame-'+frame)
    assert.deepEqual((await paper()).draft,{topic,reply,frame})
    await click('#paperTravel')
    await speak('乔禾')
    const sheet=page.locator('.press-sheet canvas')
    await sheet.waitFor()
    const initial=await sheet.getAttribute('aria-label')
    await click('#headline-1')
    assert.notEqual(await sheet.getAttribute('aria-label'),initial)
    await click('#headline-'+title)
    await click('#format-'+layout)
    await click('#cancelDraft')
    await click('#keepDraft')
    assert.equal(await page.locator('#format-'+layout).getAttribute('aria-pressed'),'true')
    assert.equal(await page.locator('#headline-'+title).getAttribute('aria-pressed'),'true')
    await fit(topic+'-proof')
    if(touch){
      await page.setViewportSize({width:844,height:390})
      await fit(topic+'-landscape')
      await page.setViewportSize(viewport)
    }
    await click('#publish')
    await page.locator('#saveIssue').waitFor()
    const saved=await paper()
    assert.deepEqual(saved.issues.at(-1),{topic,reply,frame,layout,title})
    assert.equal(saved.draft,undefined)
    await fit(topic+'-published')
    await click('.press-article summary')
    assert.match(await page.locator('.press-article[open]').innerText(),topic==='bookcart'?/林择.*放晴了/:/闻夏.*折椅|闻夏.*椅子/)
    await page.waitForFunction(()=>{
      const panel=document.querySelector('#panel').getBoundingClientRect()
      const article=document.querySelector('.press-article').getBoundingClientRect()
      const fact=document.querySelector('.press-article small').getBoundingClientRect()
      const close=document.querySelector('#panel .close').getBoundingClientRect()
      return article.top>=panel.top-1&&fact.bottom<=panel.bottom+1&&close.top>=panel.top-1
    })
    await fit(topic+'-reading')
    await click('.press-article summary')
    await sheet.waitFor({state:'visible'})
    const exporting=page.waitForEvent('download')
    await click('#saveIssue')
    const file=await exporting
    assert.match(file.suggestedFilename(),/^山窗-0[12]-.+\.png$/)
    const data=await readFile(await file.path())
    assert.equal(data.readUInt32BE(16),1600)
    assert.equal(data.readUInt32BE(20),2080)
    if(scenery)await file.saveAs(path+topic+'.png')
    await click('#backPress')
  }
  try{
    await start()
    await journal()
    await click('#paperGuide')
    await page.locator('.hud-route').filter({hasText:'山窗报摊'}).waitFor()
    await click('#map')
    await click('#places [data-id="press"]')
    await click('#travel')
    await speak('乔禾')
    await fit('pitch')
    await click('#pitch-promptbook')
    await click('#paperMap')
    assert.equal(await page.locator('#mapTheme').inputValue(),'山窗校刊')
    assert.equal(await page.locator('#places button[data-row]:visible').count(),3)
    assert.match(await page.locator('#map-box strong').innerText(),/排练记录台/)
    await click('#travel')
    await speak('闻夏')
    await fit('rehearsal')
    await click('#ask-0')
    await click('#changeQuestion')
    await click('#ask-1')
    assert.deepEqual((await paper()).draft,{topic:'promptbook',reply:1})
    if(touch)await click('#panel .close')
    else await key('Escape')
    await start()
    await journal()
    await click('#paperTravel')
    await speak('闻夏')
    await print('promptbook',1,0,0,1)
    const first=await paper()
    await click('#pitch-promptbook')
    await click('#cancelDraft')
    await click('#keepDraft')
    assert.equal((await paper()).draft.topic,'promptbook')
    await click('#cancelDraft')
    await click('#withdraw')
    assert.deepEqual(await paper(),first)
    await click('#pitch-bookcart')
    await click('#paperTravel')
    await speak('林择')
    await fit('bookcart')
    await click('#ask-0')
    await print('bookcart',0,1,1,0)
    await fit('archive')
    const both=await paper()
    assert.equal(both.issues.length,2)
    await click('#panel .close')
    await page.locator('#action').filter({hasText:'找乔禾'}).waitFor()
    await screenshot('rack')
    await start()
    await journal()
    assert.deepEqual(await paper(),both)
    await click('#read-bookcart')
    assert.match(await page.locator('.press-sheet canvas').getAttribute('aria-label'),/一张借来的晴天/)
    await click('#backPress')
    await click('#read-promptbook')
    assert.match(await page.locator('.press-sheet canvas').getAttribute('aria-label'),/最后一把折椅/)
    await click('#panel .close')
    await page.locator('#hud:not([inert])').waitFor()
    console.log(viewport.width,'报摊寻路、采访换题、草稿续编、取景、排版、付印、撤稿与双刊重读通过')
  }catch(error){
    await screenshot('failure')
    throw error
  }finally{await page.close()}
}
try{
  await visit(false)
  await visit(true)
  assert.deepEqual(errors,[])
}finally{await close()}
