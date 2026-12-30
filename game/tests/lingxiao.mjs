import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {readAreas} from '../tools/areas.mjs'
import {startSession} from '../tools/live.mjs'

// Enter through real travel links and observe the instrument panel. No
// simulation hooks: this also catches swallowed keys and unreachable buttons.
export async function testLingxiao({browser,hosted},ids=[],touch=false){
  const {areas}=readAreas()
  for(const id of ids)assert.ok(areas.some(area=>area.id===id),id)
  const page=await browser.newPage({hasTouch:touch,isMobile:touch,
    viewport:touch?{width:844,height:390}:{width:1280,height:720}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
  const at=selector=>page.locator(selector)
  const phase=name=>at('#lx-hud[data-phase="'+name+'"]').waitFor()
  const toggle=()=>touch?at('#lx-toggle').tap():page.keyboard.press('8')
  const entry=at('#lx-entry')
  page.setDefaultTimeout(30000)
  try{
    for(const {id,path} of areas){
      if(ids.length&&!ids.includes(id))continue
      console.log('Lingxiao',id,touch?'touch':'keyboard')
      await page.goto(hosted+path.slice(1)+'?travel='+id+'&anchor=gate',{waitUntil:'domcontentloaded'})
      await entry.waitFor({timeout:90000})
      assert.equal(await at('html').getAttribute('data-area'),id)
      if(touch)await entry.tap()
      else await page.keyboard.press('8')
      await phase('ready')
      if(!touch){
        if(['zhoushan','xixi','huajiachi','yiwu'].includes(id)){
          // An armored pilot must not get stuck at the aerial camera slot.
          for(const mode of [1,0]){
            await page.keyboard.press('c')
            await at('[data-mode="'+mode+'"][aria-pressed=true]').first().waitFor({state:'attached'})
          }
        }
        if(await page.evaluate(()=>!!document.pointerLockElement))await page.keyboard.press('Backquote')
        await page.waitForFunction(()=>!document.pointerLockElement)
        await page.mouse.move(640,360)
        await page.mouse.down({button:'right'})
        await page.mouse.move(692,370,{steps:4})
        await page.mouse.up({button:'right'})
        await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
        assert.equal(await at('#lx-hud.lx-cooling').count(),0,'拖动环视不能误发射胸炮')
      }
      await toggle()
      await phase('fly')
      await page.waitForFunction(()=>Number(document.querySelector('#lx-alt').textContent)>1)
      if(touch){
        const button=at('[data-lx="chest"]')
        await button.tap({trial:true})
        const rect=await button.boundingBox()
        const device=await page.context().newCDPSession(page)
        try{
          await device.send('Input.dispatchTouchEvent',{type:'touchStart',
            touchPoints:[{x:rect.x+rect.width/2,y:rect.y+rect.height/2}]})
          await at('#lx-reticle.heavy').waitFor()
          await device.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
        }finally{await device.detach()}
      }else{
        await page.keyboard.down('4')
        await at('#lx-reticle.heavy').waitFor()
        await page.keyboard.up('4')
      }
      await at('#lx-hud.lx-cooling').waitFor()
      await toggle()
      await entry.waitFor()
      assert.ok(await at('#lx-hud').isHidden())
      assert.deepEqual(errors,[])
    }
  }catch(error){
    console.error(errors,await page.evaluate(()=>[document.documentElement.dataset.area,
      document.querySelector('#lx-hud')?.dataset.phase,document.body.innerText.slice(0,350)]))
    throw error
  }finally{await page.close()}
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const args=process.argv.slice(2)
  const {browser,base,close}=await startSession(readAreas().home)
  try{await testLingxiao({browser,hosted:base},args.filter(id=>id!=='--touch'),args.includes('--touch'))}
  finally{await close()}
}
