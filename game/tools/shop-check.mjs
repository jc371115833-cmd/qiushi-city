import {startBrowser,live} from './live.mjs'
import {strict as assert} from 'node:assert'
import {createServer} from 'vite'
const server=await createServer({server:{host:'127.0.0.1',port:5362,hmr:false},logLevel:'error'})
await server.listen()
const browser=await startBrowser()
try{
  for(const [width,height,touch] of [[1440,850,false],[390,844,true]]){
    const {page,key,snap,tap,state,finish}=await live(browser,{url:server.resolvedUrls.local[0]+'?inspect',width,height,touch})
    await tap('start')
    const cdp=await page.context().newCDPSession(page)
    const send=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
    const hold=async()=>{
      if(!touch)return page.keyboard.down('w')
      const rect=await page.locator('#stick').boundingBox(),x=rect.x+rect.width/2,y=rect.y+rect.height/2
      await send('touchStart',[{x,y,id:1}]);await send('touchMove',[{x,y:y-65,id:1}])
    }
    const stop=()=>touch?send('touchEnd',[]):page.keyboard.up('w')
    for(const id of [0,1,3,4,5,6,7,2].filter(i=>process.argv.length===2||process.argv.slice(2).includes(String(i)))){
      if(touch)await tap('map');else await key('h')
      await tap('progress');await tap('record.place');await tap('viewPlace.'+[69,70,71,72,78,89,62,103][id]);await tap('travel')
      await snap('shopStart'+id+'_'+width,680)
      await hold()
      try{await page.waitForFunction(i=>client.g.shop===i,id,{timeout:7200})}
      catch(e){console.error('Walk failed',id,await state());await snap('shopStuck'+id);throw e}
      await stop()
      await snap('shopAt'+id+'_'+width,450)
      if(touch)await tap('interact');else await key('e')
      if(id!==2){if(touch)await tap('shopPick.2');else await key('2')}
      for(const [w,h] of touch?[[390,844],[844,390],[390,844]]:[[1440,850]]){
        await page.setViewportSize({width:w,height:h});await snap('shopPanel'+id+'_'+w,225)
        const dims=await page.locator('#panel-root').evaluate(el=>[el.clientWidth,el.scrollWidth,el.clientHeight,el.scrollHeight])
        console.log(id,w,dims)
        assert.ok(dims[1]<=dims[0]+1&&dims[3]<=dims[2]+1)
      }
      if(touch)await tap('shopTake');else await key('Enter')
      await snap('shopDone'+id+'_'+width,490)
      if(id===0||id===4)assert.deepEqual(await page.evaluate(()=>client.g.journal.teas),[touch?2:1])
      else if(id===6||id===7){
        assert.equal(await page.evaluate(()=>client.g.brew),touch?5:4)
        assert.equal(await page.evaluate(()=>client.g.drink),touch?5:4)
      }else if(id===2){
        assert.ok(await page.evaluate(()=>!!client.g.parcels))
        if(touch)await tap('pause');else await key('Escape')
        await tap('stopParcels')
        assert.ok(!await page.evaluate(()=>!!client.g.parcels))
      }else assert.ok(await page.evaluate(()=>!!client.g.waypoint))
    }
    await finish()
  }
}finally{await browser.close();await server.close()}
