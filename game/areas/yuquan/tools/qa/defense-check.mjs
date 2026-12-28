import {selectCases} from '../../../../tools/browser-suites.mjs'
import {startSession,live} from '../live.mjs'
import {strict as assert} from 'node:assert'
const screens=selectCases([[1440,850,false],[390,844,true],[844,390,true]])
const {browser,url,close}=await startSession()
try{
 for(const [width,height,touch] of screens){
  const {page,key,snap,tap,state,finish,enter}=await live(browser,{url,width,height,touch})
  const cdp=await page.context().newCDPSession(page)
  const send=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
  const down=(x,y)=>send('touchStart',[{x,y,id:7}])
  const push=(x,y)=>send('touchMove',[{x,y,id:7}])
  const lift=()=>send('touchEnd',[])
  const interact=()=>touch?tap('interact'):key('e')
  const shot=()=>touch?page.locator('#cast-plane').tap():page.keyboard.press('Space')
  const name='paper'+width
  const phase=p=>page.waitForFunction(s=>client.g.seminar.round?.phase===s,p,{timeout:6800})
  await enter()
  if(touch)await tap('map');else await key('h')
  await tap('progress');await tap('record.place');await tap('viewPlace.24');await tap('travel')
  await snap(name+'Door',413)
  if(touch){
    const a=await page.locator('#stick').boundingBox(),x=a.x+a.width/2,y=a.y+a.height/2
    await down(x,y);await push(x,y-58)
  }else await page.keyboard.down('w')
  try{
    await page.waitForFunction(()=>client.g.action()?.kind==='lecture',undefined,{timeout:13800})
    await page.waitForFunction(()=>client.g.p.z< -444,undefined,{timeout:6800})
  }catch(e){console.log(await state());await snap(name+'Stuck');throw e}
  if(touch)await lift();else await page.keyboard.up('w')
  await snap(name+'Lobby',446)
  const spot=await state()
  await interact();await phase('ready')
  await shot();await phase('fly')
  if(touch)await tap('paperLeave');else await key('Escape')
  await page.waitForFunction(()=>!client.g.seminar.round)
  assert.deepEqual((await state()).p,spot.p)
  await interact();await phase('ready')
  await snap(name+'Ready',592)
  let last=new Set()
  const keys=async(x,y)=>{
    const current=new Set()
    if(x)current.add(x>0?'d':'a')
    if(y)current.add(y>0?'w':'s')
    for(const k of last)if(!current.has(k))await page.keyboard.up(k)
    for(const k of current)if(!last.has(k))await page.keyboard.down(k)
    last=current
  }
  for(let j=0;j<5;j++){
    await phase('ready')
    if(j===4)await snap(name+'Last',360)
    const pad=touch?await page.locator('#df-stick').boundingBox():null
    await shot();await phase('fly')
    const x=pad?pad.x+pad.width/2:0,y=pad?pad.y+pad.height/2:0
    if(pad)await down(x,y)
    if(!touch&&j===1)await page.keyboard.down('Shift')
    let captured=false
    for(let n=0;n<109;n++){
      const [playing,progress,left,up,slow]=await page.evaluate(()=>{
        const r=client.g.seminar.round
        return [r.flying,r.progress,r.guidance.x,r.guidance.y,r.slowing]
      })
      if(!playing)break
      const steer=v=>Math.abs(v)<.259?0:Math.sign(v)
      if(pad)await push(x+Math.min(1,Math.max(-1,left*1.37))*pad.width*.341,y-Math.min(1,Math.max(-1,up*1.49))*pad.height*.341)
      else await keys(steer(left),steer(up))
      if(!captured&&progress>(!touch&&j===1?.132:.391)&&[0,1,4].includes(j)){
        if(!touch&&j===1)assert.ok(slow)
        captured=true
        await snap(name+'Fly'+j,0)
        if(!touch&&j===1)await page.keyboard.up('Shift')
      }
      await page.waitForTimeout(104)
    }
    if(pad)await lift();else await keys(0,0)
    await phase('land')
    if(j===0)await snap(name+'Catch',581)
    console.log(width,j,await page.evaluate(()=>[client.g.seminar.round.last,client.frameRate()]))
    await page.waitForTimeout(571)
    await shot()
  }
  await phase('end')
  await snap(name+'Grade',368)
  const grade=await page.evaluate(()=>{const {g}=client,r=g.seminar.round;return [r.score,r.delivered,g.journal.paperBest,r.paid,g.seminar.gold,g.journal.score]})
  assert.ok(grade[0]>=72&&grade[1]>=4&&grade[0]===grade[2]&&grade[3]>0&&grade[4],JSON.stringify(grade))
  const download=page.waitForEvent('download')
  await tap('paperCard')
  await (await download).saveAs('artifacts/'+name+'Report.jpg')
  await tap('paperAgain');await phase('ready')
  assert.equal(await page.evaluate(()=>client.g.seminar.round.score),0)
  await tap('paperLeave')
  if(touch)await tap('reset');else await key('r')
  assert.ok(await page.evaluate(()=>!client.g.seminar.available))
  await page.reload()
  await page.waitForFunction(()=>window.client?.g&&document.getElementById('load').className==='done',undefined,{timeout:47000})
  assert.deepEqual(await page.evaluate(()=>[client.g.journal.paperBest,client.g.journal.score,client.g.seminar.gold]),[grade[0],grade[5],true])
  console.log('paper verified',width,grade)
  await finish()
 }
}finally{await close()}
