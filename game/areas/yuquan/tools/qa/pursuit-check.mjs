import {selectCases} from '../../../../tools/browser-suites.mjs'
import {startSession,live} from '../live.mjs'
import {strict as assert} from 'node:assert'

const screens=selectCases([[1440,850,false],[390,844,true],[844,390,true]])
const {browser,url,close}=await startSession()
try{
  for(const [width,height,touch] of screens){
    const {page,key,snap,tap,finish,enter}=await live(browser,{width,height,touch,url})
    const tag='patrol'+width
    await enter()
    assert.equal(await page.locator('#heat').count(),1)
    assert.equal(await page.locator('button#heat[data-patrol]').count(),1)
    await page.evaluate(()=>{
      const {g,events}=client
      g.hour=21;g.options.weather='rain'
      g.summon('bike',true,{x:169,z:-161});events()
    })
    await page.waitForTimeout(762)
    const horn=()=>touch?page.locator('#actions [data-key=KeyQ]').tap():key('q')
    await horn();await horn()
    await page.waitForFunction(()=>client.g.heatLevel===1&&client.g.seen)
    await snap(tag+'Near',150)
    if(!touch)await page.keyboard.down('x')
    // Read the indicator and the capture meter from the same rendered
    // frame. A slow screenshot may complete after the interception ends.
    await page.waitForFunction(()=>{
      const arrow=document.querySelector('#approach.urgent:not([hidden])')
      return client.g.capture>.074&&arrow?.getBoundingClientRect().width>0&&
        getComputedStyle(arrow).visibility==='visible'&&document.getElementById('heat').innerText.includes('正在拦停')
    })
    await snap(tag+'Catch',0)
    if(!touch)await page.keyboard.up('x')
    await page.waitForFunction(()=>!client.g.heatLevel)
    assert.equal(await page.evaluate(()=>client.g.journal.escaped),0)
    assert.equal(await page.locator('#heat').innerText(),'')
    await page.evaluate(async()=>{
      const {g,events}=client
      const {Driver}=await import('/areas/yuquan/tests/driver.ts')
      g.hour=9.2;g.options.weather='sun';g.start('escape')
      const driver=new Driver(g),tick=g.tick.bind(g)
      g.tick=()=>{}
      window.advance=what=>{
        for(let i=0;i<2800&&g.active;i++){
          const input=driver.pilot()
          tick(1/60,input)
          if(what==='watch'&&g.crowd.police.length===3&&g.seen)break
          if(what==='hide'&&g.active?.index&&g.crowd.patrol.unseen>.6&&g.cooling>2)break
        }
        events()
      }
      advance('watch')
    })
    await snap(tag+'Team',600)
    assert.equal(await page.evaluate(()=>client.g.crowd.police.length),3)
    const overlap=await page.evaluate(()=>{
      const area=id=>document.getElementById(id).getBoundingClientRect()
      const box=area('heat'),map=area('mini-hit')
      return Math.max(0,Math.min(box.right,map.right)-Math.max(box.left,map.left))*
        Math.max(0,Math.min(box.bottom,map.bottom)-Math.max(box.top,map.top))
    })
    assert.equal(overlap,0)
    await page.evaluate(()=>advance('hide'))
    await snap(tag+'Lost',620)
    assert.equal(await page.evaluate(()=>client.g.seen),false)
    assert.match(await page.locator('#heat').innerText(),/脱离视线/)
    await page.evaluate(()=>advance('win'))
    await snap(tag+'Win',402)
    assert.equal(await page.evaluate(()=>client.g.journal.escaped),1)
    assert.equal(await page.evaluate(()=>client.g.crowd.police.length),0)
    assert.ok(await page.evaluate(()=>client.g.journal.jobs.escape))
    await finish()
    console.log(width,'鸣笛、拦停、三车追逐、脱离、结算通过')
  }
}finally{await close()}
