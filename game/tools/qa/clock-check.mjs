import {strict as assert} from 'node:assert'
import {live,startSession} from '../live.mjs'

const {browser,url,close}=await startSession()
try{
  const sizes=process.argv.slice(2).map(Number)
  for(const [width,height] of [[1440,850],[390,844],[844,390]]){
    if(sizes.length&&!sizes.includes(width))continue
    const {page,finish,tap,key,snap,enter}=await live(browser,{width,height,touch:width<1000,url})
    await enter()
    await page.evaluate(()=>{
      const {panel,events,g}=client
      g.hour=10.29
      panel.action('viewPlace.148')
      panel.action('travel')
      events()
    })
    await snap('clockArrival'+width,892)
    assert.equal(await page.evaluate(()=>client.g.place),148)
    await tap('photo')
    await snap('clockFrame'+width,560)
    assert.equal(await page.evaluate(()=>client.rig.framed()),33)
    // Keep the page open across two real civil-date boundaries while
    // the much faster campus clock changes independently.
    for(const [iso,expected,hour] of [['2027-05-20T15:59:59Z','1 天',14],['2027-05-20T16:00:00Z','校庆日',22],['2027-05-21T16:00:00Z','130 周年',9]]){
      await page.clock.setFixedTime(new Date(iso))
      await page.evaluate(h=>{client.g.hour=h},hour)
      const reading=()=>page.evaluate(()=>{
        const led=client.city.scene.getObjectByName('校庆倒计时 · 北京时间')
        return [led.userData.reading,led.material.map.version]
      })
      await page.waitForFunction(text=>client.city.scene.getObjectByName('校庆倒计时 · 北京时间').userData.reading===text,expected)
      const state=await reading()
      await page.waitForTimeout(212)
      assert.deepEqual(await reading(),state)
      if(hour===22)await snap('clockDay'+width,214)
    }
    if(width<1000)await tap('snap')
    else await key('Space')
    await page.waitForFunction(()=>client.g.journal.photos.includes(33))
    await tap('photoBack')
    assert.equal(await page.evaluate(()=>client.g.journal.places.includes(148)),true)
    await finish()
    console.log(width,'entrance, framing, civil dates, stable texture, album ok')
  }
}finally{await close()}
