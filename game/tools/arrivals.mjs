import {startBrowser,live} from './live.mjs'
import {strict as assert} from 'node:assert'
import {createServer} from 'vite'
const server=await createServer({server:{host:'127.0.0.1',hmr:false,port:5316},logLevel:'error'})
await server.listen()
const browser=await startBrowser(),args=process.argv.slice(2)
try{
  const {page,key,snap,tap,finish}=await live(browser,{url:server.resolvedUrls.local[0]+'?inspect',width:1240,height:734})
  await tap('start')
  const {places,pictures}=await page.evaluate(async()=>{
    const {PLACES,PHOTOS}=await import('/src/places.ts')
    return {places:PLACES.length,pictures:PHOTOS.length}
  })
  await page.waitForTimeout(430)
  const focus=async(i,photo=false)=>{
    await page.evaluate(({i,photo})=>{
      const {g,panel,events}=client
      if(photo)g.hour=i===5?20.36:9.43
      panel.action((photo?'viewPhoto.':'viewPlace.')+i)
      panel.action('travel')
      events()
    },{i,photo})
  }
  const errors=[]
  for(let i=0;i<places;i++){
    if(args.length&&!args.includes('all')&&!args.includes(String(i)))continue
    await focus(i)
    await page.waitForTimeout(785)
    const [label,pos,hit]=await page.evaluate(async i=>{
      const {PLACES}=await import('/src/places.ts'),{g}=client
      return [PLACES[i].name,g.place,g.world.hit(g.p.x,g.p.z,.42)?.tag]
    },i)
    if(i!==pos||hit)errors.push({i,label,pos,hit})
    await snap('arrive'+i,44)
  }
  if(!args.length||args.includes('album')||args.some(a=>/^shot\d+$/.test(a)))for(let i=0;i<pictures;i++){
    if(args.length&&!args.includes('album')&&!args.includes('shot'+i))continue
    await focus(i,true);await page.waitForTimeout(460);await key('p')
    await snap('frame'+i,305)
    const state=await page.evaluate(()=>[client.rig.framed(),client.rig.yaw,client.g.hour,client.g.p.x,client.g.p.z])
    if(i!==state[0])errors.push({expectedPicture:i,got:state})
    console.log('photo',i,state)
    await key('Escape')
  }
  await finish()
  console.log('map totals',places,'photos',pictures,'selection',args.join(' ')||'all','issues',errors)
  if(!args.includes('audit'))assert.deepEqual(errors,[])
}finally{await browser.close();await server.close()}
