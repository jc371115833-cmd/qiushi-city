import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {unzipSync} from 'three/examples/jsm/libs/fflate.module.js'
import {readAreas,notices} from './areas.mjs'
import {startBrowser} from './live.mjs'
import {readRelease,releaseDir,single} from './release-files.mjs'
import {serveSite} from './serve-site.mjs'
import {verifySite} from './site.mjs'

import {testEntrance} from '../tests/campus-entrance.mjs'

const args=process.argv.slice(2)
assert.ok(!args.length||args.length===1&&args[0]==='--smoke','用法 node tools/release-test.mjs [--smoke]')
const smoke=args.length>0
const catalog=readAreas(),portable=readAreas({offline:true})
const {bundle}=await readRelease(releaseDir)
const data=unzipSync(bundle)
verifySite(data,catalog)
const offlineUrl=pathToFileURL(join(releaseDir,single)).href
const analytics=process.env.VITE_ANALYTICS==='1'

// In CI and for new areas without a dedicated release suite, exercise the
// production entry with an empty profile and only the packaged assets.
async function checkEntry({browser,hosted,origin},area,offline=false){
  // On a software WebGL renderer even the first title frames can take
  // seconds. Keep a landscape viewport and allow real pointer actions to
  // settle without forcing clicks through the loading screen.
  const context=await browser.newContext({offline,viewport:{width:960,height:540}})
  const page=await context.newPage()
  if(process.env.CI)page.setDefaultTimeout(120000)
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
  await page.route(/^https?:/,route=>{
    const url=route.request().url()
    if(!offline&&(url.startsWith(hosted)||analytics&&url===origin+'/_qiushi'))return route.continue()
    errors.push('意外请求 '+url)
    return route.abort()
  })
  await page.addInitScript(()=>window.addEventListener('campus-ready',()=>{window.booted=true},{once:true}))
  await page.goto(offline?offlineUrl:hosted+area.path.slice(1),{waitUntil:'domcontentloaded',timeout:90000})
  await page.waitForFunction(()=>window.booted||document.querySelector('[data-boot].error'),null,{timeout:100000})
  assert.deepEqual(errors,[])
  assert.ok(await page.evaluate(()=>window.booted),await page.locator('[data-boot-status]').textContent())
  assert.equal(await page.locator('html').getAttribute('data-area'),area.id)
  const destinations=offline?[]:catalog.areas.filter(a=>a.id!==area.id)
  const expected=destinations.map(a=>[a.id,hosted+a.entry])
  const links=selector=>page.locator(selector+' [data-destination]').evaluateAll(
    anchors=>anchors.map(a=>[a.dataset.destination,a.href]))
  assert.deepEqual(await links('[data-boot]'),expected,area.id+' 启动时的校区链接')
  const open=page.locator('[data-switch-area]')
  if(destinations.length)await open.waitFor({timeout:30000})
  if(destinations.length>1){
    // An extra destination replaces the direct link with a modal. The
    // player's title or outfit picker underneath must survive cancellation.
    const url=page.url()
    const dialogs=()=>page.locator('dialog[open]').evaluateAll(ds=>ds.map(d=>d.id))
    const before=await dialogs()
    await open.click()
    const picker='[data-area-picker][open]'
    await page.locator(picker).waitFor()
    assert.deepEqual(await links(picker),expected,area.id+' 切换菜单')
    await page.locator(picker).getByRole('button',{name:'留在这里'}).click()
    assert.deepEqual(await dialogs(),before)
    assert.equal(page.url(),url)
    assert.ok(await open.isVisible())
  }
  if(offline||!analytics)assert.equal(await page.locator('[data-stats]').count(),0)
  assert.deepEqual(errors,[])
  await context.close()
  console.log('Started',offline?'offline':area.entry,area.id)
}

const server=await serveSite(data,analytics)
let browser
try{
  browser=await startBrowser()
  const session={...server,browser,analytics,catalog,data,offlineUrl,smoke,
    webNotice:notices(catalog),offlineNotice:notices(portable)}
  if(catalog.home==='yuquan'){
    await testEntrance(session,false,!smoke)
    await testEntrance(session,true)
  }
  if(smoke)await checkEntry(session,portable.areas[0],true)
  for(const area of catalog.areas){
    const url=new URL('../'+area.dir+'/tools/release.mjs',import.meta.url)
    if(smoke||!existsSync(url)){
      await checkEntry(session,area)
      if(!smoke&&area.id===catalog.offline)await checkEntry(session,area,true)
    }else{
      const {testRelease}=await import(url.href)
      await testRelease(session)
    }
  }
  if(!smoke&&['yuquan','zhoushan'].every(id=>catalog.areas.some(a=>a.id===id))){
    const {testTrip}=await import('../tests/campus-trip.mjs')
    await testTrip(session)
  }
  if(!smoke&&['yuquan','zhoushan','xixi','huajiachi'].every(id=>catalog.areas.some(a=>a.id===id))){
    const {testInterface}=await import('../tests/interface.mjs')
    await testInterface(session)
    const {testHangzhouTrip}=await import('../tests/campus-trip.mjs')
    await testHangzhouTrip(session)
    const {testWorldTrip,testLegacyTrip}=await import('../tests/world-trip.mjs')
    await testWorldTrip(session)
    await testLegacyTrip(session)
    if(['zhijiang','yiwu'].every(id=>catalog.areas.some(a=>a.id===id))){
      const {testExchangeTrip}=await import('../tests/campus-exchange.mjs')
      await testExchangeTrip(session)
    }
  }
  if(!analytics)assert.deepEqual(server.collected,[])
}finally{
  server.close()
  await browser?.close()
}
