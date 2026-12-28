import {selectCases} from '../../../../tools/browser-suites.mjs'
import {startSession,live,holdForward} from '../live.mjs'
import {strict as assert} from 'node:assert'

const screens=selectCases([[1440,850],[390,844],[844,390]])
const {browser,url,close}=await startSession()
try{
  for(const [width,height] of screens){
    const touch=width<1000
    const {page,tap,snap,finish,enter}=await live(browser,{width,height,touch,url})
    await enter()
    await page.evaluate(async()=>{
      const {g,panel,events,rig}=client
      window.house=await import('/areas/yuquan/src/world/buildings/theatre.ts')
      const {hallPos,hallLocal,axis}=house
      const {neutral}=await import('/areas/yuquan/src/state.ts')
      const {heading,dist}=await import('/areas/yuquan/src/math.ts')
      // Drive the regular character controller around each turn. Do not
      // teleport to the balcony, which shares x,z with the lower seats.
      window.walk=({path,angle,pitch})=>{
        const p=g.p
        for(const [u,d] of path){
          const to=hallPos(u,d)
          for(let i=0;i<640&&dist(p,to)>.073;i++){
            g.tick(1/60,{...neutral(heading(p,to)),forward:Math.min(1,dist(p,to)*1.64)})
            if(!p.grounded)throw new Error('Unexpected fall on the way to '+[u,d])
          }
          if(dist(p,to)>.12)throw new Error('Obstruction at '+JSON.stringify(hallLocal(p))+' walking to '+[u,d])
          for(let i=0;i<19;i++)g.tick(1/60,neutral(axis+angle))
        }
        p.yaw=axis+angle;rig.snap(p.yaw,pitch)
        events()
      }
      panel.action('viewPlace.9');panel.action('travel');events()
      g.options.weather='rain'
    })
    await page.waitForFunction(()=>client.g.action()?.kind==='concert')
    const release=await holdForward(page,touch)
    try{await page.waitForFunction(()=>house.hallLocal(client.g.p).d>=24.5,null,{timeout:30000})}
    finally{await release()}
    const walk=async(path,angle=0,pitch=.046)=>{
      await page.evaluate(options=>walk(options),{path,angle,pitch})
      await page.waitForTimeout(360)
      assert.equal(await page.evaluate(()=>client.g.action()?.kind),'concert')
    }
    const visit=async(name,label)=>{
      assert.ok((await page.locator('#district').innerText()).includes(label))
      await snap('theatre'+name+width)
    }
    await walk([[0,25.74]],0,-.23)
    await visit('Foyer','门厅')
    if(touch)await tap('perspective');else await page.keyboard.press('c')
    if(touch)await tap('perspective');else await page.keyboard.press('c')
    await walk([[5.977,25.74],[5.977,35.34]])
    await visit('Aisle','池座')
    await walk([[5.977,53.077],[7.85,53.077],[7.85,56.358],[0,56.358]],Math.PI,-.1)
    await visit('Stage','舞台')
    if(touch)await tap('interact');else await page.keyboard.press('e')
    await page.waitForFunction(()=>client.mode()==='concert')
    await snap('theatreRain'+width)
    await tap('concertLeave')
    await page.waitForFunction(()=>client.mode()==='game')
    assert.ok(await page.evaluate(()=>house.onStage(client.g.p)))
    const u=-5.977,h=-14.51
    await walk([[-7.85,56.35],[-7.85,53.077],[u,53.077],[u,25.74],[-8.16,25.74]],-Math.PI/2,-.497)
    await visit('Stair','侧楼梯')
    await walk([[h,25.74],[h,33.29],[u,33.29],[u,41.464]],.284,.296)
    await visit('Gallery','楼座')
    if(touch)await tap('reset');else await page.keyboard.press('r')
    await page.waitForFunction(()=>house.hallLocal(client.g.p).d<0)
    console.log(width,'Foyer / stalls / stage / concert / gallery / outdoor return')
    await finish()
  }
}finally{await close()}
