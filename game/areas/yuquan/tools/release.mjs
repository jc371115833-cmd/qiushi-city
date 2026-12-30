import assert from 'node:assert/strict'
import {readdir,readFile} from 'node:fs/promises'
import {live} from './live.mjs'
import {expectMouse} from '../../../tests/mouse.mjs'

export async function testRelease({browser,catalog,hosted,offlineUrl,origin,analytics,collected,data,offlineNotice,webNotice}){
  const database=JSON.parse(new TextDecoder().decode(data['yuquan-osm-odbl.json']))
  assert.deepEqual(database.levels,JSON.parse(await readFile(new URL('../src/data/levels.json',import.meta.url),'utf8')))
  for(const offline of [true,false]){
    const url=offline?offlineUrl:hosted
    console.log(offline?'Single HTML, network disabled':'ZIP served under /game/')
    const {page,tap,key,requests,finish,snap}=await live(browser,{offline,url,inspectMedia:true})
    assert.equal(await page.title(),'GTA：求是之城')
    assert.equal(await page.locator('meta[property="og:title"]').getAttribute('content'),'GTA：求是之城')
    assert.equal(await page.locator('#title h1').textContent(),'GTA：求是之城')
    assert.equal(await page.locator('[data-switch-area]').count(),offline?0:1)
    if(!offline)assert.equal(await page.locator('[data-boot] [data-destination]').count(),catalog.areas.length-1)
    await snap(offline?'home-offline':'home-web')
    assert.equal(await page.evaluate(()=>window.client===undefined),true)
    await tap('credits')
    for(const [action,file] of [['licence','YUQUAN.txt'],['data','yuquan-osm-odbl.json']]){
      const downloading=page.waitForEvent('download')
      await tap(action)
      const download=await downloading
      assert.equal(download.suggestedFilename(),file)
      const body=await readFile(await download.path(),'utf8')
      if(action==='licence')assert.equal(body,offline?offlineNotice:webNotice)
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
    try{
      // The simulation caps long frames. On a slow renderer 1.35 seconds of
      // wall time can be less than a metre. Wait for the scooter to accelerate,
      // then independently check both vehicles and the saved distance below.
      await page.waitForFunction(()=>document.querySelector('#hud').classList.contains('driving'))
      await page.waitForFunction(()=>Number(document.querySelector('#drive .speed strong')?.textContent)>=28)
    }finally{await page.keyboard.up('w')}
    await key('m');await page.locator('#atlas').waitFor({state:'visible'})
    await key('m');await key('j')
    await tap('pickJob.race');await tap('startJob.race')
    await page.locator('#hud').waitFor({state:'visible'})
    await key('Escape');await tap('abort')
    await key('b');await page.locator('[data-local-garage]').click();await tap('section.kit');await tap('outfit.3')
    await key('Escape')
    const j=await page.evaluate(()=>JSON.parse(localStorage.getItem('yuquan.v1.journal')))
    assert.deepEqual(j.photos,[0]);assert.equal(j.outfit,3)
    assert.ok(j.rides.includes('scooter')&&j.rides.includes('board')&&j.km>.002,JSON.stringify({rides:j.rides,km:j.km}))
    await key('h');await tap('progress');await tap('viewPlace.9');await tap('travel')
    await page.locator('#context [data-act=interact]').waitFor({state:'visible'})
    await key('e');await tap('concertStart')
    await page.waitForFunction(()=>loops.length===4&&loops[3].currentTime>.45&&!loops[3].paused)
    const dur=await page.evaluate(()=>loops[3].duration)
    assert.ok(Math.abs(dur-58.4)<.2)
    const heartbeat=event=>!offline&&analytics?page.waitForRequest(r=>
      r.url().endsWith('/_qiushi')&&r.postDataJSON().event===event):undefined
    await Promise.all([heartbeat('pause'),key('Escape')])
    await Promise.all([heartbeat('beat'),tap('concertLeave')])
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
      // Shared character assets may load here. Other campuses and scenery stay lazy.
      const character=new URL('../../../assets/character/',import.meta.url)
      const files=new Set(await readdir(character))
      const others=catalog.areas.filter(a=>a.id!=='yuquan')
      for(const request of new Set(assets)){
        const path=decodeURIComponent(new URL(request).pathname.slice(new URL(url).pathname.length))
        assert.ok(!others.some(a=>path.startsWith(a.path.slice(1))||path.startsWith('assets/'+a.id+'-')),path)
        if(!/\.(glb|jpg|png)$/.test(path))continue
        const file=path.replace(/^assets\//,'').replace(/-[\w-]{8}(?=\.)/,'')
        assert.ok(files.has(file),path)
        assert.ok((await readFile(new URL(file,character))).equals(data[path]),path)
      }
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
  {
    const page=await browser.newPage({viewport:{width:960,height:540}})
    try{
      await page.goto(hosted,{waitUntil:'domcontentloaded'})
      await page.locator('#load.done').waitFor({state:'attached',timeout:90000})
      await page.locator('#title [data-act=start]').click()
      await expectMouse(page,true)
      await page.locator('#game').evaluate(canvas=>canvas.dispatchEvent(new Event('webglcontextlost',{cancelable:true})))
      await page.locator('#load.error').waitFor()
      await expectMouse(page,false)
      await page.locator('[data-boot-retry]').click({trial:true})
      console.log('Broken scene released the cursor for recovery')
    }finally{await page.close()}
  }
  for(const fault of ['script','execution','webgl','canvas']){
    const page=await browser.newPage({viewport:{width:390,height:844}})
    if(fault==='webgl'||fault==='canvas')await page.addInitScript(context=>{
      const original=HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext=function(name,...args){
        if(name===context)return null
        return original.call(this,name,...args)
      }
    },fault==='webgl'?'webgl2':'2d')
    else await page.route('**/assets/*',route=>{
      const type=route.request().resourceType()
      if(fault==='execution'&&type==='script'){
        return route.fulfill({contentType:'text/javascript',body:'throw Error("test module failure")'})
      }
      return type===fault?route.abort():route.continue()
    })
    await page.goto(hosted,{waitUntil:'domcontentloaded'})
    const error=page.locator('#load.error')
    await error.waitFor({timeout:30000})
    assert.match(await error.textContent(),fault==='webgl'?/WebGL 2/:fault==='canvas'?/内存/:fault==='execution'?/浏览器/:/校园文件/)
    const retry=error.getByRole('button',{name:'重新载入',exact:true})
    await retry.waitFor()
    assert.ok(await retry.isEnabled())
    await retry.click({trial:true})
    if(catalog.areas.length>1)await error.locator('[data-destination]').first().click({trial:true})
    console.log('Startup recovery',fault)
    await page.close()
  }
}
