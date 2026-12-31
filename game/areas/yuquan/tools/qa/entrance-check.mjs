import {expectMouse,releaseMouse} from '../../../../tests/mouse.mjs'
import {startSession} from '../../../../tools/live.mjs'
import {readAreas} from '../../../../tools/areas.mjs'
import {testEntrance} from '../../../../tests/campus-entrance.mjs'
import assert from 'node:assert/strict'

async function checkDesktopInput({browser,base}){
  const page=await browser.newPage({viewport:{width:1280,height:800}})
  try{
    await page.goto(base+'?inspect&play=1&plan=free',{waitUntil:'domcontentloaded'})
    await page.locator('#load.done[hidden]').waitFor({state:'attached',timeout:90000})
    await page.evaluate(()=>{
      // Model a conflicting document shortcut, including swallowed releases.
      for(const type of ['keydown','keyup'])document.addEventListener(type,e=>{
        if(/^Key[WASDEF]$/.test(e.code))e.stopImmediatePropagation()
      },true)
    })
    const axes=()=>page.evaluate(()=>{
      const {x,forward}=window.client.input.sample()
      return [x,forward]
    })
    const yaw=()=>page.evaluate(()=>window.client.rig.yaw)
    // First verify an intentional release independently of the initial lock.
    if(!await page.evaluate(()=>!!document.pointerLockElement))await page.mouse.click(520,340)
    await releaseMouse(page)
    await expectMouse(page,false)
    const initial=await yaw()
    await page.mouse.move(520,340)
    await page.mouse.move(565,340)
    assert.equal(await yaw(),initial)
    await page.mouse.click(520,340)
    await expectMouse(page,true)
    const before=await yaw()
    await page.mouse.move(690,365,{steps:7})
    assert.ok(Math.abs(await yaw()-before)>.1,'移动鼠标无需按住左键')
    await page.keyboard.down('Alt')
    await expectMouse(page,false)
    const held=await yaw()
    await page.mouse.move(610,330)
    assert.equal(await yaw(),held)
    await page.keyboard.up('Alt')
    await expectMouse(page,true)
    // A fast release can deliver both change notifications after re-lock.
    await page.evaluate(()=>document.dispatchEvent(new Event('pointerlockchange')))
    await expectMouse(page,true)
    await page.keyboard.press('Alt')
    await expectMouse(page,true)
    const after=await yaw()
    for(const [key,x,y] of [
      ['w',0,1],['a',-1,0],['s',0,-1],['d',1,0],
      ['ArrowUp',0,1],['ArrowLeft',-1,0],['ArrowDown',0,-1],['ArrowRight',1,0]
    ]){
      await page.keyboard.down(key)
      assert.deepEqual(await axes(),[x,y],key)
      await page.keyboard.up(key)
      assert.deepEqual(await axes(),[0,0],key+' release')
    }
    assert.equal(await yaw(),after,'步行时方向键不能同时转动镜头')
    await page.keyboard.press('f')
    await page.locator('#drive .gauge').waitFor()
    await page.keyboard.press('0')
    await page.locator('#drive .gauge').waitFor({state:'hidden'})
    await page.keyboard.press('9')
    await page.locator('[data-campus-story]').click()
    await page.locator('#life').waitFor()
    await expectMouse(page,false)
    const paused=await yaw()
    await page.mouse.move(810,295)
    assert.equal(await yaw(),paused)
    await page.keyboard.press('Escape')
    await page.locator('#life').waitFor({state:'hidden'})
    await page.mouse.click(650,340)
    await releaseMouse(page)
    const free=await yaw()
    await page.mouse.move(720,340)
    assert.equal(await yaw(),free)
    // A denied request must leave the ordinary drag path usable.
    await page.evaluate(()=>{
      const canvas=document.getElementById('game')
      canvas.requestPointerLock=()=>Promise.reject(new DOMException('Denied','NotAllowedError'))
    })
    await page.mouse.click(720,340)
    await expectMouse(page,false)
    await page.mouse.move(650,340,{steps:4})
    assert.ok(Math.abs(await yaw()-free)>.1,'浏览器拒绝自动锁定时，直接移动鼠标仍能环视')
    const dragStart=await yaw()
    await page.mouse.down()
    await page.mouse.move(580,340,{steps:4})
    await page.mouse.up()
    assert.ok(Math.abs(await yaw()-dragStart)>.1,'未获锁定许可时仍能按住拖动')
    await expectMouse(page,false)
    // Even when Pointer Lock is unavailable, fullscreen hides the cursor,
    // passes HUD clicks through and keeps turning at the physical screen edge.
    await page.keyboard.press('F8')
    await page.waitForFunction(()=>document.fullscreenElement&&!document.pointerLockElement&&
      getComputedStyle(document.getElementById('game')).cursor==='none'&&
      getComputedStyle(document.querySelector('#hud button')).pointerEvents==='none')
    await page.mouse.move(1279,340)
    const edgeYaw=await yaw()
    await page.waitForFunction(angle=>Math.abs(window.client.rig.yaw-angle)>.1,edgeYaw)
    await page.mouse.move(660,340)
    await page.keyboard.down('Alt')
    await expectMouse(page,false)
    await page.keyboard.up('Alt')
    await page.waitForFunction(()=>getComputedStyle(document.getElementById('game')).cursor==='none')
    await page.keyboard.press('F8')
    await page.waitForFunction(()=>!document.fullscreenElement)
    await expectMouse(page,false)
    await page.evaluate(()=>{delete document.getElementById('game').requestPointerLock})
    await page.keyboard.press('u')
    await page.locator('#hud.hud-off').waitFor({state:'attached'})
    await page.keyboard.press('u')
    const world=page.locator('dialog.qs-world[open]')
    await page.keyboard.press('y')
    await world.waitFor()
    await page.keyboard.down('w')
    assert.deepEqual(await axes(),[0,0],'旅行弹窗不能触发移动')
    await page.keyboard.up('w')
    await page.keyboard.press('Escape')
    await world.waitFor({state:'hidden'})
    await page.keyboard.press('t')
    await world.getByRole('button',{name:'原分校键位',exact:true}).click()
    await world.getByRole('button',{name:'阵雨',exact:true}).click()
    await page.keyboard.press('Escape')
    await world.waitFor({state:'hidden'})
    await page.keyboard.press('e')
    await page.locator('#drive .gauge').waitFor()
    await page.keyboard.press('e')
    await page.locator('#drive .gauge').waitFor({state:'hidden'})
    await page.keyboard.press('i')
    await page.locator('[data-local-garage]').click()
    await page.locator('#panel[data-tab=garage]').waitFor()
    await page.keyboard.press('Escape')
    await page.goto(base+'?inspect&travel=yuquan&anchor=library',{waitUntil:'domcontentloaded'})
    await page.locator('#load.done[hidden]').waitFor({state:'attached',timeout:90000})
    assert.deepEqual(await page.evaluate(()=>{
      const {mode,profile,g}=window.client
      return [mode(),profile.state.keys,g.options.weather,g.p.x,g.p.z]
    }),['game','legacy','rain',1.9,-473.5])
    assert.equal(new URL(page.url()).searchParams.has('travel'),false)
    // Put the actor inside the lobby after checking the outdoor arrival.
    // The real lift panel must consume its digits before camera shortcuts.
    await page.evaluate(()=>{
      const {g}=window.client,x=2,z=-510.1
      Object.assign(g.p,{x,z,y:g.world.roof(x,z,g.p.y+2.5),grounded:true})
    })
    await page.locator('#library-lift').waitFor()
    assert.equal(await page.locator('#library-lift').getAttribute('aria-keyshortcuts'),'B')
    const view=await page.evaluate(()=>window.client.g.cameraMode)
    async function lift(key,level){
      await page.keyboard.press(key)
      await page.locator('#panel[data-tab=library]').waitFor()
      await page.keyboard.press(String(level))
      await page.waitForFunction(n=>window.client.g.books.level===n,level)
      assert.equal(await page.evaluate(()=>window.client.g.cameraMode),view)
    }
    await lift('b',5)
    await page.keyboard.press('t')
    await world.getByRole('button',{name:'统一键位',exact:true}).click()
    await page.keyboard.press('Escape')
    await world.waitFor({state:'hidden'})
    for(const level of [2,3,4,1])await lift('i',level)
    console.log('鼠标环视、移动、两套上下车键、校园生活、旅行、天气和图书馆五层快捷键通过')
  }finally{await page.close()}
}

const session=await startSession('yuquan')
try{
  await testEntrance({browser:session.browser,hosted:session.base,catalog:readAreas()},false,true)
  await checkDesktopInput(session)
}finally{await session.close()}
