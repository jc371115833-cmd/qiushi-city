// Count the submitted geometry by scene branch, separately from GPU timing.
import {startSession} from '../live.mjs'
const {browser,base,close}=await startSession()
try{
  const page=await browser.newPage({viewport:{width:1344,height:756}})
  page.on('pageerror',e=>console.error(e.stack))
  await page.goto(base+'areas/yuquan/tests/scenery.html')
  await page.waitForFunction(()=>!!window.city,null,{timeout:75000})
  const report=await page.evaluate(()=>{
    const city=window.city
    const groups=new Map(Object.entries(city.profileRoots).map(([name,node])=>[node,name]))
    const counts=new Map()
    const register=(obj,parent)=>{
      const name=groups.get(obj)??parent
      if(obj.geometry){
        const old=obj.onBeforeRender
        obj.onBeforeRender=function(...args){
          old.apply(this,args)
          let id=name
          if(name==='blocks'&&obj.material===city.s.plain&&obj.geometry.boundingSphere?.radius>135)id='shells'
          let row=counts.get(id)
          if(!row){row=[0,0];counts.set(id,row)}
          row[0]++
          const g=this.geometry,num=Math.min(g.drawRange.count,g.index?.count??g.attributes.position.count)
          row[1]+=num*(obj.isInstancedMesh?obj.count:1)/3
        }
      }
      for(const child of obj.children)register(child,name)
    }
    register(city.scene,'rest')
    const stats=[]
    for(const pose of [[0,2,19,0,3,0],[62,2,70,62,2,20],[2,2,-278,0,4,-465],[286,1.7,-166,210,4,-176],[706,2,-408,711,2,-216],[433,163,-317,162,0,-219]]){
      counts.clear()
      const r=window.show(...pose)
      stats.push([pose.slice(0,3),[r.count,Math.round(r.tri/1000)],Object.fromEntries([...counts].sort((a,b)=>b[1][1]-a[1][1]).map(([n,[d,t]])=>[n,d+'/'+Math.round(t/1000)]))])
    }
    return stats
  })
  for(const [p,sum,data] of report)console.log(p.join(','),sum.join('/'),Object.entries(data).map(([k,v])=>k+'='+v).join(' '))
}finally{await close()}
