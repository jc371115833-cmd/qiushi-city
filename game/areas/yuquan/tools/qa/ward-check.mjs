import {selectCases} from '../../../../tools/browser-suites.mjs'
import {strict as assert} from 'node:assert'
import {startSession,live,holdForward} from '../live.mjs'

const screens=selectCases([[1440,850,false],[844,390,true],[390,844,true]])
const {browser,url,close}=await startSession()
try{
  for(const [width,height,touch] of screens){
    const {page,snap,state,finish,enter}=await live(browser,{url,width,height,touch})
    await enter()
    for(const [id,label] of [[151,'住院部'],[58,'门诊']]){
      const image=tag=>snap('hospital'+width+'_'+id+tag,252)
      const yaw=await page.evaluate(({id,touch})=>{
        const {g,panel,events}=client
        g.hour=touch?17.63:10.24
        g.options.weather=touch?'rain':'sun'
        panel.action('viewPlace.'+id)
        panel.action('travel')
        events()
        return g.p.yaw
      },{id,touch})
      await page.waitForFunction(id=>client.g.place===id,id)
      await image('Street')
      const gap=()=>page.evaluate(name=>{
        const door=client.city.scene.getObjectByName(name+'感应门')
        return Math.abs(door.children[1].position.x)
      },label)
      assert.ok(await gap()<.72)
      for(const exit of [false,true]){
        if(exit)await page.evaluate(a=>client.rig.snap(a+Math.PI,.117),yaw)
        await page.waitForTimeout(263)
        const release=await holdForward(page,touch)
        try{
          await page.waitForFunction(reverse=>reverse?client.g.p.z>-302.89:client.g.p.z< -300.11,exit,{timeout:16700})
          assert.ok(await gap()>1.45,'the sliding panel should retract before the visitor crosses')
          await image(exit?'Leaving':'Canopy')
          await page.waitForFunction(reverse=>reverse?client.g.p.z> -292:client.g.p.z< -306.379,exit,{timeout:13500})
        }catch(error){
          console.error({id,exit,...await state()})
          await image('Stuck')
          throw error
        }finally{await release()}
        await image(exit?'Back':'Lobby')
        if(!exit){
          assert.equal(await page.evaluate(()=>client.g.place),id)
          assert.ok(await page.evaluate(()=>client.g.p.grounded))
        }
      }
      await page.waitForTimeout(926)
      assert.ok(await gap()<.76)
      console.log(width,id,label,(await state()).p)
    }
    await finish()
  }
}finally{await close()}
