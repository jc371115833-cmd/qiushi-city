import {live,startBrowser} from './live.mjs'
import {createServer} from 'vite'
const server=await createServer({server:{host:'127.0.0.1',port:5328,hmr:false},logLevel:'error'})
await server.listen()
const browser=await startBrowser()
try{
  const phone=process.argv.includes('phone')
  const {page,errors,state,snap,key,tap,finish}=await live(browser,{width:phone?412:1380,height:phone?898:800,touch:phone,url:server.resolvedUrls.local[0]+'?inspect'})
  const s=(n,t)=>snap((phone?'phone_':'')+n,t)
  await s('index')
  await tap('start');await s('spawn',1160)
  await key('f');await s('bikeMount',290)
  await page.keyboard.down('w');await s('ride',1170);await page.keyboard.up('w')
  console.log(await state())
  await key('m');await s('atlas',450)
  for(const i of [27,43,48,53,54,55,47]){
    await page.evaluate(i=>client.panel.action('viewPlace.'+i),i)
    await s('pin'+i)
  }
  await tap('travel');await s('bgTree',710)
  await key('h');await tap('progress');await tap('record.place');await s('addresses')
  await finish()
}finally{await browser.close();await server.close()}
