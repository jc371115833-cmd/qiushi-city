import {selectCases} from '../../../../tools/browser-suites.mjs'
import {strict as assert} from 'node:assert'
import {startSession,live} from '../live.mjs'

const screens=selectCases([[1440,850,false],[844,390,true],[390,844,true],[568,320,true]])
const {browser,url,close}=await startSession()
try{
  for(const [width,height,touch] of screens){
    const {page,key,snap,tap,state,finish,enter}=await live(browser,{url,width,height,touch})
    await enter()
    const take=(tag,delay=356)=>snap('spring'+width+tag,delay)
    const press=(k,id)=>touch?tap(id):key(k)
    await page.evaluate(()=>{
      const {g,panel,events}=client
      g.hour=13.75
      g.options.weather='rain'
      panel.action('viewPlace.150');panel.action('travel');events()
    })
    await page.waitForFunction(()=>client.g.action()?.kind==='springPhoto')
    await take('Road')
    await press('e','interact')
    await page.waitForFunction(()=>client.rig.portrait&&client.city.petals.mesh.count>0)
    const before=await state()
    await take('Pose')
    assert.equal(await page.evaluate(()=>client.rig.framed()),38)
    await press('e','springPose')
    await page.waitForFunction(()=>client.rig.portrait.pose.mode==='petal')
    await press('r','springWind')
    await take('Catch',1420)
    await press('t','springLight')
    await take('Late')
    await press('t','springLight')
    await take('Night')
    await press('t','springLight')
    await press('r','springWind')
    await press('Space','snap')
    await page.waitForFunction(()=>client.photo.album&&document.querySelector('#album img')?.naturalWidth)
    assert.equal(await page.evaluate(()=>client.g.hour),before.h)
    await take('Card')
    const saved=page.waitForEvent('download')
    await tap('savePicture')
    const item=await saved
    assert.match(item.suggestedFilename(),/樱花坡.+明信片\.jpg$/)
    await item.saveAs('artifacts/spring'+width+'Print.jpg')
    await tap('retake')
    await tap('avatar')
    await take('Clear')
    await tap('springPose')
    assert.equal(await page.evaluate(()=>client.rig.hidden),false)
    await tap('springPose')
    await take('Cheer')
    await tap('snap')
    await page.waitForFunction(()=>client.photo.album)
    await press('Escape','photoBack')
    await page.waitForFunction(()=>client.mode()==='game'&&!client.rig.portrait&&!client.city.petals.mesh.visible)
    assert.deepEqual(await page.evaluate(()=>{
      const {g,rig}=client
      return [g.options.weather,g.journal.photos.filter(id=>id===38).length,g.p.ride?.kind,rig.photo]
    }),['rain',1,undefined,false])
    await press('p','photo')
    await page.waitForFunction(()=>client.mode()==='camera')
    await take('Normal')
    assert.deepEqual(await page.evaluate(()=>[client.rig.framed(),document.querySelector('#spring-tools').hidden]),[38,true])
    await tap('photoBack')
    await page.waitForFunction(()=>client.mode()==='game')
    console.log(width,before.perf,await state())
    await finish()
  }
}finally{await close()}
