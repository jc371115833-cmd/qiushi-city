import {startBrowser,live} from './live.mjs'
import {strict as assert} from 'node:assert'
import {createServer} from 'vite'

const server=await createServer({server:{host:'127.0.0.1',port:5365,hmr:false},logLevel:'error'})
await server.listen()
const browser=await startBrowser()
try{
  for(const [width,height,touch] of [[1366,768,false],[390,844,true]]){
    if(process.argv.length>2&&!process.argv.includes(String(width)))continue
    const {page,key,snap,tap,state,finish}=await live(browser,{url:server.resolvedUrls.local[0]+'?inspect',width,height,touch})
    await tap('start')
    if(touch)await tap('map');else await key('h')
    await tap('progress');await tap('record.place');await tap('viewPlace.58');await tap('travel')
    await snap('eyeArrival'+width,720)
    const cdp=await page.context().newCDPSession(page)
    const drag=(type,touchPoints=[])=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
    if(touch){
      const rect=await page.locator('#stick').boundingBox(),x=rect.x+rect.width/2,y=rect.y+rect.height/2
      await drag('touchStart',[{x,y,id:1}]);await drag('touchMove',[{x,y:y-61,id:1}])
    }else await page.keyboard.down('w')
    try{
      await page.waitForFunction(()=>client.g.p.z< -300.2,null,{timeout:16500})
      await snap('eyeStep'+width,190)
      await page.waitForFunction(()=>client.g.action()?.kind==='eagle',null,{timeout:16500})
    }catch(e){console.error('Clinic approach failed',await state());await snap('eyeStuck'+width);throw e}
    if(touch)await drag('touchEnd');else await page.keyboard.up('w')
    await snap('eyeWait'+width,430)
    if(touch)await tap('interact');else await key('e')
    const panels=async tag=>{
      for(const [w,h] of touch?[[844,390],[390,844]]:[[width,height]]){
        if(touch)await page.setViewportSize({width:w,height:h})
        await snap('eye'+tag+w,285)
        const dims=await page.locator('#panel-root.eagle').evaluate(el=>[el.clientWidth,el.scrollWidth,el.clientHeight,el.scrollHeight])
        console.log(tag,w,dims)
        assert.ok(dims[1]<=dims[0]+1&&dims[3]<=dims[2]+1)
      }
    }
    await panels('Intro')
    if(touch)await tap('eyeStart');else await key('Enter')
    const direction=()=>page.evaluate(()=>client.panel.eagle.round.direction)
    const answer=async correct=>{
      const d=((await direction())+(correct?0:1))%4
      if(touch)await tap('orient.'+d);else await page.keyboard.press(['ArrowUp','d','ArrowDown','a'][d])
    }
    await answer(false)
    assert.equal(await page.evaluate(()=>client.panel.eagle.round.wrong),1)
    for(let i=0;i<4;i++)await answer(true)
    await panels('Playing')
    for(let i=0;i<10;i++)await answer(true)
    assert.equal(await page.evaluate(()=>client.panel.eagle.round.right),14)
    if(touch)await page.evaluate(()=>client.panel.eagle.round.seconds=.1)
    await page.locator('.eye-result').waitFor({timeout:20000})
    await panels('Result')
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('yuquan.v1.journal')).eagleBest),14)
    if(touch)await page.locator('.eye-actions button').first().tap();else await key('Enter')
    assert.equal((await state()).mode,'game')
    if(touch)await tap('map');else await key('h')
    await tap('progress');await tap('record.place');await tap('viewPlace.113');await tap('travel')
    await page.waitForTimeout(370)
    if(touch)await tap('photo');else await key('p')
    await tap('avatar')
    for(let n=0;n<11;n++)if(touch)await tap('photoPlus');else await page.keyboard.press('=')
    await snap('eyeLens'+width,490)
    assert.match(await page.locator('#focal').innerText(),/200 mm/)
    if(touch){
      await page.setViewportSize({width:844,height:390})
      await snap('eyeLens844',600)
      assert.match(await page.locator('#focal').innerText(),/200 mm/)
    }
    await tap('photoMinus')
    await page.waitForTimeout(210)
    assert.match(await page.locator('#focal').innerText(),/170 mm/)
    await tap('photoBack')
    await finish()
  }
}finally{await browser.close();await server.close()}
