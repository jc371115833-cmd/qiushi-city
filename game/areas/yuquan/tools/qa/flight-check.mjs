import {selectCases} from '../../../../tools/browser-suites.mjs'
import {strict as assert} from 'node:assert'
import {startSession,live,holdForward} from '../live.mjs'

const screens=selectCases([[1440,850,false],[844,390,true],[390,844,true],[568,320,true]])
const {browser,url,close}=await startSession()
try{
  for(const [width,height,touch] of screens){
    const {page,key,tap,snap,state,finish,enter}=await live(browser,{url,width,height,touch})
    const take=(tag,ms=257)=>snap('fly'+width+tag,ms)
    const press=(k,id)=>touch?tap(id):key(k)
    await enter()
    await page.evaluate(()=>{
      const {g,panel,events}=client
      g.hour=7.28
      g.options.weather='rain'
      panel.action('viewPlace.65')
      panel.action('travel');events()
    })
    await page.waitForFunction(()=>client.g.action()?.kind==='aerial')
    await take('Lab')
    const home=await state()
    await press('e','interact')
    await take('Lift',219)
    const hover=async i=>page.waitForFunction(i=>client.g.aerial?.framed()===i,i,{timeout:34000})
    await hover(0)
    await take('Air')
    const shoot=async()=>{
      await press('Space','airShot')
      await page.waitForFunction(()=>client.flight.reviewing&&document.querySelector('#air-album img')?.naturalWidth>30)
    }
    await shoot()
    await take('Shot')
    const download=async (act,name)=>{
      const saved=page.waitForEvent('download')
      await tap(act)
      const d=await saved
      assert.match(d.suggestedFilename(),/云上玉泉-.+\.jpg/)
      await d.saveAs('artifacts/fly'+width+name+'.jpg')
    }
    await download('airDownload','First')
    await tap('airNext')
    await page.waitForFunction(()=>client.g.aerial.guided)
    await take('Hop')
    await hover(1)
    await take('Books')
    await press('c','airView')
    await take('Chase')
    await press('t','airLight')
    await press('3','airGo.2')
    const release=await holdForward(page,touch)
    try{await page.waitForFunction(()=>!client.g.aerial.guided&&client.g.aerial.speed>4)}finally{await release()}
    await press('c','airView')
    await take('Pilot')
    await press('2','airGo.1')
    await hover(1)
    const end=width===1440||width===844?5:1
    for(let i=1;i<=end;i++){
      await hover(i)
      await take('Stop'+i)
      await shoot()
      if(i===end)break
      await press('Enter','airNext')
      await page.waitForFunction(()=>client.g.aerial.guided)
      if(touch)await page.evaluate(()=>{
        const f=client.g.aerial
        for(let j=0;j<520&&f.guided;j++)f.step(.1,{x:0,forward:0,lift:0,fast:false})
      })
    }
    await take('Done')
    if(end===5){
      await download('airSheet','Sheet')
      await download('airClean','Clean')
    }
    await tap('airContinue')
    const ids=await page.evaluate(()=>client.g.journal.aerial)
    assert.deepEqual(ids,Array.from({length:end+1},(_,j)=>j))
    if(touch)await tap('airExit')
    else{
      await key('r')
      await page.waitForFunction(()=>client.g.aerial?.landing,null,{timeout:28000})
      await take('Land',521)
    }
    await page.waitForFunction(()=>client.mode()==='game')
    await take('Return')
    const back=await state()
    assert.deepEqual(back.p,home.p)
    assert.equal(await page.evaluate(()=>client.g.options.weather),'rain')
    assert.equal(await page.evaluate(()=>document.querySelector('#stick').parentElement.id),'touch')
    if(touch)await page.locator('#hud #stick').waitFor({state:'visible'})
    // This visit should still have its images even though the aircraft landed.
    await press('e','interact')
    await hover(0)
    assert.equal(await page.locator('#air-sheet').isVisible(),end===5)
    assert.equal(await page.locator('#air-count').innerText(),(end+1)+' / 6')
    await press('Escape','airExit')
    await page.waitForFunction(()=>client.mode()==='game')
    console.log(width,ids,back)
    await finish()
  }
}finally{await close()}
