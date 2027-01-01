import {selectCases} from '../../../../tools/browser-suites.mjs'
import {strict as assert} from 'node:assert'
import {live,startSession} from '../live.mjs'

const screens=selectCases([[1440,850],[844,390],[390,844]])
const {browser,url,close}=await startSession()
try{
  for(const [width,height] of screens){
    const touch=width<1000
    const {page,snap,finish,tap,key,enter}=await live(browser,{width,height,touch,url})
    const interact=()=>touch?tap('interact'):key('e')
    const scene=(tag,delay=537)=>snap('table'+tag+width,delay)
    await enter()
    await page.evaluate(async()=>{
      const {g,events,rig,panel}=client
      const {neutral}=await import('/areas/yuquan/src/state.ts')
      const {dist,heading,clamp}=await import('/areas/yuquan/src/math.ts')
      const {yPos,axis}=await import('/areas/yuquan/src/world/dining/yishan.ts')
      g.hour=11.56
      panel.action('viewPlace.59');panel.action('travel')
      window.diningWalk=(points,angle,pitch)=>{
        for(const [u,d] of points){
          const goal=yPos(u,d)
          for(let i=0;i<740;i++){
            const r=dist(g.p,goal)
            if(r<.066){g.p.vx=g.p.vz=0;break}
            if(i===739)throw new Error('Blocked at '+JSON.stringify([u,d,g.p.x,g.p.z,g.p.y]))
            g.tick(1/60,{...neutral(heading(g.p,goal)),forward:clamp(r*2,.22,1)})
          }
        }
        g.p.yaw=axis
        events();rig.snap(axis+angle,pitch)
      }
    })
    const walk=(points,angle=0,pitch=.103)=>page.evaluate(args=>diningWalk(...args),[points,angle,pitch])
    await walk([[0,3.583],[1.573,3.583],[1.573,21.345],[-2,21.345],[-2,23.171]])
    await page.waitForFunction(()=>client.g.action()?.ref===3&&client.g.action()?.kind==='buffet')
    await scene('Order')
    await interact()
    await page.waitForFunction(()=>client.g.canteen.carrying)
    await walk([[-2,21.235],[4.7,21.235]],Math.PI-.881,.152)
    await scene('Tray')
    await walk([[8.067,21.235],[8.067,20.438]])
    await page.waitForFunction(()=>client.g.action()?.label.includes('拼桌'))
    await scene('Find')
    await interact()
    await page.waitForFunction(()=>client.g.canteen.eating)
    await scene('Sit',1034)
    assert.deepEqual(await page.evaluate(()=>client.g.journal.canteen),['特色刀削面'])
    await scene('Talk',3133)
    const view=()=>touch?tap('perspective'):key('c')
    await view()
    await page.waitForFunction(()=>client.g.cameraMode===2)
    await scene('First')
    await view()
    assert.equal(await page.evaluate(()=>client.g.cameraMode),0)
    await key('3')
    assert.equal(await page.evaluate(()=>client.g.cameraMode),1)
    await key('3')
    assert.equal(await page.evaluate(()=>client.g.cameraMode),0)
    if(touch)assert.ok(await page.evaluate(()=>client.g.touch&&document.querySelector('#app').classList.contains('touch')),
      'Keyboard shortcuts must keep the touch controls in place for the next tap')
    await interact()
    await page.waitForFunction(()=>!client.g.canteen.place&&!client.g.canteen.carrying)
    await walk([[8.067,21.235],[1.573,21.235],[1.573,3.548],[0,3.548],[0,-2.51]])
    await scene('Exit')
    console.log(width,'noodles, tray, shared table, one stamp and walking exit ok')
    await finish()
  }
}finally{await close()}
