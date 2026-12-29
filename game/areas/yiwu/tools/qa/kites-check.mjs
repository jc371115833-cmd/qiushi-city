import { clickHud, expectMouse, releaseMouse } from '../../../../tests/mouse.mjs'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { startSession } from '../../../../tools/live.mjs'

const capture = process.env.YIWU_CAPTURE === '1'
const sites = [
  { place:5, key:'bridge', walk:'w', title:'Sunrise Pier' },
  { place:17, key:'shore', walk:'w', title:'Starlight Arcade' },
  { place:4, key:'tower', walk:'d', title:'Rain Garden' },
]

async function walk(page,touch,key) {
  const arrived = () => page.locator('#action').filter({hasText:/Fly a kite|放风筝/}).waitFor({timeout:45000})
  if (!touch) {
    await page.keyboard.down(key)
    try { await arrived() } finally { await page.keyboard.up(key) }
    return
  }
  const session = await page.context().newCDPSession(page)
  const send = (type,touchPoints) => session.send('Input.dispatchTouchEvent',{type,touchPoints})
  const r = await page.locator('#joystick').boundingBox()
  const x = r.x+r.width/2, y = r.y+r.height/2
  try {
    await send('touchStart',[{x,y}])
    await send('touchMove',[key==='w' ? {x,y:y-39} : {x:x+39,y}])
    await arrived()
  } finally {
    await send('touchEnd',[])
    await session.detach()
  }
}

// Read the target and aiming crosshair on the visible control. Never edit
// the world, game state or save data to position a player or score a ring.
async function trim(page) {
  const offset = await page.locator('#kitePad').evaluate(el=>{
    const gate = el.querySelector('[data-kite-gate]').style
    const aim = el.querySelector('.kiteAim').style
    return ['left','top'].map(k=>parseFloat(gate[k])-parseFloat(aim[k]))
  })
  await Promise.all(offset.map(async (delta,i)=>{
    if (Math.abs(delta)<1.5) return
    const key = i===0 ? (delta>0?'ArrowRight':'ArrowLeft') : (delta>0?'ArrowDown':'ArrowUp')
    await page.keyboard.down(key)
    try {
      await page.waitForFunction(({k,sign})=>{
        const a = parseFloat(document.querySelector('.kiteAim').style[k])
        const b = parseFloat(document.querySelector('[data-kite-gate]').style[k])
        return (b-a)*sign<1.6
      },{k:i===0?'left':'top',sign:Math.sign(delta)},{timeout:20000})
    } finally {
      await page.keyboard.up(key)
    }
  }))
}

async function play(browser,url,width,height,touch) {
  const page = await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch})
  const errors = [], logs = []
  page.on('pageerror',e=>errors.push(e.stack || e.message))
  page.on('console',m=>{ if (m.type()==='error') logs.push(m.text()) })
  page.on('requestfailed',r=>logs.push(r.url()+' '+r.failure()?.errorText))
  page.on('response',r=>{ if (r.status()>=400) logs.push(r.url()+' '+r.status()) })
  page.setDefaultTimeout(90000)
  const click = s => touch ? page.locator(s).tap() : clickHud(page.locator(s))
  const phase = name => page.locator('#kiteFlight[data-phase="'+name+'"]:visible').waitFor()
  const photo = async name => {
    if (!capture) return
    await page.screenshot({path:'artifacts/yiwu/kites-'+width+'-'+name+'.png'})
  }
  const slot = () => page.evaluate(()=>JSON.parse(localStorage.getItem('yiwu.kites.1')))
  const passport = () => page.evaluate(()=>JSON.parse(localStorage.getItem('yiwu.adventure.1')))
  const fits = () => page.locator('#kiteFlight').evaluate(el=>
    el.scrollWidth<=el.clientWidth+1 && el.scrollHeight<=el.clientHeight+1 &&
    [...el.querySelectorAll('button')].every(b=>{
      const r = b.getBoundingClientRect()
      if (!r.width) return true
      const hit = document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)
      return b.scrollWidth<=b.clientWidth+1 && b.contains(hit)
    }))
  const ready = async () => {
    await page.waitForFunction(()=>document.documentElement.classList.contains('failed') ||
      document.documentElement.dataset.kitesBoot,undefined,{polling:200})
    assert.equal(await page.locator('html').getAttribute('data-kites-boot'),'ready')
    await page.locator('#start[open]').waitFor()
  }
  try {
    await page.addInitScript(blocked=>{
      const report = state=>{ document.documentElement.dataset.kitesBoot = state }
      window.addEventListener('campus-ready',()=>report('ready'))
      window.addEventListener('campus-load-error',e=>report(e.detail))
      window.addEventListener('error',e=>report(e.message))
      window.addEventListener('unhandledrejection',e=>report(String(e.reason)))
      if (blocked) Object.defineProperty(window,'localStorage',{get(){ throw new DOMException('blocked','SecurityError') }})
    },touch)
    await page.goto(url,{waitUntil:'domcontentloaded'})
    await ready()
    await click('#chooseLanguage')
    if (touch && width<height) await page.locator('#wide').uncheck()
    await click('#begin')
    await page.locator('#hud:not([inert])').waitFor()
    if (!touch) await releaseMouse(page)
    const before = !touch && await passport()
    for (const site of touch ? [sites[width<height ? 0 : 1]] : sites) {
      if (!touch && site.key!=='bridge') await click('#time')
      await click('#map')
      assert.equal(await page.locator('#places button.kiteStop').count(),3)
      const destination = '#places [data-row="'+(site.place-1)+'"]'
      assert.match(await page.locator(destination).getAttribute('title'),new RegExp(site.title))
      await click('#places [data-map-transfer="'+(site.place-1)+'"]')
      await page.locator('#kiteCue:not([hidden])').waitFor()
      await page.locator('#toast.show').waitFor({state:'hidden'})
      await photo(site.key+'-approach')
      await walk(page,touch,site.walk)
      await photo(site.key+'-landing')
      if (touch) await click('#action')
      else await page.keyboard.press('e')
      await phase('ready')
      assert.ok(await fits())
      assert.match(await page.locator('#kitePlace').textContent(),new RegExp(site.title))
      await photo(site.key+'-brief')
      if (touch) await click('[data-kite-play]')
      else await page.keyboard.press('e')
      await phase('flying')
      if (site.key==='bridge'||touch) {
        if (touch) await click('[data-kite-pause]')
        else await page.keyboard.press('Space')
        await phase('paused')
        const ring = await page.locator('[data-kite-gate]').getAttribute('data-ring')
        await click('[data-kite-language]')
        assert.equal(await page.locator('#kiteFlight').getAttribute('lang'),'zh')
        assert.match(await page.locator('.kiteBrief h2').textContent(),/暂停/)
        assert.ok(await fits())
        assert.equal(await page.locator('[data-kite-gate]').getAttribute('data-ring'),ring)
        if (touch) await click('[data-kite-play]')
        else await page.keyboard.press('e')
        await phase('flying')
        if (touch) await click('[data-kite-language]')
        else await page.keyboard.press('l')
        assert.equal(await page.locator('#kiteFlight').getAttribute('lang'),'en')
      }
      assert.ok(await fits())
      for (let i=1;i<=5;i++) {
        const marker = '[data-kite-gate][data-ring="'+i+'"]'
        await page.locator(marker).waitFor()
        if (touch) await click(marker)
        else await trim(page)
        if (i===2) await photo(site.key+'-flight')
      }
      await phase('finished')
      assert.ok(await fits())
      assert.match(await page.locator('.kiteBrief h2').textContent(),/[345] \/ 5 rings/)
      if (touch) assert.match(await page.locator('.kiteWarning').textContent(),/stays in this tab/)
      else assert.ok((await slot())[site.key]>=48)
      await photo(site.key+'-award')
      if (touch) await click('[data-kite-exit]')
      else await page.keyboard.press('Escape')
      await page.locator('#hud:not([inert])').waitFor()
      assert.equal(await page.locator('dialog[open]').count(),0)
      await page.locator('#action').filter({hasText:'Fly a kite'}).waitFor()
      await photo(site.key+'-return')
    }
    if (!touch) {
      const completed = await slot()
      assert.deepEqual(Object.keys(completed).sort(),['bridge','shore','tower'])
      assert.deepEqual(await passport(),before)
      await page.keyboard.press('e')
      await phase('ready')
      await page.keyboard.press('e')
      await phase('flying')
      await page.keyboard.press('y')
      assert.equal(await page.locator('dialog[open]').count(),0)
      await page.evaluate(()=>window.dispatchEvent(new Event('blur')))
      await phase('paused')
      await page.keyboard.press('Escape')
      assert.deepEqual(await slot(),completed)
      await page.reload({waitUntil:'domcontentloaded'})
      await ready()
      await click('#begin')
      await releaseMouse(page)
      await click('#map')
      assert.equal(await page.locator('#places button.kiteLit').count(),3)
      assert.ok((await page.locator('#places [data-row="4"]').getAttribute('title')).includes('Best '+completed.bridge))
      await click('#places [data-map-transfer="4"]')
      await walk(page,false,'w')
      // Enter from a locked ground camera too. The modal flight must
      // release it so pause, language and reel-in controls are reachable.
      await page.keyboard.press('Backquote')
      await expectMouse(page,true)
      await page.keyboard.press('e')
      await phase('ready')
      await expectMouse(page,false)
      assert.equal(await page.locator('.kiteBrief strong').textContent(),'Best '+completed.bridge+' / 100')
      await page.keyboard.press('Escape')
      assert.deepEqual(await slot(),completed)
      assert.deepEqual(await passport(),before)
    }
    assert.deepEqual(errors,[])
    assert.deepEqual(logs.filter(line=>/Shader Error|VALIDATE_STATUS/.test(line)),[])
    console.log('义乌湖岸风筝会实走、穿环、暂停和收线通过',width,height)
  } catch (error) {
    const state = await page.evaluate(()=>({
      status:document.querySelector('[data-boot-status]')?.textContent,
      loaded:document.documentElement.dataset.kitesBoot,
      dialogs:[...document.querySelectorAll('dialog[open]')].map(el=>el.id),
      hidden:document.hidden,
      flight:document.querySelector('#kiteFlight')?.dataset.phase,
    })).catch(()=>null)
    console.error('义乌风筝会现场',width,height,page.url(),state,errors,logs.slice(-10))
    await photo('failed').catch(()=>{})
    throw error
  } finally {
    await page.close()
  }
}

if (capture) await mkdir('artifacts/yiwu',{recursive:true})
const {browser,url,close} = await startSession('yiwu')
try {
  await play(browser,url,1366,820,false)
  await play(browser,url,390,844,true)
  await play(browser,url,844,390,true)
} finally {
  await close()
}
