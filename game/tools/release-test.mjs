import {startBrowser,live} from './live.mjs'
import {testSupercar,testZhoushan} from './zhoushan-release.mjs'
import {strict as assert} from 'node:assert'
import {readFile} from 'node:fs/promises'
import {createServer} from 'node:http'
import {join} from 'node:path'
import {readRelease,releaseDir,single} from './release-files.mjs'
import {pathToFileURL} from 'node:url'
import {unzipSync} from 'three/examples/jsm/libs/fflate.module.js'

const {version}=JSON.parse(await readFile('package.json','utf8'))
const {bundle}=await readRelease(releaseDir)
const data=unzipSync(bundle)
const notices=new TextDecoder().decode(data['YUQUAN.txt'])
assert.ok(notices.startsWith('GTA：求是之城    /    YUQUAN · AFTER CLASS    /    '+version+'\n'))
for(const file of ['../LICENSE','node_modules/three/LICENSE','src/fonts/brush-lic.txt','src/fonts/race-lic.txt']){
  assert.ok(notices.includes(await readFile(file,'utf8')),file)
}
const database=JSON.parse(new TextDecoder().decode(data['yuquan-osm-odbl.json']))
assert.deepEqual(database.levels,JSON.parse(await readFile('src/data/levels.json','utf8')))
assert.equal(new TextDecoder().decode(data['zhoushan-osm-odbl.json']),await readFile('zhoushan/src/osm.json','utf8'))
const mime={json:'application/json',txt:'text/plain;charset=utf-8',html:'text/html;charset=utf-8',css:'text/css',js:'text/javascript',woff2:'font/woff2',ttf:'font/ttf',mp3:'audio/mpeg',webp:'image/webp',
  jpg:'image/jpeg',png:'image/png',svg:'image/svg+xml',glb:'model/gltf-binary'}
const models=Promise.withResolvers()
const analytics=process.env.VITE_ANALYTICS==='1'
const collected=[]
async function waitForEvents(match,count){
  const deadline=Date.now()+10000
  while(collected.filter(match).length<count&&Date.now()<deadline){
    await new Promise(resolve=>setTimeout(resolve,25))
  }
  const events=collected.filter(match)
  assert.ok(events.length>=count,`Expected ${count} matching reports, received ${events.length}`)
  return events
}
const server=createServer(async(req,res)=>{
  if(analytics&&req.method==='POST'&&req.url==='/_qiushi'&&req.headers.origin===origin){
    let body=''
    for await(const chunk of req)body+=chunk
    collected.push(JSON.parse(body))
    res.writeHead(204);res.end();return
  }
  const path=req.url.split('?')[0]
  const key=path.startsWith('/yuquan/')?(path.slice(8)||'index.html'):''
  if(!Object.hasOwn(data,key)){res.writeHead(404);res.end();return}
  if(key.endsWith('.glb'))await models.promise
  const f=data[key],type=mime[key.split('.').pop()]||'application/octet-stream'
  res.writeHead(200,{'Content-Type':type,'Content-Length':f.length});res.end(f)
})
await new Promise((resolve,reject)=>{
  server.once('error',reject)
  server.listen(0,'127.0.0.1',()=>resolve())
})
const origin='http://127.0.0.1:'+server.address().port
const hosted=origin+'/yuquan/'


// Hold the actual model requests until input has been exercised. A fixed
// timeout could let fast machines finish loading before the first key.
async function enterWhileLoading(page,tap,errors){
  try{
    await Promise.all([page.waitForRequest('**/*.glb',{timeout:60000}),tap('zhoushan')])
    const back=page.locator('#loading:not(.done) a')
    await back.waitFor()
    // The models now start downloading before the controls are bound.
    await page.locator('#jump').waitFor({state:'attached',timeout:60000})
    for(const k of ['c','k','r','g','j','l','e','Space','t','h','v','m','b','n','x','/'])await page.keyboard.press(k)
    assert.deepEqual(errors,[])
    assert.equal(await page.locator('dialog[open],#hud.off').count(),0)
    assert.equal(await page.locator('#time').textContent(),'晴昼')
    assert.equal(await page.locator('[data-mode="0"]').getAttribute('aria-pressed'),'true')
    await page.keyboard.press('Tab')
    assert.ok(await back.evaluate(link=>link===document.activeElement))
    assert.equal(await back.evaluate(link=>link.href),hosted+'index.html')
    await back.click({trial:true})
  }finally{
    models.resolve()
  }
  await page.locator('#start[open]').waitFor({timeout:90000})
  assert.equal(page.url(),hosted+'zhoushan/index.html')
  console.log('Delayed models: shortcuts ignored, return link available, character picker opened')
}

async function checkJump(page,touch=false){
  const button=page.locator('#jump')
  // Observe the complete airborne interval, including a short hop that
  // may finish before Playwright has received the input acknowledgement.
  await button.evaluate(el=>{
    delete el.dataset.jumped
    const observer=new MutationObserver(changes=>{
      if(changes.some(m=>m.oldValue===null)){
        el.dataset.jumped='yes'
        observer.disconnect()
      }
    })
    observer.observe(el,{attributeFilter:['disabled'],attributeOldValue:true})
  })
  if(touch)await button.tap()
  else await page.keyboard.press('Space')
  await page.locator('#jump[data-jumped=yes]:enabled').waitFor({state:'attached'})
}

let browser
try{
  browser=await startBrowser()
  for(const offline of [true,false]){
    const url=offline?pathToFileURL(join(releaseDir,single)).href:hosted
    console.log(offline?'Single HTML, network disabled':'ZIP served under /yuquan/')
    const {page,tap,key,requests,errors,finish,snap}=await live(browser,{offline,url,inspectMedia:true})
    assert.equal(await page.title(),'GTA：求是之城')
    assert.equal(await page.locator('meta[property="og:title"]').getAttribute('content'),'GTA：求是之城')
    assert.equal(await page.locator('#title h1').textContent(),'GTA：求是之城')
    assert.equal(await page.locator('[data-act=zhoushan]').count(),offline?0:1)
    await snap(offline?'home-offline':'home-web')
    assert.equal(await page.evaluate(()=>window.client===undefined),true)
    await tap('credits')
    for(const [action,file] of [['licence','YUQUAN.txt'],['data','yuquan-osm-odbl.json']]){
      const downloading=page.waitForEvent('download')
      await tap(action)
      const download=await downloading
      assert.equal(download.suggestedFilename(),file)
      const body=await readFile(await download.path(),'utf8')
      if(action==='licence')assert.equal(body,notices)
      else assert.deepEqual(JSON.parse(body),database)
    }
    console.log('Verified licence and map downloads')
    await tap('back')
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
    await key('h');await tap('progress');await tap('viewPlace.9');await tap('travel')
    await page.locator('#context [data-act=interact]').waitFor({state:'visible'})
    await key('e');await tap('concertStart')
    await page.waitForFunction(()=>loops.length===4&&loops[3].currentTime>.45&&!loops[3].paused)
    const dur=await page.evaluate(()=>loops[3].duration)
    assert.ok(Math.abs(dur-58.4)<.2)
    await key('Escape');await tap('concertLeave')
    await page.waitForFunction(()=>loops[3].paused&&document.querySelector('#gig').hidden)
    console.log('Theatre audio',dur.toFixed(2),'seconds, paused and left at the plaza')
    await page.reload({waitUntil:'domcontentloaded'})
    await page.locator('#load.done').waitFor({state:'hidden',timeout:60000})
    await page.waitForFunction(()=>document.querySelector('#load').matches('.done[hidden]'),null,{timeout:60000})
    assert.match(await page.locator('[data-act=start]').textContent(),/继续探索/)
    if(offline)assert.deepEqual(requests,[])
    else{
      const assets=requests.filter(r=>r.startsWith(url))
      assert.ok(assets.length>=16)
      assert.ok(requests.every(r=>r.startsWith(url)||(analytics&&r===origin+'/_qiushi')))
      assert.equal(collected.length>0,analytics)
      // Only load Zhoushan on demand, even when both entries share a host.
      assert.ok(!requests.some(r=>/\/zhoushan|\.(glb|jpg|png)$/.test(r)))
      const journal=()=>page.evaluate(()=>localStorage.getItem('yuquan.v1.journal'))
      const explorer=()=>page.evaluate(()=>localStorage.getItem('zhoushan.explorer.3'))
      const before=await journal()
      await enterWhileLoading(page,tap,errors)
      await page.locator('#faces [data-face="3"]').click()
      await page.locator('#looks [data-look="1"]').click()
      await page.locator('#choices [data-point="3"]').click()
      await page.locator('#begin').click()
      const saved=await explorer()
      assert.deepEqual(JSON.parse(saved),{face:3,look:1,anchor:'3',custom:null})
      assert.equal(await journal(),before)
      await checkJump(page)
      await key('c')
      // A draft is not a committed change, even after a cached round trip.
      await page.locator('#faces [data-face="0"]').click()
      await page.locator('#choices [data-point="0"]').click()
      await page.locator('#start .yuquan').click()
      await page.locator('#load.done[hidden]').waitFor({state:'attached',timeout:90000})
      assert.ok([hosted,hosted+'index.html'].includes(page.url()))
      assert.match(await page.locator('[data-act=start]').textContent(),/继续探索/)
      // Verify the restored game state through the UI, not just storage.
      await tap('start')
      await page.locator('#hud').waitFor()
      await key('h');await tap('progress');await tap('record.picture')
      assert.deepEqual(await page.locator('.postmarks .visited').evaluateAll(nodes=>nodes.map(n=>n.dataset.act)),['viewPhoto.0'])
      await tap('garage');await tap('section.kit')
      assert.ok(await page.locator('[data-act="outfit.3"].selected').isVisible())
      await tap('back');await tap('pause');await tap('leave');await tap('exit')
      assert.equal(await explorer(),saved)
      const after=await journal()
      await tap('zhoushan')
      await page.locator('#start[open]').waitFor({timeout:90000})
      for(const selector of ['#faces [data-face="3"]','#looks [data-look="1"]','#choices [data-point="3"]']){
        assert.equal(await page.locator(selector).getAttribute('aria-pressed'),'true',selector)
      }
      await page.locator('#begin').click()
      await page.locator('#action').filter({hasText:'上艇'}).waitFor()
      assert.equal(await explorer(),saved)
      assert.equal(await journal(),after)
      assert.ok(requests.every(r=>r.startsWith(url)||(analytics&&r===origin+'/_qiushi')))
      if(analytics){
        for(const area of ['yuquan','zhoushan'])await waitForEvents(e=>e.area===area&&e.event==='enter',1)
      }else assert.deepEqual(collected,[])
      console.log('Restored Yuquan photo and outfit, Zhoushan face, look and pier spawn')
      await key('e')
      await page.locator('#boatCard').waitFor()
      await key('Space')
      assert.ok(await page.locator('#jump').evaluate(button=>button.hidden&&!button.disabled))
      await key('e')
      await page.locator('#boatCard').waitFor({state:'hidden'})
      await testSupercar(page,key)
      await key('n')
      assert.equal(await page.locator('#missionBoard[open] [data-mission]').count(),3)
      assert.equal(await page.locator('#missionBoard #welcome').count(),0)
      await page.locator('[data-mission="survey"]').click()
      await page.locator('#missionHub.tracking').filter({hasText:'观测广场'}).waitFor()
      await page.locator('#missionHub').click()
      await page.locator('#missionAbort').click()
      assert.equal(await page.locator('#missionHub.tracking').count(),0)
      assert.equal(await explorer(),saved)
      assert.equal(await journal(),after)
      if(analytics){
        const jobs=await waitForEvents(e=>e.area==='zhoushan'&&e.job==='survey',2)
        assert.deepEqual(jobs.map(e=>e.event).sort(),['job_abort','job_start'])
        assert.equal(jobs[0].attempt,jobs[1].attempt)
      }
      console.log('Zhoushan keyboard jump, kayak brake, mission start and abandon passed')
      assert.ok(requests.every(r=>r.startsWith(url)||(analytics&&r===origin+'/_qiushi')))
    }
    console.log('Photo export',buf.length,'bytes, local save restored, HTTP requests',requests.length)
    await finish()
  }
  // Exercise the actual packaged styles and browser APIs without test hooks.
  {
    const {page,tap,finish}=await live(browser,{url:hosted,width:390,height:844,touch:true,scale:2})
    assert.match(await page.locator('#title [data-act=start]').textContent(),/横屏进入校园/)
    await tap('start')
    await page.locator('#hud').waitFor()
    await page.waitForFunction(()=>{
      const stage=document.getElementById('app')
      const r=stage.getBoundingClientRect()
      return stage.clientWidth>stage.clientHeight&&Math.abs(r.width-innerWidth)<1&&Math.abs(r.height-innerHeight)<1
    })
    await page.locator('#actions [data-key="KeyF"]').tap()
    await page.locator('#hud.driving').waitFor()
    await tap('map')
    await page.locator('#atlas').waitFor()
    console.log('Mobile ZIP opened in landscape, mounted scooter and opened map')
    await page.goto(hosted+'zhoushan/index.html',{waitUntil:'domcontentloaded'})
    await page.locator('#start[open]').waitFor({timeout:90000})
    await page.locator('#begin').tap()
    await checkJump(page,true)
    await page.locator('#action').filter({hasText:'和小潮聊聊'}).tap()
    await page.locator('#missionBoard[open] #welcome').filter({hasText:'小潮'}).waitFor()
    assert.equal(await page.locator('#missionBoard [data-mission]:enabled').count(),3)
    await page.locator('#missionBoard .close').tap()
    await page.locator('#personal').tap()
    await page.locator('#wide').uncheck()
    await page.locator('#outfit').tap()
    await checkJump(page,true)
    await page.setViewportSize({width:568,height:320})
    await page.locator('#missionHub').tap()
    await page.locator('#missionBoard .close').tap()
    await checkJump(page,true)
    console.log('Zhoushan volunteer greeting, touch jump and landing in portrait and landscape passed')
    await finish()
  }
  // Missing optional art, fonts and large drawing buffers must not block play.
  {
    const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
    const failures=[],fonts=new Set(),images=new Map()
    page.on('pageerror',e=>failures.push(e.message))
    await page.addInitScript(()=>{
      const original=HTMLCanvasElement.prototype.getContext
      window.refusedBuffers=0
      HTMLCanvasElement.prototype.getContext=function(name,...args){
        if(name==='2d'&&this.width*this.height>2_000_000){
          window.refusedBuffers++
          return null
        }
        return original.call(this,name,...args)
      }
    })
    await page.route('**/assets/*',route=>{
      const path=new URL(route.request().url()).pathname
      if(/\.(woff2|ttf)$/.test(path)){
        fonts.add(path);return route.abort()
      }
      if(path.endsWith('.webp')){
        const attempts=(images.get(path)??0)+1
        images.set(path,attempts)
        if(!path.includes('/grass-')||attempts===1)return route.abort()
      }
      return route.continue()
    })
    await page.goto(hosted,{waitUntil:'domcontentloaded'})
    await page.locator('#load.done').waitFor({state:'attached',timeout:90000})
    await page.locator('[data-act=start]').tap()
    await page.locator('#hud').waitFor()
    assert.equal(fonts.size,2)
    assert.equal([...images.values()].filter(n=>n===2).length,8)
    assert.ok(await page.evaluate(()=>window.refusedBuffers>=2))
    assert.deepEqual(failures,[])
    console.log('Startup fallback for textures, fonts and oversized drawing buffers')
    await page.close()
  }
  // A broken upload or a disabled GPU must offer a way out of the loader.
  // Use separate contexts so expected failures never suppress gameplay errors.
  for(const fault of ['script','stylesheet','webgl','canvas']){
    const page=await browser.newPage({viewport:{width:390,height:844}})
    if(fault==='webgl'||fault==='canvas')await page.addInitScript(context=>{
      const original=HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext=function(name,...args){
        if(name===context)return null
        return original.call(this,name,...args)
      }
    },fault==='webgl'?'webgl2':'2d')
    else await page.route('**/assets/*',route=>route.request().resourceType()===fault?route.abort():route.continue())
    await page.goto(hosted,{waitUntil:'domcontentloaded'})
    const error=page.locator('#load.error')
    await error.waitFor({timeout:30000})
    assert.match(await error.textContent(),fault==='webgl'?/WebGL 2/:fault==='canvas'?/内存/:/assets/)
    const role=fault==='script'||fault==='stylesheet'?'link':'button'
    const retry=error.getByRole(role,{name:'重新载入',exact:true})
    await retry.waitFor()
    assert.ok(await retry.isEnabled())
    console.log('Startup recovery',fault)
    await page.close()
  }
  await testZhoushan(browser,hosted,analytics)
}finally{models.resolve();server.close();server.closeAllConnections();await browser?.close()}
