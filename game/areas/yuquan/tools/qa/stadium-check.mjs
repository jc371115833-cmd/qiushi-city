import {selectCases} from '../../../../tools/browser-suites.mjs'
import assert from 'node:assert/strict'
import {holdForward,live,startSession} from '../live.mjs'

const screens=selectCases([[1440,850,1],[390,844,-1],[844,390,1]])
const {browser,url,close}=await startSession()
try{
  for(const [width,height,side] of screens){
    const touch=width<1000
    const {page,tap,key,snap,finish,enter}=await live(browser,{width,height,touch,url})
    const interact=()=>touch?tap('interact'):key('e')
    await enter()
    await page.evaluate(async sign=>{
      const {g,rig,events,panel}=client
      const {neutral}=await import('/areas/yuquan/src/state.ts')
      const {heading,dist,clamp}=await import('/areas/yuquan/src/math.ts')
      const {abovePad}=await import('/areas/yuquan/src/world/grades.ts')
      const {standPoint,terrace,upper}=await import('/areas/yuquan/src/world/sports/stadium.ts')
      const point=(u,d)=>{
        const [x,z]=standPoint(u*sign,d)
        return {x,z}
      }
      window.level=()=>abovePad(g.p)
      window.stairs=()=>{
        const start=point(22,51),yaw=heading(start,point(14.51,51))
        if(!g.travel(start,yaw))throw Error('cannot reach the bottom of the stand')
        events();rig.snap(yaw,.11)
      }
      window.onPlatform=()=>level()>terrace-.07
      window.standTop=upper
      // Follow the narrow upper aisle with normal foot physics. A teleport
      // here would land on the service road underneath the seats.
      window.aisle=()=>{
        for(const [u,d] of [[14.51,51],[14.51,57.106],[7,57.106]]){
          const dest=point(u,d)
          for(let i=0;i<340;i++){
            const r=dist(g.p,dest)
            if(r<.066){g.p.vx=0;g.p.vz=0;break}
            if(i===339)throw Error('blocked '+JSON.stringify({u,d,r}))
            g.tick(1/60,{...neutral(heading(g.p,dest)),forward:clamp(r*2,.21,1)})
          }
        }
        events()
      }
      panel.action('viewPlace.8');panel.action('travel');events()
    },side)
    await page.waitForFunction(()=>client.g.place===8)
    await snap('fieldArrival'+width)
    await page.evaluate(()=>stairs())
    await snap('fieldStairs'+width)
    const release=await holdForward(page,touch)
    try{await page.waitForFunction(()=>onPlatform())}finally{await release()}
    await page.evaluate(()=>aisle())
    await page.waitForFunction(()=>client.g.action()?.label==='坐下看比赛')
    assert.ok(await page.evaluate(()=>Math.abs(level()-standTop)<.08))
    await interact()
    await page.waitForFunction(()=>client.g.p.action==='bench')
    await snap('fieldAudience'+width,600)
    await interact()
    await page.waitForFunction(()=>client.g.p.action==='none')
    assert.ok(await page.evaluate(()=>{
      const {p,world}=client.g
      return level()>2&&!world.hit(p.x,p.z,.32,p.y)
    }))
    console.log(width,'stadium stairs, upper aisle, seat and same-level exit passed')
    await finish()
  }
}finally{await close()}
