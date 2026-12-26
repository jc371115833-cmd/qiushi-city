import {createServer} from 'vite'
import {startBrowser,live} from './live.mjs'
const server=await createServer({server:{host:'127.0.0.1',port:5320,hmr:false},logLevel:'error'})
await server.listen()
const browser=await startBrowser()
try{
 const {page,tap,finish}=await live(browser,{url:server.resolvedUrls.local[0]+'?inspect'})
 await tap('start')
 const profile=await page.evaluate(async()=>{
   const {city}=client
   const gl=city.renderer.getContext()
   await new Promise(r=>requestAnimationFrame(r))
   const counts=new Map()
   const paths=new Map()
   const walk=(obj,chain)=>{
     paths.set(obj,chain)
     obj.children.forEach((o,i)=>walk(o,chain+'.'+i))
     if(!obj.geometry)return
     const old=obj.onBeforeRender
     obj.onBeforeRender=function(...args){
       old.apply(this,args)
       const g=obj.geometry
       counts.set(obj,Math.floor(Math.min(g.drawRange.count,g.index?.count||g.attributes.position?.count||0)*(obj.isInstancedMesh?obj.count:1)/3))
     }
   }
   walk(city.scene,'root')
   await new Promise(r=>requestAnimationFrame(r))
   return [gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),Array.from(counts).sort((a,b)=>b[1]-a[1]).slice(0,20).map(([o,n])=>[paths.get(o),n,o.material.name||Object.entries(city.s).find(([,v])=>o.material===v)?.[0]||o.name,o.geometry.boundingSphere?.radius?.toFixed(1),o.castShadow])]
 })
 console.log(...profile)
 for(const q of (process.argv.length>2?process.argv.slice(2):['auto','rain','light','fall','court'])){
   console.log(q,await page.evaluate(async(key)=>{
     const {g,rig,city,frameRate,panel}=client
     const quality=key.endsWith('light')?'light':key.endsWith('high')?'high':'auto'
     g.options.weather=key==='rain'?'rain':key==='fall'?'fall':'sun'
     if(g.options.quality!==quality){g.options.quality=quality;panel.hook.configure()}
     g.options.autoTime=false
     const [x,z,yaw]=key.startsWith('basin')?[-36.24,-586.36,1.689]:key==='seven'?[59,-581,1.548]:key==='dorm8'?[462,-419,0]:key==='court'?[157,-278,.04]:key==='fall'?[-14,-288,-.06]:[1,18,0]
     g.travel({x,z},yaw);rig.snap(yaw)
     const pause=()=>new Promise(r=>requestAnimationFrame(r))
     await pause()
     const data=[]
     let t=performance.now(),prev=t
     for(let i=0;i<130;i++){
       await pause()
       const now=performance.now()
       if(i===19)t=now
       if(i>=20)data.push(now-prev)
       prev=now
     }
     data.sort((a,b)=>a-b)
     return {hz:+(110000/(prev-t)).toFixed(1),median:+data[55].toFixed(1),p95:+data[104].toFixed(1),...frameRate()}
   },q))
 }
 await finish()
}finally{await browser.close();await server.close()}
