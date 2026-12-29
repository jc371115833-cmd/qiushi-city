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
    await page.mouse.move(520,340)
    const before=await yaw()
    await page.mouse.move(690,365,{steps:7})
    assert.ok(Math.abs(await yaw()-before)>.1,'移动鼠标无需按住左键')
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
    await page.keyboard.press('y')
    await page.locator('#life').waitFor()
    const paused=await yaw()
    await page.mouse.move(810,295)
    assert.equal(await yaw(),paused)
    console.log('桌面鼠标环视、菜单停转、WASD 和方向键移动、上下车及文档快捷键冲突通过')
  }finally{await page.close()}
}

const session=await startSession('yuquan')
try{
  await testEntrance({browser:session.browser,hosted:session.base,catalog:readAreas()},false,true)
  await checkDesktopInput(session)
}finally{await session.close()}
