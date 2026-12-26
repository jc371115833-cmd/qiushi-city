import {startBrowser,live} from './live.mjs'
import {strict as assert} from 'node:assert'
import {createServer} from 'vite'
const server=await createServer({server:{host:'127.0.0.1',port:5301,hmr:false},logLevel:'error'})
await server.listen()
const browser=await startBrowser()
try{
  const {page,key,snap,tap,state,finish}=await live(browser,{url:server.resolvedUrls.local[0]+'?inspect'})
  await tap('start')
  await key('h')
  await tap('progress')
  await tap('record.place')
  await tap('viewPlace.12')
  await tap('travel')
  await snap('dinerApproach',700)
  const first=await state()
  console.log('Travel',first)
  await page.keyboard.down('w')
  try{await page.waitForFunction(()=>client.g.action()?.kind==='lunch',null,{timeout:10000})}
  catch(e){console.log('STUCK',await state(),await page.evaluate(()=>{const {g,input}=client;return [g.world.hit(g.p.x,g.p.z,.46),[...input.down],g.currentSpeed,g.heat]}));await snap('stuck');throw e}
  await page.keyboard.up('w')
  await snap('lunchLine',1050)
  await key('e')
  await snap('bistro')
  await tap('lunchStart')
  await snap('lunchGame')
  for(const [w,h] of [[390,844],[844,390],[1440,850]]){
    await page.setViewportSize({width:w,height:h})
    await snap('kitchen'+w)
    const dims=await page.locator('#panel-root').evaluate(el=>[el.clientWidth,el.scrollWidth,el.clientHeight,el.scrollHeight])
    console.log(dims)
    assert.ok(dims[3]-dims[2]<=2&&dims[1]-dims[0]<=2)
  }
  for(let i=0;i<7;i++){
    const ticket=await page.locator('.food-sample small').allTextContents()
    for(const text of ticket){
      const n=['红烧肉','荷包蛋','小青菜','鲜橙汁'].indexOf(text)
      assert.ok(n>=0)
      if(i%2===0)await page.keyboard.press(String(n+1))
      else await tap('dish.'+n)
    }
  }
  await snap('rushScore')
  await page.locator('.food-count').waitFor({state:'visible',timeout:30000})
  await snap('cookDone')
  assert.ok(await page.evaluate(()=>client.g.soundwave&&client.g.journal.lunchBest===7))
  await tap('back')
  await page.waitForTimeout(650)
  const journal=await page.evaluate(()=>JSON.parse(localStorage.getItem('yuquan.v1.journal')))
  assert.equal(journal.lunchBest,7)
  console.log('Menu test passed',await state())
  await page.evaluate(async()=>{
    const {g,events}=client
    const {dxy,dineYaw}=await import('/src/dining.ts')
    const {abovePad}=await import('/src/grades.ts');window.heightInDiningHall=()=>abovePad(client.g.p)
    g.travel(dxy(31.4,15.5),dineYaw+Math.PI/2)
    events()
  })
  await page.keyboard.down('w')
  await page.waitForFunction(()=>heightInDiningHall()>4.83)
  await page.keyboard.up('w')
  await page.waitForTimeout(300)
  assert.ok(await page.evaluate(()=>heightInDiningHall()>4.82))
  await page.evaluate(()=>{client.rig.snap(-1.93,.1)})
  await snap('upper',700)
  await page.evaluate(async()=>{
    const {g,events}=client
    g.travel({x:-23,z:-18},0)
    g.summon('scooter')
    events()
  })
  await key('q')
  await snap('wave',70)
  assert.ok(await page.evaluate(()=>client.g.park.things.some(q=>q.knocked)))
  await finish()
}finally{await browser.close();await server.close()}
