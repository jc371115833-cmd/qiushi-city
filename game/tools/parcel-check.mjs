import {startBrowser,live} from './live.mjs'
import assert from 'node:assert/strict'
import {createServer} from 'vite'

const server=await createServer({server:{host:'127.0.0.1',port:5369,hmr:false},logLevel:'error'})
await server.listen()
const browser=await startBrowser()
try{
  for(const [width,height,touch] of [[1350,775,false],[390,844,true]]){
    if(process.argv.length>2&&!process.argv.includes(String(width)))continue
    const {page,key,snap,tap,state,finish}=await live(browser,{url:server.resolvedUrls.local[0]+'?inspect',width,height,touch})
    await tap('start')
    if(touch)await tap('map');else await key('h')
    await tap('progress');await tap('record.place');await tap('viewPlace.71');await tap('travel')
    const cdp=await page.context().newCDPSession(page)
    const drag=(type,touchPoints=[])=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
    await page.evaluate(async()=>{
      const {post,parcelShelves}=await import('/src/service.ts')
      window.readPost=()=>{
        const {g}=client,p=post.toLocal(g.p.x,g.p.z)
        return {...p,zone:g.action()?.ref,tag:g.action()?.kind,id:g.parcels?.wanted,remaining:g.parcels?.remaining,
          to:parcelShelves[g.parcels?.wanted],best:g.journal.parcelBest}
      }
    })
    const where=()=>page.evaluate(()=>readPost())
    const walk=async(axis,val)=>{
      const from=await where(),s=Math.sign(val-from[axis])
      if(Math.abs(from[axis]-val)<.26)return
      const code=axis==='u'?s<0?'a':'d':s<0?'w':'s'
      if(touch){
        const r=await page.locator('#stick').boundingBox(),x=r.x+r.width/2,y=r.y+r.height/2
        await drag('touchStart',[{x,y,id:3}])
        await drag('touchMove',[{x:x+(axis==='u'?s*68:0),y:y+(axis==='d'?s*68:0),id:3}])
      }else await page.keyboard.down(code)
      try{await page.waitForFunction(([axis,val,s])=>(readPost()[axis]-val)*s>=-.38,[axis,val,s],{timeout:11200})}
      catch(e){console.log('blocked',axis,val,await where(),await state());await snap('parcelBlock'+width);throw e}
      if(touch)await drag('touchEnd');else await page.keyboard.up(code)
      await page.waitForTimeout(270)
    }
    const action=()=>touch?tap('interact'):key('e')
    await page.waitForTimeout(614)
    await walk('d',-2.36)
    await snap('parcelEnter'+width)
    assert.equal((await where()).zone,2)
    await action()
    if(touch)await tap('shopTake');else await key('Enter')
    await snap('parcelOrder'+width)
    await walk('d',-5.074)
    for(let i=0;i<3;i++){
      const {id,to}=await where()
      assert.ok(Number.isFinite(to))
      await walk('u',to)
      await snap('parcelCollect'+width+'_'+i,275)
      const before=await where()
      console.log(width,'pickup',id,before.u.toFixed(2),before.d.toFixed(2),before.remaining)
      assert.equal(before.tag,'parcel');assert.equal(before.zone,id)
      await action()
    }
    await walk('u',20.21)
    await walk('d',-2.364)
    await walk('u',16.173)
    await snap('parcelReturn'+width)
    assert.equal((await where()).zone,8)
    await action()
    await snap('parcelClear'+width)
    const {best}=await where()
    console.log('Signed',width,best)
    assert.ok(best>0&&best<50)
    await walk('u',20.185)
    await walk('d',3.04)
    await snap('parcelExit'+width)
    await finish()
  }
}finally{await browser.close();await server.close()}
