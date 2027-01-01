import assert from 'node:assert/strict'
import {startSession,live} from '../live.mjs'
const {browser,url,close}=await startSession()
// One new touch profile. Keep the same live HUD through every rotation.
try{
 const {page,finish,enter,snap}=await live(browser,{url,touch:true,width:390,height:844})
 await enter()
 await page.waitForFunction(()=>client.mode()==='game')
 page.setDefaultTimeout(9000)
 const size=async(width,height)=>{
  await page.setViewportSize({width,height})
  await page.waitForFunction(([width,height])=>document.querySelector('#app').clientWidth===width&&document.querySelector('#app').clientHeight===height,[width,height])
 }
 const report=async name=>{
  await page.waitForTimeout(220)
  const overlaps=await page.evaluate(()=>{
    const bad=[],nodes=[]
    for(const s of ['#task','#life-tracker','.top-readout','.hud-tools>.tools:not(#touch-bar)','#touch-bar','#messages>div','#combo','#locality>div','.lane-card','.lane-card em','#countdown b','#countdown small','#paperRally','#prompt .prompt-card','#context button','#drive .gauge','#stick','#lower-left','#social','#boost','#paper','#actions button']){
      for(const el of document.querySelectorAll(s)){
        const r=el.getBoundingClientRect()
        if(!el.checkVisibility({opacityProperty:true,visibilityProperty:true})||r.height<1||r.width<1)continue
        if(r.left<-.5||r.right>innerWidth+.5||r.top<-.5||r.bottom>innerHeight+.5)bad.push('edge '+s)
        for(const [k,b] of nodes){
          if(k===s)continue
          if(Math.min(r.right,b.right)-Math.max(r.left,b.left)>1&&Math.min(r.bottom,b.bottom)-Math.max(r.top,b.top)>1)bad.push(k+' + '+s)
        }
        nodes.push([s,r])
      }
    }
    for(const el of document.querySelectorAll('#hud button:not(:disabled)')){
      if(!el.checkVisibility({opacityProperty:true,visibilityProperty:true}))continue
      const b=el.getBoundingClientRect()
      if(b.height<1||b.width<1)continue
      const at=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)
      if(!el.contains(at))bad.push('hit '+(el.id||el.dataset.key)+' <- '+at?.id)
    }
    return bad
  })
  assert.deepEqual(overlaps,[],name)
  if(process.env.HUD_SHOTS)await snap('hud-'+name,0)
 }
 await report('open390')
 // Stand in front of the same classmate as the shared rally smoke test.
 await page.evaluate(()=>{client.g.travel({x:3.3,z:14.4},0,true);client.events()})
 await page.waitForTimeout(180)
 await page.locator('[data-gesture=wave]:visible').tap()
 await page.locator('#paperRally[data-phase=invite]:visible').waitFor()
 await report('rally390')
 const pass=()=>page.locator('#paperRally').tap()
 await pass()
 for(let score=0;score<3;score++){
  await page.locator('#paperRally[data-phase=ready]:visible').waitFor()
  await pass()
 }
 await page.locator('#paperRally[data-phase=result][data-success=true]:visible').waitFor()
 await report('rallyResult390')
 await size(667,375)
 await report('rallyResult667')
 // Present the two short-lived notices on the same frame.
 await page.evaluate(()=>{const {g,events}=client;g.summon('board');Object.assign(g,{chain:2,combo:66,comboTTL:3.6,trick:'飞跃 5 米'});events()})
 await page.locator('#combo b').waitFor()
 await report('jump667')
 await size(844,390)
 await report('jump844')
 await size(568,320)
 await report('jump568')
 await page.evaluate(async()=>{
  const {g,events,rig}=client
  g.start('downhill',{pages:17,centiseconds:4757});events()
  const {Driver}=await import('/areas/yuquan/tests/driver.ts')
  const driver=new Driver(g),tick=g.tick.bind(g)
  g.tick=()=>{}
  window.rideTo=(d)=>{
    let i=0
    while(g.active&&g.active.descent.d<d&&++i<4500){tick(1/60,driver.pilot());if(g.events.length)events();rig.update(1/60)}
  }
 })
 await report('down568')
 await page.evaluate(()=>rideTo(126))
 await page.locator('#hud.ollie .lane-card.now').waitFor()
 await report('jumpPage568')
 await size(390,844)
 await report('jumpPage390')
 await size(320,568)
 await report('jumpPage320')
 await size(844,390)
 await report('jumpPage844')
 await finish()
}finally{await close()}
