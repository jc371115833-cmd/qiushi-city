import {startSession,live} from '../live.mjs'
import {strict as assert} from 'node:assert'

const {browser,url,close}=await startSession()
try{
  for(const [width,height,touch] of [[1440,850,false],[390,844,true]]){
    const {page,key,snap,tap,finish,enter}=await live(browser,{url,width,height,touch})
    const hit=async q=>touch?page.locator(q).tap():page.locator(q).click()
    const q=page.locator('#find-query')
    await enter()
    await tap('map')
    await snap('findMap'+width)
    const rect=await page.locator('#big-map').boundingBox()
    const points=[.42,.58].map((ratio,id)=>({x:rect.x+rect.width*ratio,y:rect.y+rect.height*.47,id:id+1}))
    assert.ok(await page.evaluate(pts=>pts.every(p=>document.elementFromPoint(p.x,p.y)?.id==='big-map'),points))
    if(touch){
      const cdp=await page.context().newCDPSession(page)
      try{
        const dispatch=(type,touchPoints=[])=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
        await dispatch('touchStart',points)
        await dispatch('touchEnd')
        assert.equal(await page.evaluate(()=>!client.map.select),true)
        const zoom=await page.evaluate(()=>client.map.zoom)
        await dispatch('touchStart',points)
        await dispatch('touchMove',points.map(p=>({...p,x:p.x+(p.id===1?-18:18)})))
        await page.waitForFunction(before=>client.map.zoom>before,zoom)
        await dispatch('touchCancel')
        await dispatch('touchStart',[points[0]])
        await dispatch('touchCancel')
      }finally{await cdp.detach()}
    }else{
      await page.mouse.move(points[0].x,points[0].y)
      await page.mouse.down()
      await key('Escape')
      await key('m')
      await page.mouse.up()
    }
    assert.equal(await page.evaluate(()=>client.map.full&&!client.map.select),true,'interrupted gestures cannot pick a destination')
    if(touch)await hit('#find-open')
    else{
      await key('/')
      await page.keyboard.type('maoxiang')
      assert.equal(await q.inputValue(),'maoxiang')
      await key('Escape')
      assert.equal(await q.inputValue(),'')
      await key('ArrowDown')
      assert.equal(await q.getAttribute('aria-activedescendant'),'place-58')
    }
    await snap('finder'+width)
    for(const [w,h] of touch?[[390,844],[844,390],[320,568],[390,844]]:[[1440,850],[980,610],[1440,850]]){
      await page.setViewportSize({width:w,height:h})
      await hit('[data-kind="校门"]')
      assert.equal(await page.locator('#find-rows button').count(),7)
      await snap('findGates'+w)
      const {max,client,rows}=await page.locator('#find-area').evaluate(n=>({max:n.scrollWidth,client:n.clientWidth,rows:n.lastElementChild.clientHeight}))
      assert.ok(max<=client&&rows>88,w+' wide '+[max,client,rows])
    }
    await hit('#place-22')
    assert.equal(await page.evaluate(()=>client.map.select.index),22)
    await snap('findPlace'+width)
    await tap('route')
    assert.equal(await page.evaluate(()=>client.g.waypoint.label),'小桥门')
    await tap('map')
    await hit('#find-open')
    for(const [query,i] of [['毛像',27],['校医院',58],['古茗',69],['杯中玉泉',12],['自由游泳',37],['我就在楼下',52],['双泉 北池',29],['菜鸟',71]]){
      await q.fill(query)
      assert.equal(await q.getAttribute('aria-activedescendant'),'place-'+i)
      if(touch)await hit('#place-'+i)
      else await key('Enter')
      assert.equal(await page.evaluate(()=>client.map.select.index),i)
      if(i!==71)await hit('#find-open')
    }
    await tap('travel')
    await snap('findArrival'+width,700)
    assert.equal(await page.evaluate(()=>client.mode()),'game')
    await finish()
  }
  console.log('Finder OK')
}finally{await close()}
