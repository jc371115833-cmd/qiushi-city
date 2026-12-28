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
  const context=await browser.newContext({offline})
  const page=await context.newPage()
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
  if(!offline&&catalog.areas.length>1)await page.locator('[data-switch-area]').waitFor({timeout:30000})
  if(offline||!analytics)assert.equal(await page.locator('[data-stats]').count(),0)
  await context.close()
  console.log('Started',offline?'offline':area.entry,area.id)
}

const server=await serveSite(data,analytics)
let browser
try{
  browser=await startBrowser()
  const session={...server,browser,analytics,catalog,data,offlineUrl,
    webNotice:notices(catalog),offlineNotice:notices(portable)}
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
  if(!analytics)assert.deepEqual(server.collected,[])
}finally{
  server.close()
  await browser?.close()
}
