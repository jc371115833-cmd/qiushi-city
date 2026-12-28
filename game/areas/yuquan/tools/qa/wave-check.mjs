import {selectCases} from '../../../../tools/browser-suites.mjs'
import {startSession,live,holdForward} from '../live.mjs'
import {strict as assert} from 'node:assert'

const screens=selectCases([[1440,850,false],[390,844,true],[844,390,true]])
const {browser,url,close}=await startSession()
try{
  for(const [width,height,touch] of screens){
    const {page,key,snap,tap,state,finish,enter}=await live(browser,{url,width,height,touch})
    const name='wave'+width
    await enter()
    await page.evaluate(async()=>{
      const {g,events}=client
      const {shotView}=await import('/areas/yuquan/src/world/places.ts')
      const v=shotView(29)
      g.travel(v,v.yaw,true,v.pitch);events()
    })
    await page.waitForTimeout(391)
    if(touch)await tap('photo');else await key('p')
    await snap(name+'View',741)
    assert.equal(await page.evaluate(()=>client.rig.framed()),29)
    await page.evaluate(()=>{const {act,panel,events}=client;act('escape');panel.action('viewPlace.142');panel.action('travel');events()})
    await snap(name+'Arrive',840)
    const release=await holdForward(page,touch)
    try{
      await page.waitForFunction(()=>client.g.p.z< -408.11,null,{timeout:15106})
    }finally{await release()}
    await snap(name+'Hall',524)
    const visit=async(u,d)=>{
      await page.evaluate(async([u,d])=>{
        const {g,events}=client
        const {maths,foyer,mathDatum}=await import('/areas/yuquan/src/world/buildings/mathCentre.ts')
        g.travel(maths.spot(u,d),1.571,true,.083);g.p.y=mathDatum+foyer;events()
      },[u,d])
      await page.waitForTimeout(404)
    }
    const interact=()=>touch?tap('interact'):key('e')
    await visit(29.08,-15)
    assert.equal((await state()).primary,'mathLift')
    await interact();await snap(name+'Roof',871)
    assert.ok(+(await state()).p[1]>32)
    await interact();await page.waitForTimeout(601)
    assert.ok(+(await state()).p[1]<16)
    await visit(40.87,-9.52)
    await snap(name+'Near')
    const from=await state()
    assert.equal(from.primary,'wave')
    await interact()
    await snap(name+'Ready',592)
    assert.equal((await state()).mode,'wave')
    const shoot=()=>touch?tap('waveShoot'):page.keyboard.press('Space')
    await shoot()
    await snap(name+'Meter',578)
    await tap('wavePause')
    const paused=await page.evaluate(()=>client.g.wave.time)
    await page.waitForTimeout(216)
    assert.equal(await page.evaluate(()=>client.g.wave.time),paused)
    await shoot()
    for(let i=0;i<3;i++){
      await page.waitForFunction(n=>{const r=client.g.wave;return r.stage===n&&r.state==='playing'&&r.hits===15},i,{timeout:13035})
      await shoot()
      await snap(name+'Print'+i,316)
    }
    await page.waitForSelector('.wave-score')
    await snap(name+'Score',415)
    const record=await page.evaluate(()=>{const {g}=client,r=g.wave;return {score:r.score,best:g.journal.waveBest,frames:r.frames,plates:document.querySelectorAll('.wave-prints canvas').length}})
    console.log(width,record)
    assert.ok(record.plates===3&&record.score===record.best&&record.score>0)
    const saved=page.waitForEvent('download')
    await tap('waveSave');await (await saved).saveAs('artifacts/'+name+'Poster.jpg')
    await shoot()
    if(touch)await tap('waveLeave');else await key('Escape')
    await page.waitForTimeout(381)
    const out=await state()
    assert.equal(out.mode,'game')
    assert.deepEqual(out.p,from.p)
    assert.equal(await page.isVisible('#stick'),touch)
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('yuquan.v1.journal')).waveBest),record.score)
    await finish()
  }
}finally{await close()}
