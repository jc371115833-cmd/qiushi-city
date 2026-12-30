import assert from 'node:assert/strict'
import {readAreas} from '../tools/areas.mjs'
import {startSession} from '../tools/live.mjs'

// Travel without development hooks. Check observable actions and thumb
// positions in logical landscape pixels rather than comparing screenshots.
const {areas,home}=readAreas()
const {base,browser,close}=await startSession(home)
const page=await browser.newPage({hasTouch:true,isMobile:true,viewport:{width:844,height:390}})
const at=s=>page.locator(s)
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
const center=locator=>locator.evaluate(el=>{
  const r=el.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2
  if(!el.contains(document.elementFromPoint(x,y)))throw Error('Unreachable: '+el.outerHTML.slice(0,140))
  return {x,y}
})
const view=n=>at('[data-mode="'+n+'"][aria-pressed=true]').first().waitFor({state:'attached'})
let target
try{
  const args=process.argv.slice(2)
  for(const id of args)assert.ok(areas.some(a=>a.id===id),id)
  for(const {id,path} of areas){
    if(args.length&&!args.includes(id))continue
    console.log('Controls',id)
    await page.goto(base+path.slice(1)+'?travel='+id+'&anchor=gate',{waitUntil:'domcontentloaded'})
    await at('#lx-entry[data-available=true]').waitFor({timeout:90000})
    await page.keyboard.press('1')
    await view(0)
    await page.keyboard.press('c')
    await view(1)
    await at('[data-hud-action=perspective]').tap()
    await view(0)
    for(const back of ['c','3']){
      await page.keyboard.press('3')
      await view(2)
      await page.keyboard.press(back)
      await view(0)
    }
    // A real touch reselects the mobile HUD after the keyboard checks.
    await at('[data-hud-action=perspective]').tap()
    await view(1)
    await at('[data-hud-action=perspective]').tap()
    await view(0)
    const mount=at('#actions [data-key=KeyF]:visible, #indoor [data-mount]:visible')
    await mount.waitFor()
    const check=async()=>{
      const here=await center(mount)
      target??=here
      assert.ok(Math.hypot(here.x-target.x,here.y-target.y)<2,JSON.stringify({id,here,target}))
    }
    await check()
    const riding=at('#drive .gauge')
    await mount.tap()
    await riding.waitFor()
    await check()
    await mount.tap()
    await riding.waitFor({state:'hidden'})
    await mount.waitFor()
    await check()
    await page.keyboard.press('f')
    await riding.waitFor()
    await page.keyboard.press('0')
    await riding.waitFor({state:'hidden'})
    console.log('PASS',id,target)
  }
  assert.deepEqual(errors,[])
} catch(e){
  console.error(errors,await at('#hud').innerText().catch(()=>''));throw e
}finally{await close()}
