import {startSession,live,holdForward} from '../live.mjs'
import {strict as assert} from 'node:assert'

const {browser,url,close}=await startSession()
try{
  for(const [width,height,touch] of [[1440,850,false],[390,844,true],[844,390,true]]){
    if(process.argv.length>2&&!process.argv.slice(2).includes(String(width)))continue
    const {page,key,snap,tap,state,finish,enter}=await live(browser,{url,width,height,touch})
    await enter()
    const travel=id=>page.evaluate(id=>{
      const {g,panel,events}=client
      g.hour=10.185;panel.action(id);panel.action('travel');events()
    },id)
    await travel('viewPhoto.28')
    await page.waitForTimeout(523)
    if(touch)await tap('photo');else await key('p')
    await snap('lab'+width+'Clock',434)
    assert.equal(await page.evaluate(()=>client.rig.framed()),28)
    await tap('photoBack')
    for(const id of touch?[64,65]:[64,65,140,141,23]){
      await travel('viewPlace.'+id)
      await page.waitForTimeout(516)
      const target=await page.evaluate(async id=>{
        const {labs}=await import('/src/world/buildings/researchCourt.ts')
        const {door,top,datum}=labs[[23,64,65,140,141].indexOf(id)]
        return {door,h:top+datum,i:client.g.place}
      },id)
      assert.equal(target.i,id)
      const release=await holdForward(page,touch)
      try{
        await page.waitForFunction(({door,h})=>{
          const {x,y,z}=client.g.p
          return Math.hypot(x-door.x,z-door.z)<.746&&Math.abs(y-h)<.035
        },target,{timeout:15900})
      }catch(e){
        console.log(await state());await snap('lab'+width+'Stuck'+id);throw e
      }finally{await release()}
      await snap('lab'+width+'Door'+id)
      console.log({width,id,...await state()})
    }
    await finish()
  }
}finally{await close()}
