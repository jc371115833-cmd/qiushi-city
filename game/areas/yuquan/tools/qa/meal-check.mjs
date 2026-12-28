import {selectCases} from '../../../../tools/browser-suites.mjs'
import {strict as assert} from 'node:assert'
import {live,startSession,holdForward} from '../live.mjs'

const screens=selectCases([[1440,850],[390,844],[844,390]])
const {browser,url,close}=await startSession()
try{
  for(const [width,height] of screens){
    const touch=width<1000
    const {page,snap,finish,tap,key,state,enter}=await live(browser,{width,height,touch,url})
    const interact=()=>touch?tap('interact'):key('e')
    const reset=()=>touch?tap('reset'):key('r')
    const scene=async(name,delay=440)=>snap(name+width,delay)
    await enter()
    await page.evaluate(async()=>{
      const {g,events,rig,panel}=client
      const {neutral}=await import('/areas/yuquan/src/state.ts')
      const {dist,heading,clamp}=await import('/areas/yuquan/src/math.ts')
      const {yPos,axis,yBase}=await import('/areas/yuquan/src/world/dining/yishan.ts')
      const {ethnic,door,facing}=await import('/areas/yuquan/src/world/dining/ethnic.ts')
      const {at,angle,base,inFourth}=await import('/areas/yuquan/src/world/dining/fourth.ts')
      window.inFourthHall=()=>inFourth(g.p)
      window.inDiningBay=()=>interiorPlan(g.p)?.f===ethnic
      const {dxy,dineYaw}=await import('/areas/yuquan/src/world/dining/dining.ts')
      const {abovePad}=await import('/areas/yuquan/src/world/grades.ts')
      const {interiorPlan}=await import('/areas/yuquan/src/ui/map/indoorMap.ts')
      window.diningFloor=()=>interiorPlan(g.p)?.height
      window.diningHeight=()=>g.place===59?g.p.y-yBase:g.place===57?g.p.y-base:abovePad(g.p)
      window.visit=id=>{
        panel.action('viewPlace.'+id)
        panel.action('travel')
        events()
      }
      // Simulate walking, not teleporting up to the top landing. Real
      // keyboard or stick input then takes over at the next flight.
      window.routeTo=(points,id,turn)=>{
        const to=id===57?at:id===59?yPos:id===60?((u,d)=>ethnic.spot(door+u,-d)):dxy
        for(const [u,d] of points){
          const goal=to(u,d)
          for(let i=0;i<702;i++){
            const r=dist(g.p,goal)
            if(r<.094){g.p.vx=g.p.vz=0;break}
            if(i===701)throw new Error('Blocked at '+JSON.stringify([id,u,d,g.p.x,g.p.z,g.p.y]))
            g.tick(1/60,{...neutral(heading(g.p,goal)),forward:clamp(r*2,.22,1)})
          }
        }
        const yaw=(id===57?angle:id===59?axis:id===60?facing:dineYaw)+turn
        g.p.yaw=yaw
        events();rig.snap(yaw,.074)
      }
      g.hour=11.25
      visit(59)
    })
    const route=(id,points,turn=0)=>page.evaluate(([points,id,yaw])=>routeTo(points,id,yaw),[points,id,turn])
    const walkUntil=async(test)=>{
      const release=await holdForward(page,touch)
      try{await page.waitForFunction(test,null,{timeout:12500})}
      catch(e){console.error('walk',await state());await scene('mealStall');throw e}
      finally{await release()}
      await page.waitForTimeout(464)
    }
    const eat=async(id,label)=>{
      await page.waitForFunction(id=>client.g.place===id&&client.g.action()?.kind==='buffet',id,{timeout:4500})
      const before=await page.evaluate(()=>[client.g.hour,client.g.action().label])
      assert.match(before[1],label)
      await interact()
      await page.waitForFunction(h=>(24+client.g.hour-h)%24>.475,before[0])
      const diff=(24+await page.evaluate(()=>client.g.hour)-before[0])%24
      assert.ok(diff<.79)
    }
    await scene('mealFront',818)
    await route(59,[[0,-8.496],[10.219,-8.496],[10.219,-4.082]],Math.PI/2)
    await scene('mealBikes')
    assert.ok(await page.evaluate(()=>diningHeight()<.35))
    await route(59,[[14.672,-4.082],[16.883,-4.082]])
    assert.ok(await page.evaluate(()=>diningHeight()<.36))
    await page.evaluate(()=>visit(59))
    await route(59,[[0,-2.319]])
    await scene('mealGlass',540)
    await route(59,[[0,-1.436],[7.46,-1.477]],Math.PI/2)
    await scene('mealOutside')
    await walkUntil(()=>diningHeight()>2.34)
    await route(59,[[14.434,-1.477],[14.434,-4.017]],-Math.PI/2)
    await scene('mealReturn')
    await walkUntil(()=>diningHeight()>4.77)
    await route(59,[[6.534,-4.017],[0,-3.498],[0,5.401]])
    await scene('mealHigh',582)
    assert.equal(await page.evaluate(()=>diningFloor()),4.86)
    await route(59,[[0,21.41],[5.903,21.41],[6.004,23.196]])
    await scene('mealSpice')
    await eat(59,/小乐惠/)
    await route(59,[[6,21.362],[18.32,21.36],[18.32,32.16]],.728)
    await scene('mealUpperWindow')
    assert.equal(await page.evaluate(()=>diningFloor()),4.86)
    await route(59,[[18.32,21.36],[26.831,21.36]])
    await scene('mealSide')
    await route(59,[[26.83,28.852],[25.092,28.852],[25.092,21.401],[1.987,21.401],[1.987,23.326]])
    assert.equal(await page.evaluate(()=>diningFloor()),0)
    await scene('mealSalad')
    await eat(59,/轻食/)
    await route(59,[[1.994,21.389],[-22.16,21.389],[-22.16,31.451]],-.581)
    await scene('mealLowerWindow')
    assert.equal(await page.evaluate(()=>diningFloor()),0)
    await reset()
    await page.waitForFunction(()=>!diningFloor()&&client.g.p.x<488)
    await page.evaluate(()=>visit(12))
    await scene('mealSecond',800)
    await walkUntil(()=>client.g.action()?.kind==='lunch')
    await scene('mealWestern')
    await route(12,[[24.794,10.61],[10.182,10.61]])
    await page.waitForFunction(()=>client.g.shop===8)
    await interact()
    await page.getByRole('heading',{name:'生活空间'}).waitFor()
    await scene('mealCafe')
    await tap('shopPick.1');await tap('shopTake')
    assert.equal(await page.evaluate(()=>client.g.brew),4)
    await route(12,[[31.554,10.61],[31.554,15.536]],Math.PI/2)
    await walkUntil(()=>diningHeight()>4.783)
    await route(12,[[44.921,15.536],[44.921,8.966]],-Math.PI/2)
    await scene('mealTimber',606)
    assert.equal(await page.evaluate(()=>diningFloor()),4.84)
    await route(12,[[3.218,8.966]],-Math.PI/2)
    assert.notEqual(await page.evaluate(()=>client.g.action()?.kind),'buffet')
    await route(12,[[3.177,4.139]],-Math.PI/2)
    await scene('mealBuffet')
    await eat(12,/二楼自选餐/)
    await route(12,[[3.177,13.661]],-Math.PI/2)
    await scene('mealHot')
    await eat(12,/风味明档/)
    await reset()
    await page.waitForFunction(()=>!diningFloor()&&client.g.p.x<488)
    await page.evaluate(()=>visit(60))
    await scene('mealArches',572)
    await route(60,[[0,-2.36]])
    await walkUntil(()=>client.g.action()?.kind==='buffet')
    assert.ok(await page.evaluate(()=>inDiningBay()))
    await scene('mealEthnic')
    await eat(60,/民族餐厅/)
    await reset()
    await page.waitForFunction(()=>!inDiningBay()&&client.g.place===60)
    await page.evaluate(()=>visit(57))
    await scene('mealFourth',786)
    await route(57,[[.967,17.045],[16.182,17.045],[16.182,18.752]])
    assert.equal(await page.evaluate(()=>diningFloor()),0)
    await scene('mealLine')
    await eat(57,/大众餐/)
    await route(57,[[16.18,17.045],[2.862,17.045]])
    await scene('mealSteps')
    await walkUntil(()=>diningHeight()>2.25)
    await route(57,[[2.862,25.737],[5.131,25.737]],Math.PI)
    await scene('mealTurn')
    await walkUntil(()=>diningHeight()>4.557)
    await route(57,[[5.132,17.045],[10.872,17.045],[10.872,18.689],[19.347,18.689]])
    assert.equal(await page.evaluate(()=>diningFloor()),4.671)
    await scene('mealHotLine')
    await eat(57,/点餐/)
    await route(57,[[24.464,18.62],[24.464,14.964],[20.331,14.964]])
    await scene('mealWeigh')
    await eat(57,/自助称重/)
    await route(57,[[24.464,14.962],[24.464,17.845],[33.689,17.845],[33.689,21.542]])
    await scene('mealRound')
    assert.notEqual(await page.evaluate(()=>client.g.action()?.kind),'buffet')
    await reset()
    await page.waitForFunction(()=>!inFourthHall()&&client.g.place===57)
    await route(57,[[.972,17.036],[5.922,17.036],[5.922,11.539]],Math.PI/2)
    await scene('mealAisle')
    await route(57,[[50.514,11.54],[53.217,11.54]],Math.PI/2)
    assert.equal(await page.evaluate(()=>inFourthHall()),false)
    assert.ok(await page.evaluate(()=>[12,57,59,60].every(id=>client.g.journal.places.includes(id))))
    console.log(width,'Yishan switchbacks and rear seats, coffee, lunch, buffet, ethnic and fourth dining with indoor stairs, return ok')
    await finish()
  }
}finally{await close()}
