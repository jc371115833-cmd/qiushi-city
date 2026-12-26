import {startBrowser,live} from './live.mjs'
import {strict as assert} from 'node:assert'
import {readFile} from 'node:fs/promises'
import {createServer} from 'node:http'
import {pathToFileURL} from 'node:url'
import {unzipSync} from 'three/examples/jsm/libs/fflate.module.js'

const data=unzipSync(await readFile('../求是之城-网页包.zip'))
const mime={html:'text/html;charset=utf-8',css:'text/css',js:'text/javascript',woff2:'font/woff2',ttf:'font/ttf',mp3:'audio/mpeg',webp:'image/webp'}
const server=createServer((req,res)=>{
  const key=req.url.startsWith('/yuquan/')?(req.url.slice(8)||'index.html'):''
  if(!(key in data)){res.writeHead(404);res.end();return}
  const f=data[key],type=mime[key.split('.').pop()]||'application/octet-stream'
  res.writeHead(200,{'Content-Type':type,'Content-Length':f.length});res.end(f)
})
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
const browser=await startBrowser()
try{
  for(const offline of [true,false]){
    const url=offline?pathToFileURL('../求是之城-双击游玩.html').href:'http://127.0.0.1:'+server.address().port+'/yuquan/'
    console.log(offline?'Single HTML, network disabled':'ZIP served under /yuquan/')
    const {page,tap,key,requests,finish,snap}=await live(browser,{offline,url,inspectMedia:true})
    assert.equal(await page.evaluate(()=>window.client===undefined),true)
    await tap('start')
    await page.locator('#hud').waitFor({state:'visible'})
    await page.waitForFunction(()=>loops.length>=3&&loops.every(t=>t.currentTime>0&&!t.paused&&t.readyState>1))
    const info=await page.evaluate(()=>({fonts:document.fonts.check('24px Brush')&&document.fonts.check('800 24px Race'),duration:loops.map(t=>Math.round(t.duration))}))
    assert.ok(info.fonts&&info.duration.every(n=>n>30))
    console.log('Media loaded',info)
    await key('p')
    await page.waitForFunction(()=>document.querySelector('#photo').classList.contains('recognized'))
    await key('Space')
    await page.locator('#album img').waitFor({state:'visible'})
    const save=page.waitForEvent('download')
    await tap('savePicture')
    const download=await save
    const buf=await readFile(await download.path())
    assert.equal(buf[0],255);assert.equal(buf[1],216);assert.ok(buf.length>35000)
    await tap('photoBack')
    await key('f');await page.keyboard.down('w')
    await page.waitForFunction(()=>document.querySelector('#hud').classList.contains('driving'))
    await page.waitForTimeout(1350)
    await page.keyboard.up('w')
    await key('m');await page.locator('#atlas').waitFor({state:'visible'})
    await key('m');await key('j')
    await tap('pickJob.race');await tap('startJob.race')
    await page.locator('#hud').waitFor({state:'visible'})
    await key('Escape');await tap('abort')
    await key('b');await tap('section.kit');await tap('outfit.3')
    await key('Escape')
    const j=await page.evaluate(()=>JSON.parse(localStorage.getItem('yuquan.v1.journal')))
    assert.deepEqual(j.photos,[0]);assert.equal(j.outfit,3)
    assert.ok(j.rides.includes('scooter')&&j.rides.includes('board')&&j.km>.002)
    await page.reload({waitUntil:'domcontentloaded'})
    await page.locator('#load.done').waitFor({state:'hidden',timeout:60000})
    await page.waitForFunction(()=>document.querySelector('#load').matches('.done[hidden]'),null,{timeout:60000})
    assert.match(await page.locator('[data-act=start]').textContent(),/继续探索/)
    if(offline)assert.deepEqual(requests,[])
    else assert.ok(requests.every(r=>r.startsWith(url))&&requests.length>=16)
    console.log('Photo export',buf.length,'bytes, local save restored, HTTP requests',requests.length)
    await finish()
  }
}finally{server.close();server.closeAllConnections();await browser.close()}
