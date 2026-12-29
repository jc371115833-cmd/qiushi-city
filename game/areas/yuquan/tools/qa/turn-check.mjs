import {strict as assert} from 'node:assert'
import {startSession,live} from '../live.mjs'
import {clickHud} from '../../../../tests/mouse.mjs'
const {browser,url,close}=await startSession()
try{
  for(const [width,height] of [[1440,850],[390,844],[844,390]]){
    const touch=width<1000
    const {page,key,snap,tap,state,finish,enter}=await live(browser,{width,height,touch,url})
    await enter()
    await page.evaluate(async()=>{
      const {PLACES}=await import('/areas/yuquan/src/world/places.ts')
      const {g,rig,events}=client,t=PLACES[58]
      g.travel({x:25.6,z:-191},0,true);g.summon('bike',true)
      g.showMapTarget(t.x,t.z,t.name);events();rig.snap(0,.17)
    })
    const card=page.locator('#task.guiding')
    await card.filter({hasText:'右转'}).waitFor()
    const ready=async()=>page.waitForFunction(()=>client.fx.path.count>=6)
    await ready()
    const verify=async()=>{
      const rect=await card.evaluate(t=>{
        const b=t.getBoundingClientRect()
        return [b.left>=0&&b.top>=0&&b.right<=innerWidth&&b.bottom<=innerHeight,t.scrollWidth-t.clientWidth]
      })
      assert.ok(rect[0]&&rect[1]<2,String(rect))
    }
    await verify()
    await snap('turn'+width)
    if(!touch){
      const heights=await page.evaluate(async()=>{
        const {groundY}=await import('/areas/yuquan/src/world/relief.ts')
        const item=client.city.scene.getObjectByName('大草坪 · 两侧道路')
        let min=Infinity,max=-Infinity,count=0
        item.traverse(obj=>{
          if(!obj.isMesh)return
          const p=obj.geometry.attributes.position,ids=obj.geometry.index.array
          for(let i=0;i<ids.length;i+=3){
            const [a,b,c]=[ids[i],ids[i+1],ids[i+2]]
            const avg=f=>(f(a)+f(b)+f(c))/3
            const d=avg(j=>p.getY(j))-groundY(avg(j=>p.getX(j)),avg(j=>p.getZ(j)))
            min=Math.min(min,d);max=Math.max(max,d);count++
          }
        })
        return {min,max,count}
      })
      console.log(heights)
      assert.ok(heights.count>100&&heights.min>.039&&heights.max<.069)
    }
    assert.match(await card.innerText(),/玉泉校医院/)
    if(!touch){
      await page.keyboard.down('w')
      await page.waitForFunction(()=>client.g.p.z<-211)
      await page.keyboard.up('w')
      assert.match(await card.innerText(),/右转/)
      await snap('turnRide')
    }
    if(touch)await card.tap()
    else await clickHud(card)
    await page.locator('#map-box').waitFor()
    assert.equal((await state()).mode,'panel')
    await page.evaluate(()=>client.panel.action('viewPlace.97'))
    await page.locator('#map-box .by-foot').waitFor()
    const steps=await page.locator('#map-box').innerText()
    assert.match(steps,/骑行/)
    assert.match(steps,/步行/)
    const inFrame=()=>page.evaluate(()=>{
      const m=client.map,card=document.querySelector('#map-box')
      return [...m.preview,...m.previewWalk].every(q=>{
        const x=(q.x-m.center.x)*m.size+m.width*.5,y=(q.z-m.center.z)*m.size+m.centerY
        const r=card.getBoundingClientRect(),origin=document.querySelector('#big-map').getBoundingClientRect()
        return x>10&&x<m.width-10&&y>41&&y<m.height-8&&
          (y+origin.top<r.top-8||x+origin.left>r.right+8||x+origin.left<r.left-8)
      })
    })
    assert.ok(await inFrame())
    await tap('zoomIn');await tap('fitTrip')
    assert.ok(await inFrame())
    await snap('transfer'+width)
    await tap('route')
    assert.ok(await page.evaluate(()=>client.g.changeAtGate&&client.g.walkAfterGate.length>2))
    await page.evaluate(()=>{
      const {g,rig,events}=client
      g.travel({x:92,z:-712},.2,true);g.summon('bike',true);events();rig.snap(.2,.14)
    })
    await card.filter({hasText:'下车步行'}).waitFor()
    await verify()
    await snap('turnGate'+width)
    if(touch)await page.locator('#actions [data-key=KeyF]').tap()
    else await key('f')
    await page.waitForFunction(()=>{
      const g=client.g,end=g.route.at(-1)
      return !g.p.ride&&g.target===g.waypoint&&end&&Math.hypot(end.x-g.target.x,end.z-g.target.z)<.1
    })
    await card.filter({hasText:'秦亭山观景台',hasNotText:'下车'}).waitFor()
    assert.doesNotMatch(await card.innerText(),/下车/)
    await verify();await snap('walkGate'+width)
    console.log({width,steps,joined:await card.innerText()})
    await finish()
  }
}finally{await close()}
