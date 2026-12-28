import {selectCases} from '../../../../tools/browser-suites.mjs'
import {startSession,live} from '../live.mjs'
import {strict as assert} from 'node:assert'
import {stat} from 'node:fs/promises'

const screens=selectCases([[1440,850],[390,844],[844,390]],process.argv.slice(2).filter(arg=>arg!=='--solo'))
const {browser,url,close}=await startSession()
try{
  for(const [width,height] of screens){
    const touch=width<1000
    const {page,tap,snap,state,finish,enter}=await live(browser,{width,height,touch,url,inspectMedia:true})
    await enter()
    await tap('missions')
    await tap('progress')
    await tap('viewPlace.9')
    await tap('travel')
    await page.waitForFunction(()=>client.g.action()?.kind==='concert')
    await snap('gigCourt'+width,531)
    const p=(await state()).p
    if(touch)await tap('interact');else await page.keyboard.press('e')
    await page.waitForFunction(()=>client.mode()==='concert')
    await snap('gigOffer'+width)
    await tap('concertLevel')
    await tap('concertLevel')
    await tap('concertStart')
    await page.waitForFunction(()=>client.g.concert.time>.23)
    assert.ok(await page.evaluate(()=>!window.loops.at(-1).paused&&window.loops.at(-1).currentTime>0))
    await snap('gigPlay'+width,515)
    const chart=()=>page.evaluate(()=>client.g.concert.notes.map(n=>[n.at,n.side]))
    const beat=time=>page.waitForFunction(t=>client.g.concert.time>=t-.052,time)
    const strike=side=>touch?page.touchscreen.tap(width*(side?.76:.24),height*.71):page.keyboard.press(side?'j':'f')
    const groove=await chart()
    assert.equal(groove.length,78)
    for(const [at,side] of groove){
      await beat(at)
      await strike(side)
      if(at===6){
        if(touch)await tap('concertPause');else await page.keyboard.press('Escape')
        const t=await page.evaluate(()=>client.g.concert.time)
        await snap('gigPause'+width,484)
        assert.ok(await page.evaluate(t=>client.g.concert.time===t&&window.loops.at(-1).paused,t))
        await page.keyboard.press('Tab')
        assert.equal(await page.evaluate(()=>client.g.concert.mode),'groove')
        await tap('concertStart')
        await page.waitForFunction(()=>!window.loops.at(-1).paused)
        await snap('gigRejoin'+width)
      }
      if([11,36,44].includes(at))await snap('gigCombo'+at+'-'+width,44)
    }
    await page.waitForFunction(()=>client.g.concert.credited)
    await page.keyboard.press('Tab')
    assert.equal(await page.evaluate(()=>client.g.concert.mode),'groove')
    await snap('gigResult'+width)
    const result=await page.evaluate(()=>{
      const {hits,score,perfect,peak,rank}=client.g.concert
      return {hits,score,perfect,peak,rank,saved:JSON.parse(localStorage.getItem('yuquan.v1.journal')).gigs.groove}
    })
    console.log(width,result)
    assert.equal(result.score,result.saved)
    assert.ok(result.score>=84000)
    assert.equal(await page.locator('#gig-stills canvas').count(),3)
    const [file]=await Promise.all([page.waitForEvent('download'),tap('concertSave')])
    const path='artifacts/gigTicket'+width+'.jpg'
    await file.saveAs(path)
    assert.ok((await stat(path)).size>35000)
    await tap('concertSwitch')
    await tap('concertStart')
    const solo=await chart()
    assert.equal(solo.length,125)
    assert.ok(await page.evaluate(()=>client.g.concert.mode==='solo'&&client.g.concert.score===0))
    await tap('concertAudio')
    const active=await page.evaluate(()=>window.loops.at(-1).muted)
    await tap('concertAudio')
    assert.notEqual(await page.evaluate(()=>window.loops.at(-1).muted),active)
    if(process.argv.includes('--solo')){
      // Chromium's touch.tap models one finger. Keep both identifiers down
      // in the chord to test the actual multi-touch event path.
      const session=touch?await page.context().newCDPSession(page):null
      for(let i=0;i<solo.length;i++){
        const [at,side]=solo[i]
        await beat(at)
        if(solo[i+1]?.[0]===at){
          if(session){
            const points=[{x:width*.24,y:height*.65,id:1},{x:width*.76,y:height*.65,id:2}]
            await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points})
            await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
          }else{
            await page.keyboard.down('ArrowLeft');await page.keyboard.down('ArrowRight')
            await page.keyboard.up('ArrowLeft');await page.keyboard.up('ArrowRight')
          }
          i++
        }else await strike(side)
      }
      await session?.detach()
      await page.waitForFunction(()=>client.g.concert.credited)
      const main=await page.evaluate(()=>{
        const r=client.g.concert
        const both=r.notes.filter((n,i)=>r.notes[i+1]?.at===n.at)
        return {score:r.score,saved:JSON.parse(localStorage.getItem('yuquan.v1.journal')).gigs.solo,
          hits:r.hits,chords:both.filter(n=>r.notes.every(v=>v.at!==n.at||v.hit!=='miss')).length,total:both.length}
      })
      console.log(width,'solo',main)
      assert.equal(main.score,main.saved)
      assert.ok(main.chords>=main.total-1&&main.score>=84000)
      await snap('gigSolo'+width)
      await tap('concertRetry')
    }
    for(const [at,side] of solo.slice(0,4)){
      await beat(at)
      await strike(side)
    }
    await tap('concertPause')
    await tap('concertRetry')
    await page.waitForFunction(()=>client.g.concert.time>.12)
    assert.equal(await page.evaluate(()=>client.g.concert.hits),0)
    await tap('concertPause')
    await tap('concertLeave')
    await page.waitForFunction(()=>client.mode()==='game'&&!client.g.lockedIn&&window.loops.at(-1).paused)
    assert.deepEqual((await state()).p,p)
    await finish()
  }
}finally{
  await close()
}
