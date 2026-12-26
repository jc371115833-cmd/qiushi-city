import {startBrowser,live} from './live.mjs'
import {strict as assert} from 'node:assert'
import {createServer} from 'vite'

const server=await createServer({server:{host:'127.0.0.1',port:5373,hmr:false},logLevel:'error'})
await server.listen()
const browser=await startBrowser()
try{
  for(const [width,height,touch] of [[1440,850,false],[390,844,true]]){
    const {page,key,snap,tap,finish}=await live(browser,{url:server.resolvedUrls.local[0]+'?inspect',width,height,touch})
    const hit=async q=>touch?page.locator(q).tap():page.locator(q).click()
    const q=page.locator('#find-query')
    await tap('start')
    await tap('map')
    await snap('findMap'+width)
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
    for(const [query,i] of [['毛像',27],['校医院',58],['古茗',69],['菜鸟',71]]){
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
}finally{await browser.close();await server.close()}
