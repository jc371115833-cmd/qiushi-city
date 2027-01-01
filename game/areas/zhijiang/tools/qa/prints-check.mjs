import {clickHud,releaseMouse} from '../../../../tests/mouse.mjs'
import assert from 'node:assert/strict'
import {startSession} from '../../../../tools/live.mjs'

const {url,browser,close}=await startSession('zhijiang')
const capture=process.env.QIUSHI_SCENERY==='1'
const errors=[]
async function run(touch){
  const page=await browser.newPage({viewport:touch?{width:390,height:844}:{width:1200,height:740},
    hasTouch:touch,isMobile:touch,acceptDownloads:true})
  page.setDefaultTimeout(35000)
  page.on('pageerror',e=>errors.push(String(e)))
  const click=s=>touch?page.locator(s).tap():clickHud(page.locator(s))
  const key=s=>page.keyboard.press(s)
  const log=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('zhijiang.journal.1')))
  const photo=async name=>{
    if(capture)await page.screenshot({path:'artifacts/zj-v-'+(touch?'touch-':'')+name+'.jpg',quality:93})
  }
  const ready=text=>page.locator('#action').filter({hasText:text}).waitFor()
  const start=async()=>{
    await page.locator('[data-boot][hidden]').waitFor({state:'attached'})
    await click(touch?'#portrait-start':'#begin')
    if(!touch)await releaseMouse(page)
  }
  const index=async()=>{
    await click('#missionHub')
    await click('[data-task-pick=plates]')
    await click('#prints')
  }
  const checkPanel=async()=>{
    const size=await page.locator('#panel').evaluate(el=>[el.clientWidth,el.scrollWidth])
    assert.ok(size[1]<=size[0]+1,'Overflow in '+size)
  }
  await page.goto(url,{waitUntil:'domcontentloaded'})
  await start()
  if(!touch&&capture){
    for(let i=0;i<3;i++){
      await key('k')
      await page.locator('#q-avatar[open] #q-progress[hidden]').waitFor({state:'attached'})
      await click('#q-avatar [data-section=clothes]')
      await click('#q-avatar [data-world-look="'+[1,6,3][i]+'"]')
      await click('#q-save')
      await page.locator('#q-avatar').waitFor({state:'detached'})
      await page.waitForTimeout(380)
      await photo('coat'+i)
    }
  }
  await index()
  await checkPanel()
  await photo('plate-index')
  await click('#press')
  await ready('套印藏书票')
  await photo('plate-machine')
  await click('#action')
  await click('#fetchPair')
  await ready('寻找图版')
  await photo('plate-stack')
  await click('#action')
  await click('[data-spine="3"]')
  await page.locator('#pairGuide').filter({hasText:'绿色'}).waitFor()
  const pairs=touch?[[2,4,'main','慎思堂']]:[[0,5,'clock','同怀堂'],[2,4,'main','慎思堂'],[1,3,'library','图书馆']]
  for(const [i,[one,two,id,title]] of pairs.entries()){
    if(i){
      await click('#oneMore');await ready('寻找图版');await click('#action')
    }
    await click('[data-spine="'+one+'"]')
    await checkPanel()
    await photo('plate-shelf')
    await click('[data-spine="'+(two===5?4:5)+'"]')
    assert.equal((await log()).loan,undefined)
    await page.locator('#pairGuide').filter({hasText:'再找找'}).waitFor()
    await click('[data-spine="'+two+'"]')
    await page.locator('#toPress').waitFor()
    assert.equal((await log()).loan,id)
    if(i===0){
      await page.reload({waitUntil:'domcontentloaded'})
      await start()
      await index()
      await click('#press')
    }else await click('#toPress')
    await ready('套印藏书票')
    await click('#action')
    await page.locator('#impression').waitFor()
    assert.ok(await page.isDisabled('#impression'))
    await checkPanel()
    await photo('plate-drag')
    if(touch){
      const box=await page.locator('#platen canvas').boundingBox()
      const cdp=await page.context().newCDPSession(page)
      const move=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
      const x=box.x+box.width*.5,y=box.y+box.height*.5
      await move('touchStart',[{x,y}])
      await move('touchMove',[{x:x-32,y:y+24}])
      await move('touchEnd',[])
    }else if(i===0){
      for(let n=0;n<4;n++)await key('ArrowLeft')
      for(let n=0;n<3;n++)await key('ArrowDown')
    }else{
      for(let n=0;n<4;n++)await click('[data-step="0"]')
      for(let n=0;n<3;n++)await click('[data-step="2"]')
    }
    await page.locator('#impression:enabled').waitFor()
    await photo('plate-ready')
    if(touch){
      await page.setViewportSize({width:568,height:320})
      await checkPanel()
      await photo('plate-wide')
    }
    await click('#impression')
    await page.locator('#keepPrint').waitFor()
    assert.equal((await log()).loan,undefined)
    assert.ok((await log()).prints.includes(id))
    const image=page.locator('#platen canvas')
    assert.deepEqual(await image.evaluate(c=>[c.width,c.height]),[1080,1440])
    await photo('print-'+id)
    const pending=page.waitForEvent('download')
    await click('#keepPrint')
    const file=await pending
    assert.equal(file.suggestedFilename(),'之江校区-月轮藏书票-'+title+'.png')
    assert.equal(await file.failure(),null)
    if(capture&&!touch)await file.saveAs('artifacts/zj-'+id+'-bookplate.png')
  }
  if(touch)await page.setViewportSize({width:390,height:844})
  await page.reload({waitUntil:'domcontentloaded'})
  await start();await index()
  assert.equal(await page.locator('.printed').count(),pairs.length)
  await photo('plate-album')
  await click('.printed >> nth=0')
  await page.locator('#keepPrint').waitFor()
  await click('#panel .close')
  await page.close()
}
try{
  await run(false);await run(true)
  assert.deepEqual(errors,[])
  console.log('之江三款藏书票桌面及触屏通过。已检查馆际借版、拒绝错配、断点续印、拖动与方向键、横竖屏和收藏导出。')
}finally{await close()}
