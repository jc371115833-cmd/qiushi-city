import {expectMouse} from '../../../../tests/mouse.mjs'
import assert from 'node:assert/strict'
import {startSession} from '../../../../tools/live.mjs'

// Intercept the opt-in build on loopback, including the change from active to paused.
process.env.VITE_ANALYTICS='1'
const {browser,url,close}=await startSession('zhijiang')
try{
  const page=await browser.newPage({viewport:{width:1260,height:740},hasTouch:true})
  const errors=[]
  await page.route('**/_qiushi',route=>route.fulfill({status:204}))
  const transition=async(selector,event)=>{
    const request=page.waitForRequest(r=>r.url().endsWith('/_qiushi')&&r.postDataJSON()?.event===event,{timeout:12000})
    const [sent]=await Promise.all([request,page.locator(selector).click()])
    assert.equal(sent.postDataJSON().area,'zhijiang')
  }
  page.setDefaultTimeout(70000)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(/Shader Error|INVALID_FRAMEBUFFER|GL_INVALID_/.test(m.text()))errors.push(m.text())})
  const key=s=>page.keyboard.press(s)
  const click=s=>page.locator(s).click()
  const tap=s=>page.locator(s).tap()
  const book=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('zhijiang.journal.1')))
  const waitFor=(s,label)=>page.locator(s).filter({hasText:label}).waitFor()
  const start=async()=>{
    await page.locator('[data-boot][hidden]').waitFor({state:'attached'})
    await click('#begin')
    await expectMouse(page,false) // Touch-capable browser, even at desktop width.
  }
  const capture=async id=>{
    if(process.env.QIUSHI_SCENERY==='1')await page.screenshot({path:'artifacts/zj-v-club-'+id+'.jpg',quality:92})
  }
  const pick=async(...pieces)=>{
    for(const id of pieces)await click('[data-piece="'+id+'"]')
  }
  const deliver=async(...pieces)=>{
    await pick(...pieces);await click('#deliver');await click('#continueClub')
  }
  async function save(s,pattern){
    const done=page.waitForEvent('download')
    await click(s)
    const print=await done
    assert.match(print.suggestedFilename(),pattern)
    assert.equal(await print.failure(),null)
  }
  await page.goto(url,{waitUntil:'domcontentloaded'})
  await start()
  await click('#time');await key('j');await click('#start');await click('[data-task-pick=film]');await click('#program')
  await click('[data-room="post"]')
  await waitFor('#place','邮递服务站')
  await key('e');await click('#upstairs')
  await waitFor('#place','之江生活超市')
  await key('e');await capture('supplies')
  await deliver('cloth','notebook','tape')
  await waitFor('#place','邮递服务站')
  await key('e');await deliver(2)
  await waitFor('#place','慎思堂')
  await key('e')
  await pick('east','villa','west');await click('#deliver')
  await waitFor('#clubFeedback','第 2 格')
  assert.equal(await page.locator('.slots .filled').count(),1)
  assert.deepEqual((await book()).clips,['market','post'])
  await click('#undo');await pick('villa');await click('#restart')
  await deliver('east','west','villa')
  await waitFor('#place','图书馆')
  await key('e');await capture('library')
  await deliver('library','clock','zeng')
  await waitFor('#place','之江食堂')
  await key('e');await deliver('buns','noodles','porridge')
  await waitFor('#action','放映机')
  await key('e');await click('#ticketDesk')
  await waitFor('#place','之江文创店')
  await key('e');await click('[data-choice="villa"]')
  await capture('ticket')
  await save('#saveTicket',/放映纪念票\.png$/)
  assert.equal((await book()).cover,'villa')
  await page.reload({waitUntil:'domcontentloaded'})
  await start()
  await key('j');await click('[data-task-pick=film]');await click('#program')
  assert.equal(await page.locator('.club-stops button.done').count(),5)
  await capture('program')
  await click('[data-room="chapel"]')
  await waitFor('#action','放映机')
  await key('e')
  await page.locator('#project').waitFor()
  await transition('#project','beat')
  await page.locator('#cinema:not([hidden])').waitFor()
  await transition('#pauseFilm','pause')
  await waitFor('#pauseFilm','继续')
  await transition('#pauseFilm','beat')
  await transition('#pauseFilm','pause')
  const titles=['之江一日','月轮山下','早课','午后','过桥','斜阳','灯火']
  for(const [i,name] of titles.entries()){
    if(i)await key('ArrowRight')
    await waitFor('#filmTitle strong',name)
    await capture('frame-'+i)
  }
  await key('ArrowLeft')
  await waitFor('#filmTitle strong','斜阳')
  await save('#cinema [data-key="p"]',/之江一日-斜阳\.png$/)
  await key('Escape')
  await waitFor('#place','都克堂')
  await waitFor('#action','放映机')
  assert.equal((await book()).next,0)
  assert.equal((await book()).time,1)
  await key('i')
  await page.setViewportSize({width:390,height:844})
  await tap('#map');await tap('#buildingTab')
  await tap('#entryList [data-id="visitor"]');await tap('#travel')
  await waitFor('#action','进入')
  await tap('#action');await waitFor('#place','访客大厅')
  await tap('#floor');await waitFor('#place','之江文创店')
  const leave=await page.locator('#action').boundingBox(),desk=await page.locator('#toDesk').boundingBox()
  const gap=Math.max(leave.x-desk.x-desk.width,desk.x-leave.x-leave.width,
    leave.y-desk.y-desk.height,desk.y-leave.y-leave.height)
  assert.ok(gap>=4,'横屏或旋转屏触摸时，离开和印票台按钮分别可点')
  await capture('shop-mobile')
  await tap('#toDesk');await waitFor('#action','挑选票面')
  await tap('#action')
  assert.equal(await page.locator('[data-choice="villa"]').getAttribute('aria-pressed'),'true')
  await tap('[data-choice="main"]')
  assert.equal((await book()).cover,'main')
  await tap('[data-choice="villa"]')
  assert.ok(await page.locator('#panel').evaluate(p=>p.scrollHeight<=p.clientHeight+1),'横屏票面、六幅插画和两个按钮同屏显示')
  await capture('ticket-mobile')
  await tap('#program');await tap('[data-room="chapel"]')
  await waitFor('#action','放映机')
  await tap('#action');await tap('#project')
  await tap('#pauseFilm');await waitFor('#pauseFilm','继续')
  await capture('screen-mobile')
  for(let i=1;i<titles.length;i++)await tap('#cinema [data-key="arrowright"]')
  await tap('#pauseFilm')
  await page.locator('#cinema').waitFor({state:'hidden'})
  await waitFor('#place','都克堂')
  assert.deepEqual(errors,[])
  console.log('之江放映会通过五站、退格改错、取件前置、楼层、纪念票、断点、暂停统计、七组镜头、剧照、触控、退出与片尾回礼堂。')
}finally{await close()}
