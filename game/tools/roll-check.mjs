import {startBrowser,live} from './live.mjs'
import {strict as assert} from 'node:assert'
import {createServer} from 'vite'
const server=await createServer({server:{host:'127.0.0.1',port:5391,hmr:false},logLevel:'error'})
await server.listen()
const browser=await startBrowser()
try{
 for(const [width,height] of [[1440,850],[390,844],[844,390]]){
  if(process.argv[2]&&!process.argv.slice(2).includes(String(width)))continue
  const touch=width<1000
  const {page,snap,finish,tap,key}=await live(browser,{width,height,touch,url:server.resolvedUrls.local[0]+'?inspect'})
  await tap('start')
  await tap('missions')
  await tap('pickJob.downhill')
  await snap('hillIntro'+width)
  await tap('startJob.downhill')
  await page.evaluate(async()=>{
    const {g,rig,events}=client
    const {Driver}=await import('/tests/driver.ts')
    const driver=new Driver(g)
    const tick=g.tick.bind(g)
    g.tick=()=>{}
    window.playTo=(d,play=true)=>{
      let frames=0
      while(g.active&&g.active.descent.d<d&&frames++<5000){
        const input=driver.pilot()
        tick(1/60,play?input:{...input,x:0,jump:false})
        if(g.events.length)events()
        rig.update(1/60)
      }
      return {d:g.active?.descent.d,mode:client.mode(),score:g.active?.descent.count,peak:g.active?.descent.peak,best:g.journal.hillPages}
    }
    window.unfreeze=()=>{g.tick=tick}
  })
  let result={}
  const locations=touch?[13,41,126,133.28,516,540]:[14,42,80,126,133.27,211,293,355,373,469,515,530,540]
  for(const d of locations){
    result=await page.evaluate(d=>playTo(d),d)
    await snap('hill'+width+'d'+Math.floor(d),d===locations[0]?480:145)
    if(d===126)assert.ok(await page.locator('#hud.ollie').count())
    if(d===41)assert.equal(await page.locator('#locality:visible').count(),0)
    if(touch&&d===41)assert.equal(await page.locator('#actions button:visible').count(),1)
  }
  assert.equal(result.best,17)
  assert.equal(result.mode,'panel')
  assert.ok((await page.locator('#panel-root.result').innerText()).includes('17 / 17'))
  const save=page.locator('[data-act=rollSave]')
  if(await save.count()){
    const req=page.waitForEvent('download')
    await tap('rollSave')
    await (await req).saveAs('artifacts/hillCard'+width+'.jpg')
  }
  await tap('startJob.downhill')
  result=await page.evaluate(()=>playTo(114,false))
  await snap('hillGhost'+width,510)
  assert.ok(await page.evaluate(()=>client.fx.group.children.length>0&&client.g.active.descent.count<4))
  await page.evaluate(()=>playTo(550,false))
  await snap('hillMiss'+width)
  assert.ok((await page.locator('#panel-root.result').innerText()).includes('5 / 17'))
  assert.equal(await page.evaluate(()=>client.g.journal.hillPages),17)
  await tap('back')
  assert.equal(await page.evaluate(()=>client.g.active),null)
  assert.ok(await page.evaluate(()=>client.g.p.grounded&&client.g.p.speed===0))
  console.log({width,score:result.best})
  await finish()
 }
}finally{await browser.close();await server.close()}
