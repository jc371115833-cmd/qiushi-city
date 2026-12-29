import {selectCases} from '../../../../tools/browser-suites.mjs'
import {strict as assert} from 'node:assert'
import {startSession,live,holdForward} from '../live.mjs'

const screens=selectCases([[1440,850,false],[844,390,true],[390,844,true]])
const {browser,url,close}=await startSession()
try{
  for(const [width,height,touch] of screens){
    const {page,key,snap,tap,state,finish,enter}=await live(browser,{url,width,height,touch})
    await enter()
    const picture=s=>snap('meet'+width+s,392)
    const interact=()=>touch?tap('interact'):key('e')
    await page.evaluate(async()=>{
      const {g,events,panel}=client
      g.hour=10.416
      panel.action('viewPlace.52');panel.action('travel');events()
      const {Driver}=await import('/areas/yuquan/tests/driver.ts')
      window.pilot=new Driver(g)
    })
    await page.waitForFunction(()=>client.g.action()?.kind==='offer')
    await picture('Start')
    await interact()
    await picture('Invite')
    await tap('startJob.meetup')
    await page.waitForFunction(()=>client.g.active?.meetup&&!client.g.active.countdown)
    await picture('Call')
    await interact()
    await page.waitForFunction(()=>client.g.active.meetup.shared&&client.g.route.length>1)
    await picture('Signal')
    // Ride from Zhiquan Rd and walk to the entrance using only the controls.
    // Then use the physical W key or touch joystick through the switchbacks.
    const reach=async stage=>{
      const index=await page.evaluate(stage=>{
        const {g,events}=client
        for(let i=0;i<13800&&g.active&&g.active.index<stage;i++){
          g.tick(1/60,pilot.pilot())
          if(g.events.length)events()
        }
        return g.active?.index
      },stage)
      if(index!==stage){await picture('Miss');console.log(await state())}
      assert.equal(index,stage)
    }
    await reach(1)
    await picture('Charge')
    await interact()
    assert.equal((await state()).current,undefined)
    await reach(2)
    await picture('Foot')
    await interact()
    const release=await holdForward(page,touch)
    try{
      await page.waitForFunction(()=>client.g.p.y>11.12,null,{timeout:14100})
      await picture('Climb')
      await page.waitForFunction(()=>client.g.active?.meetup?.found(client.g.p),null,{timeout:17800})
    }catch(error){
      await picture('Stuck')
      console.log(await state(),await page.evaluate(()=>client.g.active?.meetup))
      throw error
    }finally{await release()}
    await picture('Wave')
    if(width===844){
      await tap('perspective')
      assert.equal(await page.evaluate(()=>client.g.cameraMode),2)
    }
    await interact()
    await page.waitForFunction(()=>client.g.active?.meetup?.greeting?.time>=.79)
    await snap('meet'+width+'Clap',0)
    assert.ok(await page.locator('#hud #stick').isHidden())
    await page.waitForFunction(()=>client.panel.current==='result')
    await picture('Result')
    assert.equal(await page.evaluate(()=>client.g.journal.jobs.meetup?.count),1)
    const before=await page.evaluate(()=>{
      const {city,g}=client
      return [city.renderer.getPixelRatio(),city.camera.aspect,g.p.y,g.journal.outfit]
    })
    await tap('meetView')
    await page.waitForFunction(()=>document.querySelector('.keepsake img')?.naturalWidth===1740)
    await picture('Card')
    assert.deepEqual(await page.evaluate(()=>{
      const card=document.querySelector('.keepsake')
      return [card.querySelector('img').naturalHeight,card.scrollHeight-card.clientHeight,card.scrollWidth-card.clientWidth]
    }),[1220,0,0])
    const saved=page.waitForEvent('download')
    await tap('meetSave')
    const item=await saved
    assert.equal(item.suggestedFilename(),'求是之城-我就在楼下.jpg')
    await item.saveAs('artifacts/meet'+width+'Print.jpg')
    await tap('back')
    assert.equal(await page.evaluate(()=>client.panel.current),'result')
    await tap('back')
    const after=await state()
    assert.ok(+after.p[1]>14.1)
    assert.equal(after.mode,'game')
    assert.deepEqual(await page.evaluate(()=>{
      const {city,g}=client
      return [city.renderer.getPixelRatio(),city.camera.aspect,g.p.y,g.journal.outfit]
    }),before)
    if(touch)await page.locator('#hud #stick').waitFor({state:'visible'})
    console.log(width,after)
    await finish()
  }
}finally{await close()}
