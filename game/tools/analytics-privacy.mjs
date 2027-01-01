// Run the real browser code on a fully intercepted origin, without an API,
// production credentials, a WebGL session, or persistent player storage.
import assert from 'node:assert/strict'
import {build} from 'vite'
import {readFile} from 'node:fs/promises'
import {startBrowser} from './live.mjs'
import {readAreas} from './areas.mjs'

async function client(mode,enabled){
  const result=await build({configFile:false,mode,envFile:false,logLevel:'error',
    define:{'import.meta.env.VITE_ANALYTICS':JSON.stringify(enabled)},
    build:{write:false,lib:{entry:'platform/analytics.ts',formats:['es'],fileName:'analytics'}}})
  return result[0].output[0].code
}
const source=await client('production','1')
for(const [mode,enabled] of [['production','0'],['portable','1']]){
  assert.ok(!(await client(mode,enabled)).includes('/_qiushi'),mode+' must not include the collector')
}
const {areas}=readAreas()
const destinations=new Map(areas.map(area=>[area.path,area.id]))
const html=id=>`<!doctype html><html data-area="${id}"><div class="home-foot"><button>credits</button></div>
<script type="module">
  import {enableStats} from '/platform/analytics.ts'
  window.stats=enableStats(document.querySelector('.home-foot button'))
  window.ready=true
</script>`
const origin='http://127.0.0.1:18707'
const browser=await startBrowser()
try{
  const context=await browser.newContext({serviceWorkers:'block'})
  const calls=[],errors=[]
  await context.route('**/*',route=>{
    const req=route.request()
    const {pathname}=new URL(req.url())
    if(destinations.has(pathname)&&req.url().startsWith(origin+'/')){
      return route.fulfill({contentType:'text/html; charset=utf-8',body:html(destinations.get(pathname))})
    }
    if(pathname==='/platform/analytics.ts')return route.fulfill({contentType:'application/javascript',body:source})
    if(req.url()!==origin+'/_qiushi'||req.method()!=='POST'){
      errors.push('unexpected request '+req.url())
      return route.abort()
    }
    calls.push(req.postDataJSON())
    if(req.headers().referer||req.headers().cookie)errors.push('unexpected request metadata')
    return route.fulfill({status:204})
  })
  await context.addCookies([{name:'private',value:'test',url:origin}])
  async function tab(init,path='/'){
    const page=await context.newPage()
    if(init)await page.addInitScript(init)
    page.on('pageerror',e=>errors.push(e.message))
    page.on('dialog',d=>d.accept())
    await page.goto(origin+path+'?private=ignored#ignored')
    await page.waitForFunction(()=>window.ready)
    return page
  }
  const toggle=page=>page.locator('.home-foot button').nth(1)
  const first=await tab(),second=await tab(null,'/zhoushan/')
  await second.evaluate(()=>window.stats.enter(0))
  await second.waitForLoadState('networkidle')
  assert.deepEqual(calls.map(r=>r.event),['view','view','enter'])
  assert.deepEqual(Object.keys(calls[0]).sort(),['area','event','page','visitor'])
  assert.deepEqual(calls.map(r=>r.area),['yuquan','zhoushan','zhoushan'])
  assert.equal(calls[0].visitor,calls[1].visitor)
  assert.notEqual(calls[0].page,calls[1].page)
  await toggle(first).click()
  await second.getByText('匿名统计 · 关').waitFor()
  await second.evaluate(()=>{
    window.stats.update(16000,true)
    window.dispatchEvent(new CustomEvent('qiushi-workshop-stats',{detail:{action:'install'}}))
    window.dispatchEvent(new CustomEvent('qiushi-workshop-stats',{detail:{action:'open'}}))
  })
  assert.equal(await first.evaluate(()=>localStorage.getItem('qiushi.stats.id')),null)
  const third=await tab()
  assert.match(await toggle(third).textContent(),/关/)
  // New area tabs opened after opt-out must neither register a view nor
  // defer a play event for delivery when the player later opts back in.
  const extra=[]
  for(const {id,path} of areas){
    if(id==='yuquan'||id==='zhoushan')continue
    const page=await tab(null,path)
    assert.match(await toggle(page).textContent(),/关/)
    await page.evaluate(()=>window.stats.enter(0))
    await page.waitForLoadState('networkidle')
    assert.equal(calls.length,3)
    extra.push({id,page})
  }
  await toggle(first).click()
  await second.getByText('匿名统计 · 开').waitFor()
  for(const {page} of extra){
    await page.getByText('匿名统计 · 开').waitFor()
    await page.evaluate(()=>{window.stats.update(16000,true);window.stats.exit(17000)})
    await page.waitForLoadState('networkidle')
  }
  await second.evaluate(()=>{window.stats.update(32000,true);window.stats.exit(33000);window.stats.enter(34000)})
  await first.waitForLoadState('networkidle')
  await second.waitForLoadState('networkidle')
  const privacy=await tab(()=>Object.defineProperty(navigator,'globalPrivacyControl',{value:true}))
  const dnt=await tab(()=>Object.defineProperty(navigator,'doNotTrack',{value:'1'}))
  for(const page of [privacy,dnt])assert.ok(await page.evaluate(()=>!window.stats))
  assert.deepEqual(calls.slice(3).map(r=>r.event).sort(),['enter','view','view'])
  assert.notEqual(calls[0].page,calls[3].page)
  assert.ok(calls.slice(3).every(r=>r.visitor===calls[3].visitor&&r.visitor!==calls[0].visitor))

  const expired=await tab(()=>{
    localStorage.setItem('qiushi.stats.id','00000000-0000-4000-8000-000000000000|1')
  })
  await expired.waitForLoadState('networkidle')
  assert.equal(calls.length,7)
  assert.equal(calls[6].event,'view')
  assert.notEqual(calls[6].visitor,'00000000-0000-4000-8000-000000000000')
  assert.notEqual(calls[6].visitor,calls[5].visitor)
  const restricted=await tab(()=>Object.defineProperty(window,'localStorage',{get(){throw Error('disabled')}}))
  await restricted.waitForLoadState('networkidle')
  assert.equal(calls.length,8)
  await toggle(restricted).click()
  await restricted.evaluate(()=>window.stats.enter(0))
  await restricted.close()
  assert.equal(calls.length,8)
  for(const {page,id} of extra){
    const start=calls.length
    await page.reload()
    await page.waitForFunction(()=>window.ready)
    await page.waitForLoadState('networkidle')
    const entered=page.waitForResponse(r=>r.url()===origin+'/_qiushi'&&r.request().postDataJSON().event==='enter')
    await page.evaluate(()=>window.stats.enter(0))
    await entered
    const events=calls.slice(start)
    assert.deepEqual(events.map(e=>[e.area,e.event]),[[id,'view'],[id,'enter']])
    assert.ok(events.every(e=>e.visitor===calls[6].visitor))
    assert.equal(events[0].page,events[1].page)
    assert.ok(!calls.slice(0,start).some(e=>e.page===events[0].page))
  }
  assert.deepEqual(errors,[])
  const start=calls.length
  const expected=['workshop_open','workshop_uninstall']
  const received=expected.map(name=>expired.waitForResponse(r=>
    r.url()===origin+'/_qiushi'&&r.request().postDataJSON().event===name))
  await expired.evaluate(()=>{
    for(const action of ['open','uninstall','bad']){
      window.dispatchEvent(new CustomEvent('qiushi-workshop-stats',{detail:{action,id:'test',name:'local'}}))
    }
  })
  await Promise.all(received)
  await expired.waitForLoadState('networkidle')
  assert.deepEqual(calls.slice(start).map(r=>r.event).sort(),expected)
  for(const item of calls.slice(start))assert.deepEqual(Object.keys(item).sort(),['area','event','page','visitor'])
  // An already-open tab can outlive its visitor ID or a privacy preference
  // can change while a game is in progress. Neither may leak a last beat.
  for(const preference of ['globalPrivacyControl','doNotTrack','expired']){
    const page=await tab()
    const count=calls.length
    await page.evaluate(()=>window.stats.enter(0))
    await page.waitForLoadState('networkidle')
    assert.equal(calls.at(-1).event,'enter')
    const before=calls.length
    assert.ok(before>count)
    await page.evaluate(pref=>{
      if(pref==='expired'){
        const then=Date.now()+91*86400000
        Date.now=()=>then
      }else Object.defineProperty(navigator,pref,{value:pref==='doNotTrack'?'1':true})
      window.stats.update(16000,true)
      window.dispatchEvent(new CustomEvent('qiushi-workshop-stats',{detail:{action:'open'}}))
      window.stats.exit(17000)
    },preference)
    await page.waitForLoadState('networkidle')
    await page.close()
    assert.equal(calls.length,before,preference+' must stop in-flight play stats')
  }
  assert.deepEqual(errors,[])
  console.log('Privacy OK: default/offline builds, no cookies or referrer, cross-tab opt-out, ID rotation and expiry, DNT, GPC, blocked storage')

  // Exercise the real report with a synthetic response. A shared machine
  // must not retain any of the new area-specific rows after sign-out.
  const admin=await browser.newContext({serviceWorkers:'block'})
  const dashboard=await readFile('../deploy/analytics/dashboard.html','utf8')
  const site='http://127.0.0.1:18745'
  const names=areas.map(area=>area.name.replace(/校区$/,''))
  const mock={pv:names.length,uv:1,players:1,games:names.length,duration:35,online:1,returned:0,cohort:1,
    jobs:[{title:'舟山自由划艇',total:2,wins:1,losses:0,aborted:1}],devices:[],places:[],areas:names.map(name=>({name,pv:1,uv:1,players:1,games:1,duration:35,online:0}))}
  let expiredSession=false
  await admin.route('**/*',route=>{
    const req=route.request()
    if(req.url()===site+'/campus')return route.fulfill({contentType:'text/html;charset=utf-8',body:dashboard})
    if(req.url().startsWith(site+'/campus/data?days=')&&req.headers().authorization==='Bearer local-test'){
      return expiredSession?route.fulfill({status:401}):route.fulfill({json:mock})
    }
    return route.abort()
  })
  const report=await admin.newPage()
  report.on('pageerror',e=>errors.push(e.message))
  await report.goto(site+'/campus')
  await report.locator('#login').waitFor()
  assert.equal(await report.locator('#report').isVisible(),false)
  for(const expired of [false,true]){
    await report.evaluate(()=>localStorage.setItem('umami.auth',JSON.stringify('local-test')))
    await report.reload()
    await report.getByText('舟山',{exact:true}).waitFor()
    assert.deepEqual(await report.locator('#areas tr td:first-child').allTextContents(),names)
    const completions=report.locator('#cards article').filter({hasText:'完成活动次数'})
    assert.match(await completions.innerText(),/1/)
    assert.equal(await report.getByText('舟山自由划艇',{exact:true}).count(),1)
    if(expired){
      expiredSession=true
      await report.locator('#range').selectOption('7')
    }else await report.locator('#logout').click()
    await report.locator('#login').waitFor()
    assert.equal(await report.locator('#report td,#cards article').count(),0)
  }
  assert.deepEqual(errors,[])
  await admin.close()
  console.log('Dashboard OK: per-area rows, logout and expired session')
}finally{await browser.close()}
