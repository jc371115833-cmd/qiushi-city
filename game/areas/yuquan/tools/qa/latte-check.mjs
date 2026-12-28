import {selectCases} from '../../../../tools/browser-suites.mjs'
import {strict as assert} from 'node:assert'
import {live,startSession} from '../live.mjs'
import {readFile,copyFile} from 'node:fs/promises'

const screens=selectCases([[1440,850],[844,390],[390,844],[375,812],[568,320]])
const {browser,url,close}=await startSession()
try{
  for(const [width,height] of screens){
    const touch=width<1000,rotated=width===390
    const {page,snap,finish,tap,key,enter}=await live(browser,{width,height,touch,url})
    const cdp=await page.context().newCDPSession(page)
    const interact=()=>touch?tap('interact'):key('e')
    if(rotated)await tap('start')
    else await enter()
    await page.evaluate(async()=>{
      const {g,events}=client
      const {coffee}=await import('/areas/yuquan/src/world/dining/dining.ts')
      if(!g.travel(coffee,Math.PI/2))throw Error('café unreachable')
      events()
    })
    await page.waitForFunction(()=>client.g.shop===8)
    await interact()
    await tap('shopPick.1')
    await snap('cupShop'+width)
    if(touch)await tap('latteStart')
    else await key('l')
    await page.locator('.cup-stage canvas').waitFor()
    await snap('cupGuide'+width,330)
    const data=await page.evaluate(async()=>{
      const {designs}=await import('/areas/yuquan/src/activities/dining/latte.ts')
      const {radius,size}=await import('/areas/yuquan/src/ui/media/latteCup.ts')
      const panel=document.getElementById('panel-root')
      return {ratio:radius/size,lines:designs[0].lines,clipped:[panel.scrollWidth-panel.clientWidth,panel.scrollHeight-panel.clientHeight]}
    })
    console.log('layout',width,data.clipped)
    assert.ok(data.clipped.every(t=>t<=1))
    const take=page.locator('[data-act="cupTake"]')
    assert.ok(await take.isDisabled())
    if(!touch){
      await key('Space');await key('ArrowDown');await key('Space')
      assert.ok(await take.isEnabled())
      await key('Backspace')
      assert.ok(await take.isDisabled())
    }
    const draw=async line=>{
      const b=await page.locator('.cup-stage canvas').boundingBox()
      for(const [i,[u,v]] of line.entries()){
        const x=b.x+b.width*(.5+data.ratio*(rotated?-v:u))
        const y=b.y+b.height*(.5+data.ratio*(rotated?u:v))
        if(touch)await cdp.send('Input.dispatchTouchEvent',{type:i?'touchMove':'touchStart',touchPoints:[{x,y,id:1}]})
        else{
          await page.mouse.move(x,y)
          if(!i)await page.mouse.down()
        }
      }
      if(touch)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
      else await page.mouse.up()
    }
    await draw(data.lines[0])
    assert.ok(await take.isEnabled(),'pointer starts the design')
    const choose=async i=>{
      await tap('cupPick.'+i)
      await page.locator('[data-act="cupPick.'+i+'"][aria-pressed="true"]').waitFor({timeout:2300})
    }
    await choose(3)
    assert.ok(await take.isDisabled())
    await draw([[0,-.2],[0,.25],[.301,.014]])
    await tap('cupUndo');await page.locator('[data-act="cupTake"]:disabled').waitFor({timeout:2600})
    await choose(0)
    assert.ok(await take.isEnabled())
    await draw(data.lines[1])
    await snap('cupDone'+width,337)
    const result=parseInt(await page.locator('.cup-state b').textContent(),10)
    console.log('score',width,result)
    assert.ok(result>=96)
    if(width===1440||rotated){
      const [file]=await Promise.all([page.waitForEvent('download',{timeout:7000}),tap('cupSave')])
      const path=await file.path(),png=await readFile(path)
      assert.ok(file.suggestedFilename().endsWith('.png'))
      assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[1080,1350])
      await copyFile(path,'artifacts/latte'+width+'.png')
    }
    await tap('cupTake')
    await page.waitForFunction(()=>client.mode()==='game')
    const post=await page.evaluate(()=>[client.g.journal.latte,client.g.brew,client.g.teaSeconds])
    assert.deepEqual(post[0],[result,0,0])
    assert.equal(post[1],4)
    assert.ok(post[2]>115)
    await interact();await tap('latteStart')
    await page.locator('[data-act="cupPick.1"][aria-pressed=true]').waitFor()
    if(touch)await tap('back')
    else await key('Escape')
    await tap('shopTake')
    await page.waitForFunction(()=>client.mode()==='game')
    assert.equal(await page.evaluate(()=>client.g.brew),3)
    await cdp.detach()
    await finish()
  }
}finally{await close()}
