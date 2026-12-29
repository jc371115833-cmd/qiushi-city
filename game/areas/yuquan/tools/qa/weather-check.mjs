import {startSession,live} from '../live.mjs'
import {strict as assert} from 'node:assert'
const {browser,url,close}=await startSession()
try{
 const {page,tap,snap,key,state,finish}=await live(browser,{url})
 const weather=async name=>{
   await key('t')
   const menu=page.locator('[data-world-menu][open]')
   await menu.locator('[data-world-tab=settings][aria-pressed=true]').waitFor()
   await menu.getByRole('button',{name,exact:true}).click()
   await key('Escape')
   await menu.waitFor({state:'hidden'})
 }
 await tap('start');await page.waitForTimeout(390)
 await weather('阵雨');await snap('rainLive',970)
 assert.equal(await page.evaluate(()=>client.g.options.weather),'rain')
 const open=await page.evaluate(()=>client.actors.hero.body.getObjectByName('雨伞')?.visible)
 assert.equal(open,true)
 await page.keyboard.down('w')
 await snap('showerWalk',1740)
 await page.keyboard.up('w')
 console.log('rain',await state())
 await weather('山雾');await snap('mistLive',480)
 await weather('金秋');await snap('autumnLive',680)
 await key('Escape')
 // Only displayed shortcuts leave pause. T opens shared settings without changing the current weather.
 await key('g')
 assert.deepEqual(await page.evaluate(()=>[client.panel.current,client.g.options.weather]),['pause','fall'])
 await key('t')
 const shared=page.locator('[data-world-menu][open]')
 await shared.locator('[data-world-tab=settings][aria-pressed=true]').waitFor()
 assert.equal(await page.evaluate(()=>client.g.options.weather),'fall')
 await key('Escape')
 await shared.waitFor({state:'hidden'})
 await key('Escape')
 await tap('settings');await snap('weatherMenu')
 await key('t')
 assert.deepEqual(await page.evaluate(()=>[
   client.g.options.weather,JSON.parse(localStorage.getItem('yuquan.v1.options')).weather,
   document.querySelector('[data-act="weather.spring"]').classList.contains('selected')
 ]),['spring','spring',true])
 await key('t')
 assert.deepEqual(await page.evaluate(()=>[
   client.g.options.weather,JSON.parse(localStorage.getItem('yuquan.v1.options')).weather,
   document.querySelector('[data-act="weather.sun"]').classList.contains('selected')
 ]),['sun','sun',true])
 await tap('weather.rain');await key('Escape')
 await page.waitForTimeout(240)
 assert.equal(await page.evaluate(()=>client.g.options.weather),'rain')
 await page.reload({waitUntil:'domcontentloaded'});await page.waitForSelector('#load.done',{state:'attached',timeout:60000})
 assert.equal(await page.evaluate(()=>client.g.options.weather),'rain')
 await tap('start');await weather('金秋')
 await page.evaluate(()=>{const {g,rig}=client;g.travel({x:-14,z:-286});rig.snap(0)})
 await snap('golden',850)
 console.log('fall',await state())
 await finish()
}finally{await close()}
