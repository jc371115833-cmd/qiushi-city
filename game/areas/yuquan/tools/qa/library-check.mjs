import {selectCases} from '../../../../tools/browser-suites.mjs'
import {startSession,live} from '../live.mjs'
import {strict as assert} from 'node:assert'
const screens=selectCases([[1440,850,false,0],[390,844,true,1],[844,390,true,2]])
const {browser,url,close}=await startSession()
try{
 for(const [width,height,touch,id] of screens){
  const {page,key,snap,tap,state,finish,enter:enterGame}=await live(browser,{url,width,height,touch})
  const interact=()=>touch?tap('interact'):key('e')
  const cdp=await page.context().newCDPSession(page)
  const send=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
  async function panel(id){
    const node=page.locator('.library-sheet.v-'+id)
    await node.waitFor({state:'visible',timeout:4000})
    const dims=await page.locator('#panel-root').evaluate(el=>[el.clientWidth,el.scrollWidth,el.clientHeight,el.scrollHeight])
    assert.ok(dims[1]<=dims[0]+1&&dims[3]<=dims[2]+1,id+' '+dims)
    await snap('reading'+width+id,250)
  }
  async function enter(){
    await enterGame()
    if(touch)await tap('map');else await key('h')
    await tap('progress');await tap('record.place');await tap('viewPlace.4');await tap('travel')
    await snap('reading'+width+'gate',612)
    if(touch){
      const rect=await page.locator('#stick').boundingBox(),x=rect.x+rect.width/2,y=rect.y+rect.height/2
      await send('touchStart',[{x,y,id:1}]);await send('touchMove',[{x,y:y-65,id:1}])
    }else await page.keyboard.down('w')
    try{
      await page.waitForFunction(()=>client.g.books.available,undefined,{timeout:17500})
      await snap('reading'+width+'lobby',445)
      await page.waitForFunction(()=>client.g.action()?.label.includes('漂流借书卡'),undefined,{timeout:12300})
    }catch(e){console.log(await state());await snap('reading'+width+'stuck');throw e}
    if(touch)await send('touchEnd',[]);else await page.keyboard.up('w')
    await snap('reading'+width+'counter',463)
    await interact();await panel('desk')
    if(touch){await tap('bookPick.'+id);await tap('bookBegin')}else{await key('1');await key('Enter')}
    await page.waitForFunction(()=>client.g.books.active)
  }
  await enter()
  await snap('reading'+width+'start',620)
  if(touch)await tap('bookGuide');else await key('l')
  await panel('progress')
  await tap('back')
  // Cross each floor using the actual fixed-step game update, controls and
  // collision, stopping at every real UI action. No position setters.
  const walk=()=>page.evaluate(async()=>{
    const {g,rig,events}=client
    const {neutral}=await import('/areas/yuquan/src/state.ts')
    const {heading,dist}=await import('/areas/yuquan/src/math.ts')
    const {libPoint,localLibrary}=await import('/areas/yuquan/src/world/buildings/library.ts')
    const {gap}=await import('/areas/yuquan/src/navigation/roomRoute.ts')
    const {spines}=await import('/areas/yuquan/src/activities/study/margins.ts')
    const p=g.p,b=g.books
    for(let i=0;i<2200;i++){
      const a=g.action(),leg=b.leg
      if(!leg)throw Error('lost route at '+JSON.stringify(localLibrary(p)))
      if(a?.kind==='library'&&(a.ref===1||a.ref===2&&leg.via==='lift')){
        for(let n=0;n<16;n++)g.tick(1/60,neutral())
        const title=b.entry.title
        events();rig.snap(p.yaw,.127)
        return {level:b.level,page:a.ref,step:b.step,lift:b.request,id:spines(b.chapter,b.step).findIndex(v=>v.title===title)}
      }
      const at=localLibrary(p),v=leg.path.find(v=>gap(v,at)>.26)||leg.goal
      const to=libPoint(v.u,v.d)
      g.tick(1/60,{...neutral(heading(p,to)),forward:Math.min(1,dist(p,to)*1.87)})
    }
    throw Error('blocked at '+JSON.stringify(localLibrary(p))+' to '+b.target?.name)
  })
  let count=0,lifts=0,resumed=false
  while(count<5){
    const a=await walk()
    assert.equal(a.step,count)
    await page.waitForTimeout(227)
    if(a.page===2){
      assert.ok(++lifts<=5)
      await interact();await panel('lift')
      if(touch)await tap('bookLift.'+a.lift);else await key(String(a.lift))
      await page.waitForFunction(f=>client.g.books.level===f,a.lift)
      continue
    }
    await snap('reading'+width+'stop'+count,288)
    await interact()
    if(count===0)await panel('volume')
    await page.locator('.lib-spines').waitFor({state:'visible'})
    if(count===0){
      if(touch)await tap('bookTake.'+((a.id+1)%7));else await key(String((a.id+1)%7+1))
      assert.equal(await page.locator('.lib-spines button:disabled').count(),1)
    }
    if(touch)await tap('bookTake.'+a.id);else await key(String(a.id+1))
    const last=++count===5
    await panel(last?'finish':'leaf')
    if(last){
      const file=page.waitForEvent('download')
      await tap('bookPrint')
      const download=await file
      assert.match(download.suggestedFilename(),/漂流借书卡-.+\.jpg$/)
      await download.saveAs('artifacts/libraryCard'+id+'.jpg')
    }
    if(touch)await tap('back');else await key('Enter')
    if(count===1&&width===1440){
      await page.reload({waitUntil:'domcontentloaded'})
      await page.waitForFunction(()=>window.client&&document.getElementById('load').hidden||document.getElementById('load')?.className==='done',null,{timeout:60000})
      await page.locator('#load').waitFor({state:'hidden'})
      await enter()
      assert.equal(await page.evaluate(()=>client.g.books.step),1)
      resumed=true
    }
  }
  await page.waitForFunction(()=>!client.panel.current)
  const best=await page.evaluate(i=>JSON.parse(localStorage.getItem('yuquan.v1.journal')).bookBest[i],id)
  assert.ok(best>5)
  if(touch)await tap('bookGuide');else await key('l')
  await panel('guide')
  await tap('bookGo.7')
  if(touch)await tap('reset');else await key('r')
  assert.equal(await page.evaluate(()=>client.g.books.available),false)
  if(touch)await page.locator('[data-key="KeyF"]').tap();else await key('f')
  assert.ok((await state()).current)
  console.log({width,id,count,lifts,best,resumed})
  await finish()
 }
}finally{await close()}
