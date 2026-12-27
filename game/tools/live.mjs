import {chromium} from 'playwright'
import {createServer} from 'vite'
import {mkdir} from 'node:fs/promises'
import {existsSync} from 'node:fs'
import {strict as assert} from 'node:assert'
// Use Playwright's pinned browser when available. On Windows machines with
// Edge already installed the browser tests can also run without a download.
export const startBrowser=()=>{
  const hasChromium=existsSync(chromium.executablePath())
  const channel=!hasChromium&&process.platform==='win32'?'msedge':'chromium'
  return chromium.launch({channel,headless:true,args:[
    '--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader',
    '--disable-background-timer-throttling','--disable-renderer-backgrounding'
  ]})
}

// A self-contained Vite instance prevents a local dev server (or another
// checkout on its port) from affecting the test. Always release both handles.
export async function startSession(){
  const server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false},logLevel:'error'})
  try{
    await server.listen()
    const base=server.resolvedUrls.local[0]
    const browser=await startBrowser()
    const close=async()=>{try{await browser.close()}finally{await server.close()}}
    return {base,url:base+'?inspect',browser,close}
  }catch(error){
    await server.close()
    throw error
  }
}

export async function live(browser,{url,width=1440,height=850,touch=false,scale=1,offline=false,inspectMedia=false}){
  assert.ok(url,'live() requires a test URL')
  // An explicit context lets a test open a second tab with shared storage.
  const context=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch,deviceScaleFactor:scale,acceptDownloads:true})
  const page=await context.newPage()
  page.setDefaultTimeout(13000)
  const errors=[]
  page.on('console',m=>{if(m.type()==='error'){errors.push(m.text().slice(0,400));console.error(errors.at(-1))}else if(m.type()==='warning')console.log(m.text().slice(0,170))})
  page.on('pageerror',e=>{errors.push((e.stack||e.message).slice(0,1500));console.error(errors.at(-1))})
  if(inspectMedia)await page.addInitScript(()=>{
    window.loops=[]
    const audio=window.Audio
    window.Audio=new Proxy(audio,{construct(target,args){const el=new target(...args);window.loops.push(el);return el}})
  })
  const requests=[]
  page.on('request',q=>{if(/^https?:/.test(q.url()))requests.push(q.url())})
  if(offline)await page.context().setOffline(true)
  page.on('requestfailed',r=>console.log('Request failed',r.url().slice(0,90)))
  await mkdir('artifacts',{recursive:true})
  const t0=Date.now()
  await page.goto(url,{timeout:60000,waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>document.getElementById('load')?.className,null,{timeout:90000})
  assert.equal(await page.locator('#load').getAttribute('class'),'done')
  await page.locator('#load').waitFor({state:'hidden'})
  console.log('Ready in '+(Date.now()-t0)+' ms')
  const snap=async(name,ms=230)=>{
    await page.waitForTimeout(ms)
    await page.screenshot({path:'artifacts/'+name+'.jpg',type:'jpeg',quality:94})
  }
  const tap=async(name)=>{const btn=page.locator('[data-act="'+name+'"]:visible').first();if(touch)await btn.tap();else await btn.click()}
  // Suites requesting a portrait layout use the visible portrait entry.
  // The landscape suite exercises the default start button in both orientations.
  const enter=()=>tap(touch&&height>width?'portrait':'start')
  const key=async(name,delay=48)=>{await page.keyboard.press(name,{delay});await page.waitForTimeout(140)}
  const state=async()=>page.evaluate(()=>{const {g,rig,mode,frameRate}=window.client;return {mode:mode(),name:g.active?.job.id,t:g.active?.elapsed,index:g.active?.index,p:[g.p.x,g.p.y,g.p.z].map(v=>v.toFixed(2)),current:g.p.ride?.kind,h:g.hour,primary:g.action()?.kind,perf:frameRate(),yaw:rig.yaw}})
  const finish=async()=>{await context.close();assert.deepEqual(errors,[])}
  return {page,requests,errors,snap,tap,enter,key,state,finish}
}

// Hold the real movement control, retaining a release even on test failure.
export async function holdForward(page,touch){
  if(!touch){
    await page.keyboard.down('w')
    return ()=>page.keyboard.up('w')
  }
  const cdp=await page.context().newCDPSession(page)
  const send=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
  const r=await page.locator('#stick').boundingBox()
  assert.ok(r,'missing movement stick')
  const x=r.x+r.width/2,y=r.y+r.height/2
  await send('touchStart',[{x,y,id:1}])
  await send('touchMove',[{x,y:y-68,id:1}])
  return async()=>{await send('touchEnd',[]);await cdp.detach()}
}
