import {selectCases} from '../../../../tools/browser-suites.mjs'
import {startSession,live,holdForward} from '../live.mjs'
import {strict as assert} from 'node:assert'
import {stat} from 'node:fs/promises'

const screens=selectCases([[1440,850],[390,844],[844,390]])
const {browser,url,close}=await startSession()
try{
  for(const [width,height] of screens){
    const touch=width<1000
    const {page,tap,snap,finish,enter}=await live(browser,{width,height,touch,url})
    await enter()
    await tap('missions')
    await tap('pickJob.cargo')
    await snap('cargoBrief'+width)
    await tap('startJob.cargo')
    await page.waitForFunction(()=>client.g.active?.countdown===0)
    await snap('cargoStart'+width,680)
    const forks=page.locator('#actions [data-key=Space]')
    const perspective=()=>touch?tap('perspective'):page.keyboard.press('c')
    const lift=()=>touch?forks.tap():page.keyboard.press('Space')
    for(let i=0;i<6;i++){
      const release=await holdForward(page,touch)
      try{
        await page.waitForFunction(i=>{
          const {g}=client,r=g.active?.cargo
          return r?.index===i&&r.ready(g.p)&&r.gap(g.p)<.18
        },i,{timeout:30000})
      }finally{await release()}
      assert.equal(await page.evaluate(()=>client.g.active.cargo.index),i)
      if(touch)assert.ok((await forks.innerText()).includes(i%2?'码放':'叉起'))
      if([0,1,5].includes(i))await snap('cargoDock'+i+'-'+width,391)
      if(!i){
        await perspective();await snap('cargoSeat'+width,528)
        assert.equal(await page.evaluate(()=>client.g.cameraMode),2)
        await perspective()
        assert.equal(await page.evaluate(()=>client.g.cameraMode),0)
        await page.keyboard.press('3');await snap('cargoHigh'+width,721)
        assert.equal(await page.evaluate(()=>client.g.cameraMode),1)
        await perspective()
        assert.equal(await page.evaluate(()=>client.g.cameraMode),0)
      }
      await lift()
      await page.waitForFunction(i=>client.g.active?.index!==i,i)
    }
    await snap('cargoDone'+width,576)
    const result=await page.evaluate(()=>client.g.journal.jobs.cargo)
    assert.ok(result?.best>10&&result.best<95)
    assert.ok(await page.evaluate(()=>!client.g.p.ride&&!client.g.lockedIn))
    const ticket=page.locator('[data-act=cargoSave]')
    assert.equal(await ticket.count(),1)
    {
      const [file]=await Promise.all([page.waitForEvent('download'),ticket.click()])
      const path='artifacts/cargoTicket'+width+'.jpg'
      await file.saveAs(path)
      assert.ok((await stat(path)).size>35000)
    }
    await tap('back')
    const t=await page.evaluate(async()=>{
      const {yardProps,yardStart}=await import('/areas/yuquan/src/activities/delivery/freight.ts')
      const {move}=await import('/areas/yuquan/src/math.ts')
      const {g}=client,b=yardProps[0]
      if(!g.travel(move(b,yardStart.yaw,-4.04),yardStart.yaw))throw Error('Yard is unreachable')
      return g.park.things.findIndex(s=>s.kind==='box'&&s.home.x===b.x&&s.home.z===b.z)
    })
    assert.ok(t>=0)
    await tap('garage')
    await page.locator('[data-local-garage]').click()
    await tap('vehicle.7')
    await snap('cargoGarage'+width)
    await tap('summon')
    await page.waitForFunction(()=>client.g.p.ride?.kind==='fork')
    const free=await holdForward(page,touch)
    try{
      await page.waitForFunction(i=>client.g.fork.near===client.g.park.things[i]&&Math.abs(client.g.p.speed)<.19,t,{timeout:7000})
    }finally{await free()}
    await lift()
    await page.waitForFunction(()=>client.g.fork.load&&client.g.fork.lift>1.56)
    await snap('cargoToss'+width)
    if(touch)await page.locator('#actions [data-key=KeyQ]').tap()
    else await page.keyboard.press('q')
    await page.waitForFunction(i=>!client.g.fork.load&&client.g.park.things[i].knocked,t)
    assert.ok(await page.evaluate(()=>JSON.parse(localStorage.getItem('yuquan.v1.journal')).jobs.cargo))
    console.log(width,result)
    await finish()
  }
}finally{
  await close()
}
