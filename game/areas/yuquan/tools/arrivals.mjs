import {startSession,live} from './live.mjs'
import {strict as assert} from 'node:assert'
const {browser,url,close}=await startSession(),args=process.argv.slice(2)
try{
  const {page,key,snap,tap,finish}=await live(browser,{url,width:1240,height:734})
  await tap('start')
  const {labels,night}=await page.evaluate(async()=>{
    const {PLACES,PHOTOS}=await import('/areas/yuquan/src/world/places.ts')
    return {labels:PLACES.map(p=>p.name),night:PHOTOS.map(p=>!!p.night)}
  })
  const places=labels.length,pictures=night.length
  for(const arg of args){
    const picture=/^shot(0|[1-9]\d*)$/.exec(arg)
    const valid=arg==='all'||arg==='album'||(/^(0|[1-9]\d*)$/.test(arg)&&Number(arg)<places)||
      (picture&&Number(picture[1])<pictures)
    assert.ok(valid,'无效的地点或机位 '+arg)
  }
  await page.waitForTimeout(430)
  const focus=async(i,photo=false)=>{
    await page.evaluate(({i,photo,afterDark})=>{
      const {g,panel,events}=client
      if(photo)g.hour=afterDark?20.36:9.43
      panel.action((photo?'viewPhoto.':'viewPlace.')+i)
      panel.action('travel')
      events()
    },{i,photo,afterDark:night[i]})
    // Wait for the travel fade to finish even on a busy GPU.
    await page.evaluate(async()=>{
      await Promise.all(document.getElementById('fade').getAnimations().map(a=>a.finished))
      await new Promise(requestAnimationFrame)
    })
  }
  const errors=[]
  for(let i=0;i<places;i++){
    if(args.length&&!args.includes('all')&&!args.includes(String(i)))continue
    await focus(i)
    const [pos,hit]=await page.evaluate(()=>{
      const {g}=client,{p}=g
      return [g.place,g.world.hit(p.x,p.z,.42,p.y)?.tag]
    })
    if(i!==pos||hit)errors.push({i,label:labels[i],pos,hit})
    if((i+1)%25===0||i+1===places)console.log('place',i,labels[i])
    await snap('arrive'+i,44)
  }
  if(!args.length||args.includes('album')||args.some(a=>/^shot\d+$/.test(a)))for(let i=0;i<pictures;i++){
    if(args.length&&!args.includes('album')&&!args.includes('shot'+i))continue
    await focus(i,true);await key('p')
    await snap('frame'+i,305)
    const state=await page.evaluate(()=>[client.rig.framed(),client.rig.yaw,client.g.hour,client.g.p.x,client.g.p.z])
    if(i!==state[0])errors.push({expectedPicture:i,got:state})
    console.log('photo',i,state)
    await key('Escape')
  }
  await finish()
  console.log('map totals',places,'photos',pictures,'selection',args.join(' ')||'all','issues',errors)
  assert.deepEqual(errors,[])
}finally{await close()}
