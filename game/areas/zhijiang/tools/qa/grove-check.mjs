import {clickHud} from '../../../../tests/mouse.mjs'
import assert from 'node:assert/strict'
import {startSession} from '../../../../tools/live.mjs'

const {browser,url,close}=await startSession('zhijiang')
const errors=[]
async function visit(touch){
  const width=touch?390:1366,height=touch?844:820
  const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,acceptDownloads:true})
  page.setDefaultTimeout(60000)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{
    if(/Shader Error|VALIDATE_STATUS|INVALID_FRAMEBUFFER|WebGL: INVALID_|GL_INVALID_/.test(m.text()))errors.push(m.text())
  })
  const click=s=>touch?page.locator(s).tap():clickHud(page.locator(s))
  const key=k=>page.keyboard.press(k)
  const screenshot=async name=>{
    if(process.env.QIUSHI_SCENERY==='1')await page.screenshot({path:'artifacts/zj-leaf-'+width+'-'+name+'.jpg',quality:94})
  }
  const book=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('zhijiang.journal.1')))
  const board=page.locator('#leafPaper canvas')
  const result=page.locator('#leafResult')
  const cdp=touch?await page.context().newCDPSession(page):null
  const gesture=async (x,y,end)=>{
    const b=await board.boundingBox(),p=t=>({x:b.x+(x+(end-x)*t)*b.width,y:b.y+y*b.height})
    if(cdp){
      const send=(type,t)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:t===undefined?[]:[p(t)]})
      await send('touchStart',0);await send('touchMove',.4);await send('touchMove',1);await send('touchEnd')
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(resolve)))
    }else{
      await page.mouse.move(p(0).x,p(0).y);await page.mouse.down()
      await page.mouse.move(p(1).x,p(1).y,{steps:3});await page.mouse.up()
    }
  }
  async function rub(id){
    await board.waitFor()
    assert.equal(await board.evaluate(el=>el===document.activeElement),true)
    if(!touch&&id==='camphor'){
      for(const direction of ['Left','Down','Right','Up','Left']){
        for(let i=0;i<4;i++)await key('Arrow'+direction)
      }
    }
    for(const y of [.24,.42,.6,.78,.12]){
      if(await result.isVisible())break
      await gesture(.08,y,.92)
    }
    await result.waitFor()
    assert.equal(await page.locator('#leafLevel').evaluate(el=>el.value),100)
    await screenshot(id+'-done')
  }
  await page.goto(url,{waitUntil:'domcontentloaded'})
  await page.locator('[data-boot][hidden]').waitFor({state:'attached'})
  await click('[data-home-setup]')
  await click('[data-spawn="sweetgum"]')
  if(touch)await page.uncheck('#wide')
  await click('#begin')
  const label=species=>page.locator('#action').filter({hasText:'叶拓 · '+species}).waitFor()
  await label('枫香')
  if(!touch){
    await key('t')
    await page.getByRole('button',{name:'金秋',exact:true}).click()
    await key('Escape')
  }
  await screenshot('sweetgum')
  await click('#action')
  await board.waitFor()
  await gesture(.01,.04,.04)
  assert.equal(await page.locator('#leafLevel').evaluate(el=>el.value),0)
  await gesture(.4,.5,.57)
  const percent=()=>page.locator('#leafLevel').evaluate(el=>el.value)
  const n=await percent()
  assert.ok(n>0&&n<75)
  await gesture(.4,.5,.57)
  assert.ok(Math.abs(n-await percent())<=1)
  await screenshot('partial')
  if(touch){
    // Releasing a stroke after the device turns must not paint a line
    // across the newly oriented paper or finish the leaf on its own.
    const box=await board.boundingBox()
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+4,y:box.y+4}]})
    const beforeTurn=await percent()
    await page.setViewportSize({width:844,height:390})
    await page.waitForFunction(()=>innerWidth>innerHeight)
    const rotated=await board.boundingBox()
    await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:rotated.x+rotated.width*.8,y:rotated.y+rotated.height*.6}]})
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
    assert.equal(await percent(),beforeTurn)
    await page.setViewportSize({width:390,height:844})
  }
  await click('#panel .close')
  await board.waitFor({state:'detached',timeout:8000})
  assert.equal((await book()).leaves,undefined)
  await click('#action');await rub('sweetgum')
  assert.deepEqual((await book()).leaves,['sweetgum'])
  await click('#leafNext')
  assert.equal(await page.locator('#mapTheme').inputValue(),'古树寻访')
  assert.equal(await page.locator('#places button[data-row]:visible').count(),2)
  assert.match(await page.locator('#map-box strong').innerText(),/三号楼古樟/)
  await screenshot('route')
  await click('#pin')
  await page.locator('.hud-route').filter({hasText:'三号楼古樟'}).waitFor()
  if(touch)await page.setViewportSize({width:844,height:390})
  await click('#map')
  await click('#places [data-id="camphor"]')
  await click('#travel')
  await label('香樟')
  await screenshot('camphor')
  await click('#action');await rub('camphor')
  assert.deepEqual((await book()).leaves,['sweetgum','camphor'])
  let downloads=0
  page.on('download',()=>downloads++)
  const exportSheet=page.waitForEvent('download',{timeout:9000})
  await click('#leafNext')
  const file=await exportSheet
  assert.equal(file.suggestedFilename(),'之江校区-古树叶谱.png')
  if(process.env.QIUSHI_SCENERY==='1')await file.saveAs('artifacts/zj-leaf-'+width+'-album.png')
  await click('#leafIndex')
  await screenshot('index')
  assert.equal(downloads,1)
  await click('#panel .close')
  await page.reload({waitUntil:'domcontentloaded'})
  await page.locator('[data-boot][hidden]').waitFor({state:'attached'})
  await click('#begin')
  await key('j')
  await page.locator('[data-task-pick=grove]').filter({hasText:'2 / 2'}).waitFor()
  await click('[data-task-pick=grove]')
  await click('#grove')
  await page.locator('#saveTrees').waitFor()
  assert.equal(await page.locator('.pressed-leaf').count(),2)
  await page.close()
  console.log(width,'古树实景、触笔覆盖与中断、下一站导航、两张叶拓与叶谱读档通过')
}
try{
  await visit(false)
  await visit(true)
  assert.deepEqual(errors,[])
}finally{await close()}
