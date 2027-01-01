import {startSession,live,mapleJacket} from '../live.mjs'
import {strict as assert} from 'node:assert'
const {browser,url,close}=await startSession()
try{
  for(const [width,height] of [[1440,850],[390,844],[844,390]]){
    const touch=width<1000
    const {page,key,snap,tap,state,finish,enter}=await live(browser,{width,height,touch,url})
    await enter()
    const cycle=()=>touch?tap('perspective'):key('c')
    const set=async kind=>{
      await page.evaluate(async k=>{
        const {g,rig,events}=client
        const {PLACES}=await import('/areas/yuquan/src/world/places.ts')
        // Keep the test drive on the vehicle under inspection. A cone hit
        // during the previous drive can otherwise trigger a forced respawn.
        g.clearHeat()
        g.friendly=true
        const a=PLACES[58]
        g.travel({x:25.57,z:-191},0,true)
        g.summon(k,true)
        g.showMapTarget(a.x,a.z,a.name)
        events();rig.snap(0,.154)
      },kind)
    }
    const seated=async k=>{
      await page.waitForFunction(k=>client.rig.seated&&client.actors.cab?.active?.root.name===k,k)
      const info=await page.evaluate(()=>{
        const {g,actors,city}=client,cab=actors.cab,root=cab.active.root
        const parts=root.getObjectsByProperty('name','液晶屏')
        const pt=parts.map(mesh=>mesh.getWorldPosition(city.camera.position.clone()).project(city.camera).toArray())
        const canvas=cab.dials?.gauge.canvas
        let bright=0
        if(canvas){
          const data=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data
          for(let i=0;i<data.length;i+=4)if(data[i+1]>210)bright++
        }
        return {pt,bright,ride:g.p.ride.kind,glass:cab.glass.some(m=>m.visible),hands:root.getObjectsByProperty('name','左手').length,visible:root.visible,verts:actors.hero.body.geometry.index.count}
      })
      assert.equal(info.ride,k)
      assert.ok(info.visible&&!info.glass&&info.verts>100)
      if(k==='board'){assert.equal(info.hands,0);return}
      assert.equal(info.hands,1)
      assert.ok(info.pt.length&&info.bright>1500)
      const [x,y,z]=info.pt[0]
      assert.ok(Math.abs(x)<.32&&Math.abs(y)<.98&&z<1,JSON.stringify(info))
    }
    await set('scooter')
    await cycle();await seated('scooter')
    await page.waitForFunction(()=>client.actors.cab.rear.frames>=2)
    await snap('saddle'+width)
    if(!touch){
      await page.keyboard.down('w')
      await page.waitForFunction(()=>client.g.currentSpeed>9)
      await snap('cabRide')
      await page.keyboard.down('d')
      await page.waitForFunction(()=>client.g.p.lean>.105)
      await snap('cabCurve',35)
      await page.keyboard.up('d');await page.keyboard.up('w')
      await page.keyboard.down('x')
      await page.waitForFunction(()=>!client.rig.seated&&!client.actors.cab.active)
      await page.keyboard.up('x')
      await seated('scooter')
      await page.keyboard.down('Space')
      await page.waitForFunction(()=>client.actors.cab.dials.braking)
      await page.keyboard.up('Space')
    }
    for(const k of touch?['coupe']:['bike','van','shuttle','patrol','board','coupe']){
      await set(k);await seated(k)
      await snap('driver'+k+width)
    }
    if(touch)await tap('photo')
    else await key('p')
    await page.waitForFunction(()=>!client.rig.seated&&client.rig.photo&&!client.actors.cab.active)
    assert.equal(await page.evaluate(()=>client.city.scene.getObjectsByProperty('name','液晶屏').length),0)
    if(touch)await tap('photoBack')
    else await key('Escape')
    await seated('coupe')
    if(!touch){
      await mapleJacket(page)
      await page.waitForFunction(()=>client.city.avatar.look===6)
      await seated('coupe')
      await page.evaluate(()=>{client.g.hour=20.26;client.g.options.weather='rain'})
      await page.waitForFunction(()=>client.actors.cab.live.glass.unit.visible)
      const blade=()=>page.evaluate(()=>client.actors.cab.active.root.getObjectByName('wiper').rotation.z)
      const angle=await blade()
      await snap('cabStorm',1300)
      await page.waitForFunction(a=>Math.abs(client.actors.cab.active.root.getObjectByName('wiper').rotation.z-a)>.32,angle)
      await page.evaluate(()=>{client.g.hour=9.4})
      await snap('cabRain',820)
      await page.evaluate(()=>{client.g.options.weather='sun'})
      await page.waitForFunction(()=>!client.actors.cab.live.glass.unit.visible)
      assert.ok(Math.abs(await blade())<.1)
    }
    await cycle()
    await page.waitForFunction(()=>!client.rig.seated&&!client.actors.cab.active)
    assert.equal(await page.evaluate(()=>client.g.cameraMode),0)
    await key('3')
    assert.equal(await page.evaluate(()=>client.g.cameraMode),1)
    await cycle()
    assert.equal(await page.evaluate(()=>client.g.cameraMode),0)
    assert.ok(await page.evaluate(()=>client.actors.hero.body.geometry.name.startsWith('Student')))
    if(touch)await page.locator('#actions [data-key=KeyF]').tap()
    else await key('f')
    assert.equal((await state()).current,undefined)
    console.log({width,mirrors:await page.evaluate(()=>client.actors.cab.rear.frames),perf:(await state()).perf})
    await finish()
  }
}finally{await close()}
