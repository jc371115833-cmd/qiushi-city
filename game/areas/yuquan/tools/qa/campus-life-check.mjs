import assert from 'node:assert/strict'
import {selectCases} from '../../../../tools/browser-suites.mjs'
import {startSession,live} from '../live.mjs'

const screens=selectCases([[1280,800],[568,320],[844,390],[390,844]])
const world='dialog[data-world-menu][open]'

async function shortcuts({page,key,tap}){
  const life=page.locator('[data-campus-life]')
  const story=()=>page.locator('[data-campus-story]').click()
  await key('9');await life.waitFor()
  await key('9');await life.waitFor({state:'hidden'})
  await tap('pause')
  await page.locator('.qs-pause [data-act="world.journal"]').waitFor()
  await key('Numpad9');await life.waitFor()
  await key('Escape')
  await key('y')
  await page.locator(world+' [data-world-tab=travel][aria-pressed=true]').waitFor()
  await key('Escape')

  // Model an existing diary without replaying the full entrance suite.
  await page.evaluate(()=>{client.g.journal.life.best=1})
  await key('k')
  await page.locator('#q-avatar[open]').waitFor()
  await page.locator('#q-name').fill('晚樱')
  await page.locator('#q-save').click()
  await page.locator('#q-avatar').waitFor({state:'hidden'})
  await page.locator('.qs-pause').waitFor()
  await key('Escape')
  await key('9');await story();await tap('life.diary')
  assert.equal(await page.locator('#life-heading').innerText(),'晚樱的校园日记')
  await key('Escape')

  await page.locator('#clock').click()
  await page.locator(world+' [data-preference=controls]').click()
  await page.locator(world).getByRole('button',{name:'原分校键位',exact:true}).click()
  await page.waitForFunction(()=>client.profile.state.keys==='legacy')
  await key('Escape')
  await key('9');await story();await tap('life.letter')
  await key('9');await story()
  if(await page.locator('[data-act="life.visit"]').isVisible())await tap('life.visit')
  else await key('Escape')
  await page.waitForFunction(()=>!!client.life.action)
  await key('e')
  await page.locator('#life [data-act="life.answer.0"]').waitFor()
  assert.equal(await page.evaluate(()=>!!client.g.p.ride),false,'旧键位下 E 应优先与故事人物交谈')
  await tap('life.list');await tap('life.free')
}

async function library({page,tap,key,snap},width,touch){
  // Enter through the real doorway and let normal collision resolve each step.
  await page.evaluate(async()=>{
    const {g,events}=client
    const {PLACES}=await import('/areas/yuquan/src/world/places.ts')
    const {neutral}=await import('/areas/yuquan/src/state.ts')
    const gate=PLACES[4]
    if(!g.travel(gate,gate.yaw))throw Error('未能前往图书馆')
    for(let i=0;i<540&&!g.books.express;i++)g.tick(1/60,{...neutral(gate.yaw),forward:1})
    for(let i=0;i<30;i++)g.tick(1/60,neutral(gate.yaw))
    events()
    if(!g.books.express||g.books.level!==1)throw Error('未从正门进入图书馆一楼')
  })
  await page.locator('#library-lift').waitFor()
  await snap('campus-life-'+width)
  const hits=await page.evaluate(()=>{
    const buttons=['#library-lift','#life-tracker','#mini-hit'].map(s=>document.querySelector(s))
    const rects=buttons.map(b=>b.getBoundingClientRect())
    return buttons.filter((button,i)=>{
      const r=rects[i]
      const top=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)
      return !button.contains(top)||r.left<0||r.top<0||r.bottom>innerHeight+1||r.right>innerWidth+1||
        rects.some((q,j)=>i!==j&&q.left<r.right&&q.right>r.left&&q.top<r.bottom&&q.bottom>r.top)
    }).map(b=>b.id)
  })
  assert.deepEqual(hits,[],width+' 像素下的雷达和校园生活、电梯按钮不应重叠或失去点击')
  if(touch){
    await tap('life');await page.locator('[data-campus-story]').tap();await page.locator('#life').waitFor()
    await tap('life.close');await tap('bookFloors')
  }else{
    assert.equal(await page.locator('#library-lift').getAttribute('aria-keyshortcuts'),'B')
    await key('b')
  }
  await page.locator('.lib-lift [data-act="bookLift.1"]:disabled').waitFor()
  let target=4
  if(touch)await tap('bookLift.4')
  else{
    await key('ArrowUp')
    const floor=await page.locator('.lib-lift button:focus').getAttribute('aria-keyshortcuts')
    await key('Enter')
    await page.waitForFunction(n=>!client.panel.current&&client.g.books.level===n,Number(floor))
    if(Number(floor)===target)target=5
    await key('b');await key(String(target))
  }
  await page.waitForFunction(n=>!client.panel.current&&client.g.books.level===n,target)
}

const {browser,url,close}=await startSession()
try{
  for(const [width,height] of screens){
    const touch=width<1000
    const run=await live(browser,{url,width,height,touch})
    try{
      await run.enter()
      await run.page.locator('#life-tracker').waitFor()
      if(!touch)await shortcuts(run)
      await library(run,width,touch)
      console.log('校园生活和图书馆',width,height,'通过')
    }finally{await run.finish()}
  }
}finally{await close()}
