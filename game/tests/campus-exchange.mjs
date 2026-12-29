import assert from 'node:assert/strict'
import {chooseArea} from '../tools/live.mjs'

// Play on the packaged site, using real navigation links and one origin.
// Leaving while a stamp or clock is pending must not reset another area.
export async function testExchangeTrip({browser,hosted,origin,analytics,collected,waitForEvents}){
  const start=collected.length
  const events=(match,count=1)=>waitForEvents(match,count,start)
  const page=await browser.newPage({viewport:{width:1280,height:760}})
  page.setDefaultTimeout(100000)
  const errors=[]
  const stored=key=>page.evaluate(k=>localStorage.getItem(k),key)
  const click=selector=>page.locator(selector).click()
  const key=name=>page.keyboard.press(name)
  const passport='yiwu.adventure.1',book='zhijiang.journal.1'
  const action=id=>click('#adventureBoard [data-act="'+id+'"]')
  async function checkShortPicker(id){
    const previous=page.viewportSize()
    try{
      await click('[data-switch-area]')
      const picker=page.locator('[data-area-picker][open]')
      await picker.waitFor()
      for(const [width,height] of [[568,320],[844,390],[390,844]]){
        await page.setViewportSize({width,height})
        const clipped=await picker.evaluate(dialog=>{
          const box=dialog.getBoundingClientRect()
          return Array.from(dialog.querySelectorAll('a,button')).filter(item=>{
            const r=item.getBoundingClientRect()
            return !r.width||!r.height||r.top<Math.max(0,box.top)||r.bottom>Math.min(innerHeight,box.bottom)||
              r.left<Math.max(0,box.left)||r.right>Math.min(innerWidth,box.right)
          }).map(item=>item.textContent)
        })
        assert.deepEqual(clipped,[],id+' 切换菜单 '+width+'×'+height)
      }
      await picker.locator('button').click()
      await picker.waitFor({state:'hidden'})
    }finally{await page.setViewportSize(previous)}
  }
  const visit=async id=>{
    await chooseArea(page,id)
    await page.waitForURL(hosted+id+'/index.html')
    await page.waitForFunction(id=>window.booted&&document.documentElement.dataset.area===id,id)
    await page.locator('[data-switch-area]').waitFor()
  }
  const menu=page.locator('dialog[data-world-menu][open]')
  const profile=async()=>JSON.parse(await stored('qiushi.profile.2'))
  const closeMenu=async()=>{
    await key('Escape')
    await menu.waitFor({state:'detached'})
  }
  async function plan(area,anchor,fromMap=false){
    if(fromMap){await key('m');await click('#worldTravel')}
    else await key('y')
    const card=menu.locator('[data-world-area="'+area+'"]')
    await card.locator('[data-world-anchor="'+anchor+'"]').click()
    await menu.locator('[data-world-depart]').waitFor()
  }
  async function go(area,anchor,name,fromMap=false){
    const href=await page.locator('[data-boot] [data-destination="'+area+'"]').evaluate(a=>a.href)
    await plan(area,anchor,fromMap)
    const url=new URL(href)
    url.searchParams.set('travel',area)
    url.searchParams.set('anchor',anchor)
    await Promise.all([
      page.waitForRequest(req=>req.isNavigationRequest()&&req.url()===url.href),
      menu.locator('[data-world-depart]').click(),
    ])
    await page.waitForFunction(id=>window.booted&&document.documentElement.dataset.area===id,area)
    await page.waitForURL(href,{waitUntil:'commit'})
    assert.equal(await page.locator('dialog[data-world-menu][open],#start[open],#title:visible').count(),0)
    if(area==='yuquan')await page.locator('#hud').waitFor()
    else await page.locator(area==='zhijiang'?'#location':'#place').filter({hasText:name}).waitFor()
    const p=await profile()
    assert.deepEqual([p.look,p.face,p.clock,p.autoTime,p.weather],['maple-red','muqing',18,false,'rain'])
    assert(p.journey.visited.includes(area))
    assert.deepEqual(errors,[])
  }
  try{
    await page.addInitScript(()=>window.addEventListener('campus-ready',()=>{window.booted=true},{once:true}))
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{
      if(m.type()==='error'&&/Shader Error|VALIDATE_STATUS|INVALID_FRAMEBUFFER/.test(m.text()))errors.push(m.text())
    })
    page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
    await page.route(/^https?:/,route=>{
      const url=route.request().url()
      if(url.startsWith(hosted)||analytics&&url===origin+'/_qiushi')return route.continue()
      errors.push('unexpected request '+url)
      return route.abort()
    })
    await page.goto(hosted+'xixi/index.html',{waitUntil:'domcontentloaded'})
    await page.locator('#start[open]').waitFor()
    await visit('yiwu')
    const statsID=await stored('qiushi.stats.id')
    await click('#chooseLanguage')
    await page.locator('#begin span').filter({hasText:'Start at'}).waitFor()
    if(analytics)await page.locator('[data-stats]').filter({hasText:'Analytics · On'}).waitFor()
    assert.equal(await stored('qiushi.stats.id'),statsID)
    await checkShortPicker('yiwu · English')
    await visit('zhijiang')
    await checkShortPicker('zhijiang')
    assert.equal(await stored(book),null)
    assert.equal(await stored('qiushi.profile.2'),null)
    await page.locator('#spawn').selectOption('main')
    await click('#begin')
    await page.locator('#location').filter({hasText:'慎思堂'}).waitFor()
    if(analytics)await events(e=>e.area==='zhijiang'&&e.event==='place'&&e.place===2)
    await key('k')
    await click('[data-world-look="6"]')
    await click('[data-world-face="3"]')
    await click('[data-world-wear]')
    await closeMenu()
    await key('t')
    for(const name of ['黄昏','阵雨'])await menu.getByRole('button',{name,exact:true}).click()
    await closeMenu()
    await key('o');await key('j');await click('#start');await click('#jumpTo')
    await key('e')
    for(let i=0;i<4;i++)await click('#hourDown')
    await click('#minUp');await click('#check')
    await page.locator('#quest.guiding').filter({hasText:'图书馆'}).waitFor()
    await key('j');await click('#ascent')
    await plan('yiwu','hall')
    await menu.getByRole('button',{name:'放弃并出发'}).waitFor()
    await menu.getByRole('button',{name:'取消',exact:true}).click()
    await closeMenu()
    await page.locator('#quest').filter({hasText:'骑上月轮山'}).waitFor()
    await key('j');await click('#stop')
    await go('yiwu','gate','Welcome Plaza',true)
    if(analytics){
      await events(e=>e.area==='yiwu'&&e.event==='place'&&e.place===0)
      const race=await events(e=>e.area==='zhijiang'&&e.job==='ascent',2)
      assert.deepEqual(race.map(e=>e.event).sort(),['job_abort','job_start'])
      assert.equal(race[0].attempt,race[1].attempt)
      assert.equal(race[0].visitor,race[1].visitor)
    }
    const journal=await stored(book)
    assert.equal(JSON.parse(journal).next,1)
    assert.ok(JSON.parse(journal).bookmark)
    await key('j');await action('start')
    await page.locator('#missionHub.tracking[lang="en"]').waitFor()
    await key('j');await action('jump')
    for(const id of [0,2,4])await click('[data-site="'+id+'"]')
    await action('journal')
    await page.locator('.stamps .collected').first().waitFor()
    await action('stop')
    const stamps=await stored(passport)
    assert.ok(JSON.parse(stamps).best[0]>0)
    assert.equal(JSON.parse(stamps).language,'en')
    assert.equal(await stored(book),journal)
    await key('Escape')
    await click('.qs-pause [data-act="world.journal"]')
    await menu.locator('.qw-book').filter({hasText:'Passport 1 / 3'}).waitFor()
    assert.doesNotMatch(await menu.innerText(),/[\u3400-\u9fff]/)
    await closeMenu()
    await go('zhijiang','clock','钟楼')
    assert.equal(await page.locator('#spawn').inputValue(),'main')
    assert.equal(JSON.parse(await stored(book)).next,1)
    await key('j');await click('#jumpTo')
    await page.locator('#location').filter({hasText:'图书馆'}).waitFor()
    await key('r')
    await page.locator('#location').filter({hasText:'慎思堂'}).waitFor()
    assert.equal(await stored(passport),stamps)
    await go('zhoushan','dock','皮划艇码头')
    const returned=await stored(book)
    await go('xixi','light','世纪之光')
    await go('huajiachi','garden','植物园')
    await go('yuquan','gate')
    await go('yiwu','library','Library')
    if(analytics)await events(e=>e.area==='yiwu'&&e.event==='place'&&e.place===2)
    await key('j')
    await page.locator('#adventureBoard[open][lang="en"]').waitFor()
    assert.equal(await page.locator('.stamps .collected').count(),1)
    await click('#adventureBoard .close')
    await key('Escape')
    await click('.qs-pause [data-act="world.journal"]')
    await menu.locator('.qw-body').filter({hasText:'All six campuses'}).waitFor()
    assert.equal(await stored(book),returned)
    assert.equal(await stored(passport),stamps)
    assert.deepEqual(errors,[])
    if(analytics){
      const reports=collected.slice(start).filter(e=>e.area==='zhijiang'||e.area==='yiwu')
      const keys=new Set(['visitor','page','event','area','play','seconds','seq','place','job','attempt'])
      assert.ok(reports.every(e=>Object.keys(e).every(key=>keys.has(key))))
      assert.ok(reports.every(e=>e.area!=='yiwu'||!e.job),'义乌护照仅保存在本地')
      console.log('Analytics OK: Zhijiang ride attempt, Yiwu landmarks and private journal fields')
    }
    console.log('Six-campus trip passed. Preserved shared outfit, weather, Zhijiang bookmark, clock progress, Yiwu language and stamp.')
  }finally{
    await page.close()
  }
}
