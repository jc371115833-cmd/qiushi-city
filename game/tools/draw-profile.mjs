import {createServer} from 'vite'
import {startBrowser} from './live.mjs'
const server=await createServer({server:{host:'127.0.0.1',port:5266,hmr:false},logLevel:'error'})
await server.listen()
const browser=await startBrowser()
try{
 const page=await browser.newPage({viewport:{width:1440,height:850}})
 page.on('console',e=>{if(e.type()==='error')console.log(e.text())})
 await page.goto(server.resolvedUrls.local[0]+'tests/scenery.html')
 await page.waitForFunction(()=>window.city!==undefined,null,{timeout:70000})
 const perf=await page.evaluate(async()=>{
    const {scene,renderer,camera,forest,sky}=window.city
    const data=[]
    for(const q of ['normal','sky','trees','shadow','minimal','shadow','trees','sky','normal']){
      const tree=q!=='trees'&&q!=='minimal'
      const sun=q!=='shadow'&&q!=='minimal'
      renderer.shadowMap.autoUpdate=sun
      forest.root.visible=tree
      sky.orb.visible=q!=='sky'
      window.show(1.7,2.21,23.2,1.7,1.32,17.8,9.25,65,false,'auto','sun')
      const times=[]
      let t=performance.now()
      for(let i=0;i<93;i++){
        await new Promise(r=>requestAnimationFrame(r))
        const now=performance.now()
        if(i>17)times.push(now-t)
        t=now
        window.city.update(9.26+i*.001,i*.016,.016)
        renderer.render(scene,camera)
      }
      times.sort((a,b)=>a-b)
      data.push([q,+(times.reduce((a,b)=>a+b,0)/times.length).toFixed(2),+times[37].toFixed(2),+times[69].toFixed(2),renderer.info.render.triangles])
    }
    return data
 })
 console.table(perf)
}finally{await browser.close();await server.close()}
