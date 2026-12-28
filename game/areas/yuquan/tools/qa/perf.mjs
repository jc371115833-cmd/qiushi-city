import {startSession,live} from '../live.mjs'
const {browser,url,close}=await startSession()
try{
 const {page,tap,finish}=await live(browser,{url})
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
   return [gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL??gl.RENDERER),Array.from(counts).sort((a,b)=>b[1]-a[1]).slice(0,20).map(([o,n])=>[paths.get(o),n,o.material.name||Object.entries(city.s).find(([,v])=>o.material===v)?.[0]||o.name,o.geometry.boundingSphere?.radius?.toFixed(1),o.castShadow])]
 })
 console.log(...profile)
 for(const q of (process.argv.length>2?process.argv.slice(2):['auto','rain','light','fall','court'])){
   console.log(q,await page.evaluate(async(key)=>{
     const {g,rig,city,frameRate,panel}=client
     const quality=key.endsWith('light')?'light':key.endsWith('high')?'high':'auto'
     g.options.weather=key.includes('rain')?'rain':key==='fall'?'fall':'sun'
     if(g.options.quality!==quality){g.options.quality=quality;panel.hook.configure()}
     g.options.autoTime=false
     const [x,z,yaw]=key.startsWith('basin')?[-36.24,-586.36,1.689]:key==='seven'?[59,-581,1.548]:key==='dorm8'?[462,-419,0]:key==='court'?[157,-278,.04]:key==='fall'?[-14,-288,-.06]:[1,18,0]
     const seat=key.startsWith('cab')
     g.cameraMode=seat?2:0
     if(key.startsWith('shaw')){
       const [u,d,h,theta]=key.includes('stage')?[2.85,33.13,1.462,Math.PI]:key.includes('aisle')?[-3.86,14.41,2.072,.19]:
         key.includes('steps')?[.01,-2.36,2.31,0]:key.includes('edge')?[-20.36,-21.82,.02,.42]:[.03,-19.4,.01,-.08]
       const {padY}=await import('/areas/yuquan/src/world/grades.ts')
       Object.assign(g.p,{x:-251.2+u,z:-435.1-d,y:padY(-251.2,-435.1)+h,yaw:theta})
       rig.snap(theta,d<0?-.091:.074)
     }else if(key.startsWith('lib')){
       const [u,d,h,theta]=key.includes('desk')?[-20.178,18.844,10.5,-Math.PI*.5]:key.includes('window')?[-27.02,18.808,10.5,Math.PI]:
         key.includes('stack')?[7.754,37.912,4.24,0]:key.includes('gallery')?[4.633,29,10.5,-.28]:[0,20.456,4.24,0]
       const {padY}=await import('/areas/yuquan/src/world/grades.ts')
       Object.assign(g.p,{x:2+u,z:-504-d,y:padY(2,-504)+h,yaw:theta})
       rig.snap(theta,.067)
     }else if(seat||key==='follow'){
       g.travel({x:25.6,z:-191},0,true);g.summon(key.includes('bike')?'bike':'coupe',true)
       rig.snap(0)
     }else{g.travel({x,z},yaw);rig.snap(yaw)}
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
     return {hz:+(110000/(prev-t)).toFixed(1),median:+data[55].toFixed(1),p95:+data[104].toFixed(1),contact:city.light.active,...frameRate()}
   },q))
 }
 await finish()
}finally{await close()}
