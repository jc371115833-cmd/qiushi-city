import {strict as assert} from 'node:assert'
import {startSession,live} from '../live.mjs'

const {browser,url,close}=await startSession()
try{
  const {page,tap,snap,finish}=await live(browser,{url,touch:true,width:390,height:844,scale:2})
  const menu=page.locator('#title [data-act=start]')
  const back=async()=>{await tap('pause');await tap('leave');await tap('exit');await menu.waitFor()}
  const layout=async(width,height,rotated)=>{
    await page.waitForFunction(([w,h,turn])=>{
      const root=document.getElementById('viewport'),app=document.getElementById('app')
      const r=app.getBoundingClientRect()
      return root.classList.contains('rotated')===turn&&app.clientWidth===w&&app.clientHeight===h&&
        Math.abs(client.city.camera.aspect-w/h)<.001&&Math.abs(r.width-innerWidth)<1&&Math.abs(r.height-innerHeight)<1&&Math.abs(r.x)<1&&Math.abs(r.y)<1
    },[width,height,rotated])
  }
  assert.match(await menu.innerText(),/横屏进入校园/)
  await snap('phoneEntry')
  // Exercise both denied requests and a successful native lock. The latter
  // is paired with a real viewport change so no CSS double rotation is hidden.
  await page.evaluate(()=>{
    window.requests=[]
    window.allowNative=false
    let full=false
    Object.defineProperty(document,'fullscreenElement',{configurable:true,get:()=>full?document.documentElement:null})
    document.documentElement.requestFullscreen=async()=>{
      requests.push('full')
      if(!allowNative)throw Error('not supported')
      full=true
    }
    document.exitFullscreen=async()=>{requests.push('exit');full=false}
    screen.orientation.lock=async mode=>{
      requests.push(mode)
      if(!allowNative)throw Error('orientation unavailable')
    }
    screen.orientation.unlock=()=>requests.push('unlock')
  })
  await tap('start')
  await layout(844,390,true)
  assert.deepEqual(await page.evaluate(()=>requests),['full','landscape'])
  await snap('phoneRotated')
  const stick=await page.locator('#stick').boundingBox()
  assert.ok(stick&&stick.x<90&&stick.y<120)
  const session=await page.context().newCDPSession(page)
  const send=(type,touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints})
  const x=stick.x+stick.width/2,y=stick.y+stick.height/2
  const from=await page.evaluate(()=>client.g.p.z)
  await send('touchStart',[{x,y,id:1}])
  await send('touchMove',[{x:x+61,y,id:1}])
  await page.waitForFunction(z=>client.g.p.z<z-1.8,from)
  await send('touchEnd',[])
  const yaw=await page.evaluate(()=>client.rig.yaw)
  await send('touchStart',[{x:185,y:546,id:2}])
  await send('touchMove',[{x:185,y:620,id:2}])
  // A down/move/up in one instant is treated as a fling by Chromium and
  // consumes the next tap. Let the simulated thumb settle before lifting.
  await page.waitForTimeout(145)
  await send('touchEnd',[])
  assert.ok(Math.abs(await page.evaluate(()=>client.rig.yaw)-yaw)>.18)
  await session.detach()
  await snap('phoneAfterTurn',320)
  await tap('map')
  await page.locator('#atlas').waitFor()
  const target=await page.evaluate(()=>{
    const m=client.map,rect=document.getElementById('big-map').getBoundingClientRect()
    const select=m.pick.bind(m)
    m.pick=p=>{window.picked={...p};select(p)}
    const x=m.width*.58,y=m.height*.68
    return {x:rect.right-y,y:rect.top+x,worldX:m.center.x+(x-m.width*.5)/m.size,worldZ:m.center.z+(y-m.centerY)/m.size,k:m.size}
  })
  await page.touchscreen.tap(Math.round(target.x),Math.round(target.y))
  const picked=await page.evaluate(()=>window.picked)
  assert.ok(picked&&Math.abs(picked.x-target.worldX)*target.k<1.1&&Math.abs(picked.z-target.worldZ)*target.k<1.1,JSON.stringify({target,picked}))
  await snap('phonePin')
  await tap('back')
  await tap('photo')
  await page.locator('#photo').waitFor()
  await snap('phoneLens')
  await tap('photoBack')
  await page.setViewportSize({width:844,height:390})
  await layout(844,390,false)
  await page.setViewportSize({width:390,height:844})
  await layout(844,390,true)
  await back()
  await layout(390,844,false)
  await tap('portrait')
  await layout(390,844,false)
  assert.deepEqual(await page.evaluate(()=>requests),['full','landscape'])
  await back()
  await page.evaluate(()=>{requests.length=0;window.allowNative=true})
  await tap('start')
  await page.setViewportSize({width:844,height:390})
  await layout(844,390,false)
  await snap('phoneNative')
  await back()
  assert.deepEqual(await page.evaluate(()=>requests),['full','landscape','unlock','exit'])
  await finish()
  console.log('Mobile default, rejected lock, stick, camera pan, exact map pick, rotation, opt-in portrait and native cleanup passed')
}finally{await close()}
