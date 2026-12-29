import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { startSession } from '../../../../tools/live.mjs'

const capture = process.env.YIWU_CAPTURE === '1'
const tours = [
  { id:'hall', name:'Amani', pick:'Jambo!', side:'你好', finish:'Wave together', thanks:'Asante' },
  { id:'library', name:'Dilnoza', pick:'Tashkent 14:00', side:'Yiwu 17:00', finish:'Set both clocks', thanks:'Rahmat' },
  { id:'tower', name:'Mali', pick:'Gold scales', side:'Blue fins', finish:'Let out the line', thanks:'ขอบคุณ' },
]

// The only travel is the visible meeting invitation. Use real movement and
// the native action prompt for both stops, without access to the game client.
async function walk(page, touch, direction, until) {
  const reached = () => page.locator('#action:visible').filter({hasText:until}).waitFor({timeout:65000})
  if (!touch) {
    await page.keyboard.down(direction)
    try { await reached() } finally { await page.keyboard.up(direction) }
    return
  }
  const input = await page.context().newCDPSession(page)
  const send = (type,touchPoints)=>input.send('Input.dispatchTouchEvent',{type,touchPoints})
  const box = await page.locator('#joystick').boundingBox()
  const x = box.x+box.width/2, y = box.y+box.height/2
  try {
    await send('touchStart',[{x,y}])
    await send('touchMove',[direction==='w' ? {x,y:y-39} : {x:x+(direction==='d'?39:-39),y}])
    await reached()
  } finally {
    await send('touchEnd',[])
    await input.detach()
  }
}

async function check(browser,url,width,height,touch) {
  const page = await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch})
  page.setDefaultTimeout(90000)
  const errors = []
  page.on('pageerror',e=>errors.push(e.stack || e.message))
  const click = s => touch ? page.locator(s).tap() : page.locator(s).click()
  const press = k => page.keyboard.press(k)
  const action = name=>click('#adventureBoard [data-act="'+name+'"]')
  const passport = ()=>touch ? click('#missionHub') : press('j')
  const respond = ()=>touch ? click('#action') : press('e')
  const slot = key=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)
  const saved = ()=>slot('yiwu.walks.1')
  const route = id=>'#adventureBoard [data-route="'+id+'"]'
  const cue = caption=>page.locator('#hostPin.companion:visible').filter({hasText:caption}).waitFor()
  const shot = async name=>{
    if (capture) await page.screenshot({path:'artifacts/yiwu/walks-'+width+'-'+name+'.png'})
  }
  const fits = async selector=>{
    const node = page.locator(selector)
    await node.waitFor()
    assert.ok(await node.evaluate(el=>{
      const b=el.getBoundingClientRect()
      return b.width>0 && b.left>=0 && b.right<=innerWidth+1 && b.top>=0 && b.bottom<=innerHeight+1 &&
        el.scrollWidth<=el.clientWidth+1 && el.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2))
    }),'控件可见且未被遮挡 '+selector)
  }
  const entered = async ()=>{
    await page.locator('#start[open]').waitFor()
    if(touch && width<height) await page.locator('#wide').uncheck()
    await click('#begin')
    await page.locator('#hud:not([inert])').waitFor()
  }
  try {
    if(touch) await page.addInitScript(()=>{
      Object.defineProperty(window,'localStorage',{get(){throw new DOMException('Blocked','SecurityError')}})
    })
    await page.goto(url,{waitUntil:'domcontentloaded'})
    await entered()
    // Public welcome path and guided passport remain available together.
    await respond()
    if (!touch) {
      await action('start')
      await page.locator('#missionHub.tracking').waitFor()
      await passport()
    }
    await action('walks')
    assert.equal(await page.locator('.walkCard').count(),3)
    await shot('menu-zh')
    await action('language')
    assert.equal(await page.locator('#adventureTitle').textContent(),'Campus walks')
    assert.ok(await page.locator('.companionPage').evaluate(el=>el.scrollWidth<=el.clientWidth+1))
    await shot('menu-en')
    const before = !touch && await slot('yiwu.adventure.1')
    const choices = touch ? [tours[width<height ? 1 : 2]] : tours
    for (const [i,t] of choices.entries()) {
      if (i) {
        await passport()
        await action('walks')
      }
      await click(route(t.id))
      await page.locator('#missionHub.walking em').filter({hasText:'Waiting for you'}).waitFor()
      await cue(t.name)
      await fits('#hostPin')
      await shot(t.id+'-waiting')
      if (!i) {
        if (!touch) {
          await press('2')
          await page.locator('#modes [data-mode="1"][aria-pressed="true"]').waitFor({state:'attached'})
          await shot('first-person')
          await press('1')
        }
        if (touch) await click('#hudPause')
        else await press('Escape')
        await page.locator('.qs-pause-layer[open]').waitFor()
        await click('.qs-pause [data-act=back]')
      }
      await walk(page,touch,'w','Pick '+t.pick)
      await fits('#action')
      await shot(t.id+'-left')
      await walk(page,touch,'d','Pick '+t.side)
      await shot(t.id+'-right')
      // Opening the walk sheet, switching language and closing must not
      // move the partner or silently accept either projection.
      await passport()
      await action('language')
      assert.equal(await page.locator('#adventureTitle').textContent(),'伙伴同行')
      await click(route(t.id))
      await page.locator('#action:visible').filter({hasText:'选 '}).waitFor()
      await shot(t.id+'-zh')
      await passport()
      await action('language')
      await click(route(t.id))
      await page.locator('#action:visible').filter({hasText:'Pick '+t.side}).waitFor()
      if (!touch && !i) {
        await walk(page,false,'a','Pick '+t.pick)
        assert.equal(await saved(),null)
      }
      await respond()
      await page.locator('#missionHub.walking time').filter({hasText:'2/2'}).waitFor()
      if (!touch && !i) {
        assert.deepEqual(await saved(),{pending:{hall:0},finished:{}})
        await press('m')
        await click('#places [data-map-transfer="2"]')
        await page.locator('#missionHub:not(.walking)').waitFor()
        assert.deepEqual((await saved()).finished,{})
        await page.reload({waitUntil:'domcontentloaded'})
        await entered()
        await passport()
        await action('walks')
        assert.match(await page.locator(route(t.id)).textContent(),/Resume/)
        await click(route(t.id))
        await page.locator('#missionHub.walking time').filter({hasText:'2/2'}).waitFor()
      } else await cue(t.id==='tower' ? /arches|wait right here/ : /windows|wait right here/)
      await walk(page,touch,'w',t.finish)
      await fits('#action')
      await shot(t.id+'-stand')
      await respond()
      await cue(t.thanks)
      await page.locator('#missionHub.walking em').filter({hasText:'Lit'}).waitFor()
      await shot(t.id+'-reply')
      await page.locator('#missionHub:not(.walking)').waitFor()
      await shot(t.id+'-lit')
      if (!touch) {
        assert.equal((await saved()).finished[t.id],i ? 1 : 0)
        assert.deepEqual(await slot('yiwu.adventure.1'),before)
      }
    }
    await passport()
    await action('walks')
    assert.equal(await page.locator('.walkCard').filter({hasText:'On display'}).count(),choices.length)
    await click(route('tower'))
    await page.locator('#missionHub.walking').waitFor()
    await passport()
    await action('end-walk')
    await click('#adventureBoard .close')
    await page.locator('#missionHub:not(.walking)').waitFor()
    assert.equal(await page.locator('dialog[open]').count(),0)
    if(!touch) {
      assert.deepEqual((await saved()).finished,{hall:0,library:1,tower:1})
      assert.deepEqual(await slot('yiwu.adventure.1'),before)
      assert.ok(await page.locator('#missionHub.tracking').isVisible())
    }
    assert.deepEqual(errors,[])
    console.log('义乌伙伴同行实走通过',width,height)
  } catch(error) {
    console.error('义乌伙伴同行现场',width,height,page.url(),errors,
      await page.locator('#missionHub,#hostPin,#action,dialog[open]').allTextContents().catch(()=>null))
    await shot('failed').catch(()=>{})
    throw error
  } finally {
    await page.close()
  }
}

if(capture) await mkdir('artifacts/yiwu',{recursive:true})
const {browser,url,close} = await startSession('yiwu')
try {
  await check(browser,url,1366,820,false)
  await check(browser,url,390,844,true)
  await check(browser,url,844,390,true)
} finally {
  await close()
}
