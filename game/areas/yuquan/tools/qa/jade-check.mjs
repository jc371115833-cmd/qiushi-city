import {selectCases} from '../../../../tools/browser-suites.mjs'
import {strict as assert} from 'node:assert'
import {live,startSession} from '../live.mjs'

const screens=selectCases([[1440,850],[844,390],[390,844],[375,812],[568,320]])
const {browser,url,close}=await startSession()
try{
  for(const [width,height] of screens){
    const touch=width<1000,rotated=width===390
    const {page,snap,state,finish,tap,key,enter}=await live(browser,{width,height,touch,url})
    const button=code=>page.locator('#actions [data-key="'+code+'"]')
    const hit=code=>touch?button(code).tap():key(code==='Space'?'Space':'g')
    const interact=()=>touch?tap('interact'):key('e')
    if(rotated)await tap('start')
    else await enter()
    await page.evaluate(()=>{
      const {panel,g,events}=client
      g.hour=9.3
      panel.action('viewPlace.28')
      panel.action('travel')
      events()
    })
    await page.waitForFunction(()=>client.g.place===28)
    await tap('photo')
    await snap('jadeFrame'+width,394)
    assert.deepEqual(await page.evaluate(()=>[client.rig.framed(),client.rig.hidden]),[7,true])
    if(touch)await tap('snap')
    else await key('Space')
    await page.waitForFunction(()=>client.g.journal.photos.includes(7))
    await tap('photoBack')
    const {z,base}=await page.evaluate(async()=>{
      const {jade}=await import('/areas/yuquan/src/world/scenery/jadePond.ts')
      const {g,events}=client
      if(!g.travel({x:jade.x,z:jade.z+11.2},0))throw Error('blocked pond landing')
      g.hour=9.3
      events()
      return {z:jade.z,base:g.p.y}
    })
    await page.waitForFunction(()=>client.g.action()?.kind==='spray')
    await interact()
    await page.waitForFunction(()=>client.g.spray>0)
    await snap('jadeWish'+width,601)

    // Hold forward against the stone. The second finger jumps without
    // lifting the thumb off the stick, including a CSS-rotated stage.
    let jump,release
    if(touch){
      const cdp=await page.context().newCDPSession(page)
      const send=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
      const mid=async(locator,id)=>{
        const b=await locator.boundingBox()
        return {x:b.x+b.width/2,y:b.y+b.height/2,id}
      }
      const stick=await mid(page.locator('#stick'),1)
      await send('touchStart',[stick])
      const held={x:stick.x+(rotated?63:0),y:stick.y-(rotated?0:63),id:1}
      await send('touchMove',[held])
      jump=async()=>send('touchStart',[held,await mid(button('Space'),2)])
      release=async()=>{await send('touchEnd',[]);await cdp.detach()}
    }else{
      await page.keyboard.down('w')
      jump=()=>key('Space')
      release=()=>page.keyboard.up('w')
    }
    try{
      await page.waitForFunction(z=>client.g.p.z-z<9.66,z,{timeout:6600})
      assert.ok(await page.evaluate(z=>client.g.p.z>z+9.26,z))
      await jump()
      await page.waitForFunction(()=>client.g.canJetJump,null,{timeout:8337})
    }catch(e){console.log('approach',width,await state());throw e}
    finally{await release()}
    await snap('jadeTakeoff'+width)
    if(touch)assert.match(await button('Space').textContent(),/起飞/)
    else assert.match(await page.locator('#prompt').textContent(),/水上飞/)
    assert.equal(await page.evaluate(()=>client.g.canTakeOff),false)
    await hit('Space')
    await page.waitForFunction(y=>client.g.p.y>y+11,base,{timeout:5318})
    await snap('jadeLaunch'+width,140)
    await hit('KeyG')
    await page.waitForFunction(()=>client.g.p.gliding,null,{timeout:4130})
    await page.waitForFunction(z=>client.g.p.z<z-13,z,{timeout:4814})
    assert.ok(await page.evaluate(()=>client.g.p.gliding))
    await snap('jadeFlight'+width)
    await hit('KeyG')
    await page.waitForFunction(()=>client.g.p.grounded&&!client.g.p.gliding,null,{timeout:7400})
    const end=await state()
    assert.equal(end.mode,'game')
    console.log(width,'pond rim, wade, wish jump, open wing, land',end.p)
    for(const i of [0,1]){
      await page.evaluate(i=>{
        const {g,panel,events}=client
        g.hour=10.51
        panel.action('viewPlace.'+(29+i))
        panel.action('travel')
        events()
      },i)
      await page.waitForFunction(i=>client.g.place===29+i,i)
      await tap('photo')
      await snap('courtFrame'+i+'-'+width,315)
      assert.deepEqual(await page.evaluate(()=>[client.rig.framed(),client.rig.hidden]),[9+i,true])
      if(touch)await tap('snap')
      else await key('Space')
      await page.waitForFunction(i=>client.g.journal.photos.includes(9+i),i)
      await tap('photoBack')
      await page.evaluate(async i=>{
        const {poolSeats}=await import('/areas/yuquan/src/world/buildings/libraryPools.ts')
        const {move}=await import('/areas/yuquan/src/math.ts')
        const {g,events}=client
        const [x,z,yaw]=poolSeats[i]
        if(!g.travel(move({x,z},yaw,1.16),yaw))throw Error('bench approach')
        g.hour=i?19.7:17.1
        events()
      },i)
      await page.waitForFunction(()=>client.g.action()?.label==='坐下看双泉')
      await interact()
      await page.waitForFunction(()=>client.g.p.action==='bench')
      await snap('courtSeat'+i+'-'+width,1890)
      assert.ok(await page.evaluate(()=>client.rig.distance>2))
      await interact()
      await page.waitForFunction(()=>client.g.p.action!=='bench')
    }
    console.log(width,'library frames and both fountain seats')
    await finish()
  }
}finally{await close()}
