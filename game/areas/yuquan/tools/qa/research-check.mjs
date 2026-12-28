import {selectCases} from '../../../../tools/browser-suites.mjs'
import {startSession,live,holdForward} from '../live.mjs'
import {strict as assert} from 'node:assert'

const screens=selectCases([[1440,850,false],[390,844,true],[844,390,true]])
const {browser,url,close}=await startSession()
try{
  for(const [width,height,touch] of screens){
    const {page,key,snap,tap,state,finish,enter}=await live(browser,{url,width,height,touch})
    await enter()
    const travel=id=>page.evaluate(id=>{
      const {g,panel,events}=client
      g.hour=10.185;panel.action(id);panel.action('travel');events()
    },id)
    await travel('viewPhoto.28')
    await page.waitForTimeout(523)
    if(touch)await tap('photo');else await key('p')
    await snap('lab'+width+'Clock',434)
    assert.equal(await page.evaluate(()=>client.rig.framed()),28)
    await tap('photoBack')
    for(const id of touch?[64,65]:[64,65,140,141,23]){
      await travel('viewPlace.'+id)
      await page.waitForTimeout(516)
      const target=await page.evaluate(async id=>{
        const {labs}=await import('/areas/yuquan/src/world/buildings/researchCourt.ts')
        const {door,top,datum}=labs[[23,64,65,140,141].indexOf(id)]
        return {door,h:top+datum,i:client.g.place}
      },id)
      assert.equal(target.i,id)
      const release=await holdForward(page,touch)
      try{
        await page.waitForFunction(({door,h})=>{
          const {x,y,z}=client.g.p
          return Math.hypot(x-door.x,z-door.z)<.746&&Math.abs(y-h)<.035
        },target,{timeout:15900})
      }catch(e){
        console.log(await state());await snap('lab'+width+'Stuck'+id);throw e
      }finally{await release()}
      await snap('lab'+width+'Door'+id)
      console.log({width,id,...await state()})
    }
    await travel('viewPlace.49')
    await page.waitForFunction(()=>client.g.place===49)
    const interact=()=>touch?tap('interact'):key('e')
    assert.equal((await state()).primary,'printRoute')
    await interact()
    assert.equal(await page.evaluate(()=>client.g.waypoint?.label),'教十一侧门')
    const {point,yaw,altitude}=await page.evaluate(async()=>{
      const {side11:e}=await import('/areas/yuquan/src/world/buildings/gateHalls.ts')
      const {heading}=await import('/areas/yuquan/src/math.ts')
      const point=e.f.spot(e.m,15.82),yaw=heading(point,e.door)
      client.g.travel(point,yaw,true);client.events();client.rig.snap(yaw,.06)
      return {point,yaw,altitude:e.datum+e.top}
    })
    await page.waitForFunction(q=>Math.abs(client.g.p.x-q.x)<.08,point)
    const walk=async(cond,value)=>{
      const release=await holdForward(page,touch)
      try{await page.waitForFunction(cond,value,{timeout:21600})}
      catch(e){console.log(await state());await snap('foyerStuck'+width);throw e}
      finally{await release()}
    }
    await walk(h=>{
      const {p}=client.g
      return p.x>67.37&&Math.abs(p.y-h)<.014
    },altitude)
    await snap('foyerIn'+width,667)
    assert.equal(await page.evaluate(()=>client.city.profileRoots.ground.parent.visible),false)
    assert.equal((await state()).primary,'print')
    await interact()
    await page.waitForFunction(()=>client.panel.current==='print')
    await snap('printRead'+width)
    if(touch)await tap('back');else await key('Escape')
    await page.waitForFunction(()=>!client.panel.current)
    await interact()
    if(touch)await tap('shuffle');else await key('Enter')
    const getPieces=()=>page.locator('canvas[data-piece]').evaluateAll(items=>items.map(e=>Number(e.dataset.piece)))
    const original=await getPieces()
    assert.equal(original.length,8)
    await tap('peek')
    assert.equal(await page.locator('.print-sheet').count(),1)
    await tap('peek')
    assert.deepEqual(await getPieces(),original)
    const press=i=>touch?tap('swap.'+i):page.keyboard.press('Digit'+(i+1))
    const fits=async()=>{
      const rect=await page.locator('#panel-root').evaluate(e=>[e.clientWidth-e.scrollWidth,e.clientHeight-e.scrollHeight])
      assert.ok(rect.every(v=>v>=-1),'print panel overflow '+rect)
    }
    await fits()
    for(let k=0;k<7;k++){
      const list=await getPieces()
      const i=list.findIndex((v,j)=>v!==j)
      assert.ok(i>=0)
      await press(i)
      if(k===2)await snap('printSwap'+width)
      await press(list[i])
    }
    await page.waitForFunction(()=>client.g.journal.printBest===7)
    await fits()
    await snap('printDone'+width)
    const [card]=await Promise.all([page.waitForEvent('download'),tap('printSave')])
    assert.ok(card.suggestedFilename().endsWith('7步.jpg'))
    await card.saveAs('artifacts/printCard'+width+'.jpg')
    await tap('back')
    await page.waitForFunction(()=>!client.panel.current)
    await page.evaluate(a=>client.rig.snap(a+Math.PI,.043),yaw)
    await page.waitForFunction(()=>client.city.profileRoots.ground.parent.visible)
    await snap('foyerOut'+width)
    await walk(x=>client.g.p.x<x,point.x+3.98)
    const range=await page.evaluate(async()=>{
      const {side11:e}=await import('/areas/yuquan/src/world/buildings/gateHalls.ts')
      const {p}=client.g
      return e.f.toLocal(p.x,p.z).d
    })
    assert.ok(range>11)
    console.log(width,'teaching 11 foyer, glass, campus visibility and exit ok')
    await finish()
  }
}finally{await close()}
