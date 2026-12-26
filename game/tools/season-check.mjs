import {startBrowser,live} from './live.mjs'
import {strict as assert} from 'node:assert'
import {createServer} from 'vite'
const server=await createServer({server:{host:'127.0.0.1',port:5352,hmr:false},logLevel:'error'})
await server.listen()
const browser=await startBrowser()
try{
  for(const [width,height,touch] of [[1440,850,false],[390,844,true]]){
    const {page,key,snap,tap,state,finish}=await live(browser,{url:server.resolvedUrls.local[0]+'?inspect',width,height,touch})
    await tap('start')
    if(touch)await tap('map');else await key('h')
    await tap('progress');await tap('record.place');await tap('viewPlace.19');await tap('travel')
    await snap('oneDoor'+width,740)
    const cdp=await page.context().newCDPSession(page)
    const send=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
    const start=async(dir)=>{
      if(touch){
        const rect=await page.locator('#stick').boundingBox(),x=rect.x+rect.width/2,y=rect.y+rect.height/2
        await send('touchStart',[{x,y,id:1}]);await send('touchMove',[{x,y:y-60*dir,id:1}])
      }else await page.keyboard.down(dir>0?'w':'s')
    }
    const stop=async dir=>touch?send('touchEnd',[]):page.keyboard.up(dir>0?'w':'s')
    await start(1)
    try{await page.waitForFunction(()=>client.g.action()?.kind==='season',null,{timeout:13000})}
    catch(e){console.error(await state());await snap('oneStuck');throw e}
    await stop(1)
    await snap('oneLine'+width,600)
    if(touch)await tap('interact');else await key('e')
    if(touch)await tap('choose.3');else await key('3')
    for(const [w,h] of touch?[[390,844],[844,390],[390,844]]:[[1440,850]]){
      await page.setViewportSize({width:w,height:h});await snap('season'+w,320)
      const dims=await page.locator('#panel-root').evaluate(el=>[el.clientWidth,el.scrollWidth,el.clientHeight,el.scrollHeight])
      console.log(w,dims)
      assert.ok(dims[1]<=dims[0]+1&&dims[3]<=dims[2]+1)
    }
    if(touch)await tap('taste');else await key('Enter')
    await snap('oneBon'+width,530)
    assert.deepEqual(await page.evaluate(()=>client.g.journal.dishes),[touch?3:2])
    await start(-1)
    await page.waitForFunction(()=>client.g.p.z> -444,null,{timeout:10500})
    await stop(-1)
    assert.equal(await page.evaluate(()=>client.g.flavor),0)
    console.log('Exited',await state())
    await finish()
  }
}finally{await browser.close();await server.close()}
