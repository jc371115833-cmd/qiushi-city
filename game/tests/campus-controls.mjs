import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {readAreas} from '../tools/areas.mjs'
import {startSession} from '../tools/live.mjs'

// Travel without development hooks. Check observable actions and thumb
// positions in logical landscape pixels rather than comparing screenshots.
export async function testCampusControls({browser,hosted:base},args=[]){
  const {areas}=readAreas()
  const page=await browser.newPage({hasTouch:true,isMobile:true,viewport:{width:844,height:390}})
  const at=s=>page.locator(s)
  const errors=[],requests=[]
  page.on('request',r=>requests.push(r.url()))
  page.on('pageerror',e=>errors.push(e.message))
  const center=async locator=>{
    await locator.waitFor()
    return locator.evaluate(el=>{
      const r=el.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2
      const front=document.elementFromPoint(x,y)
      if(!el.contains(front))throw Error('Unreachable: '+el.outerHTML.slice(0,90)+' covered by '+front?.outerHTML.slice(0,90))
      return {x,y}
    })
  }
  const view=n=>at('[data-mode="'+n+'"][aria-pressed=true]').first().waitFor({state:'attached'})
  let target
  try{
    for(const id of args)assert.ok(areas.some(a=>a.id===id),id)
    for(const {id,path} of areas){
      if(args.length&&!args.includes(id))continue
      console.log('Controls',id)
      await page.goto(base+path.slice(1)+'?travel='+id+'&anchor=gate',{waitUntil:'domcontentloaded'})
      await at('#life-tracker').waitFor({timeout:90000})
      assert.equal(await at('#lx-entry:visible').count(),0,'基础版不挂载机甲快捷栏')
      const files=await page.evaluate(()=>{
        const node=document.querySelector('#qiushi-modules')
        const root=new URL(node.dataset.root,location.href)
        return Object.values(JSON.parse(node.textContent)).flatMap(m=>m.files.map(f=>new URL(f.url,root).href))
      })
      await page.keyboard.press('8')
      const prompt=at('dialog[data-workshop-panel][open]')
      await prompt.locator('[data-action=dismiss]').tap()
      await prompt.waitFor({state:'hidden'})
      assert.deepEqual(requests.filter(url=>files.includes(url)),[],id+' 不自动取扩展文件')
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
      await center(at('#life-tracker'))
      await page.keyboard.press('6')
      await at('#selfie[aria-pressed=true]').waitFor({state:'attached'})
      await page.keyboard.press('g')
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
      assert.equal(await at('#selfie').getAttribute('aria-pressed'),'true',id+' wave must stay in the portrait')
      await at('[data-gesture=wave]:visible').tap()
      assert.equal(await at('#selfie').getAttribute('aria-pressed'),'true')
      await page.keyboard.press('6')
      await at('#selfie[aria-pressed=false]').waitFor({state:'attached'})
      await page.keyboard.press('o')
      await page.keyboard.press('Shift+r')
      await page.keyboard.press('9')
      await at('[data-campus-life]').waitFor()
      await at('[data-spot=pin]').tap()
      await at('#life-tracker').tap()
      await at('[data-spot=recall]').tap()
      await at('[data-campus-life]').waitFor({state:'hidden'})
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
      const vehicles=['bike','scooter','board']
      for(const kind of vehicles){
        await page.keyboard.press('b')
        const picks=at('[data-borrow]')
        await picks.first().waitFor()
        assert.deepEqual(await picks.evaluateAll(items=>items.map(b=>b.dataset.borrow)),vehicles)
        console.log('Borrow',id,kind)
        await at('[data-borrow='+kind+']').tap()
        await riding.waitFor({timeout:12000})
        await check()
        await center(at('.drive-rear'))
        await page.keyboard.press('c')
        await view(1)
        await at('[data-hud-action=perspective]').tap()
        await view(0)
        await mount.tap()
        await riding.waitFor({state:'hidden'})
      }
      await center(at('#boost'))
      await center(at('#paper:visible, #actions [data-key=KeyQ]:visible').first())
      await page.keyboard.press('x')
      await at('#boost.charged').waitFor({state:'attached'})
      await page.keyboard.press('q')
      console.log('PASS',id,target)
    }
    assert.deepEqual(errors,[])
  } catch(e){
    console.error(errors,await at('#toast').allTextContents(),await at('#hud').innerText().catch(()=>''));throw e
  }finally{await page.close()}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const {base,browser,close}=await startSession(readAreas().home)
  try{await testCampusControls({browser,hosted:base},process.argv.slice(2))}
  finally{await close()}
}
