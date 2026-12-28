import {startSession} from './live.mjs'
import {mkdir} from 'node:fs/promises'
import {views} from './views/index.mjs'

const selected=process.argv.slice(2)
const flags=['--pair','--terrain','--people','--list','--all','bench']
for(const arg of selected){
  if(!flags.includes(arg)&&!views.has(arg))throw new Error('未知机位或参数 '+arg+'，用 --list 查看机位')
}
if(selected.includes('--list')){
  console.log([...views.keys()].join(' '))
  process.exit(0)
}
const names=selected.includes('--all')?[...views.keys()]:selected.filter(k=>views.has(k))
if(!names.length&&!selected.includes('bench'))names.push('front','clockAxis','laneTiers','ysDoor','libLawn')
await mkdir('artifacts',{recursive:true})
const {browser,base,close}=await startSession()
try{
  const page=await browser.newPage({viewport:{width:1440,height:850}})
  const errors=[]
  page.on('console',m=>{
    if(m.type()==='error'||/INVALID_OPERATION|Shader Error|program not valid/.test(m.text()))errors.push(m.text().slice(0,1200))
    console.log(m.type(),m.text().slice(0,1400))
  })
  page.on('pageerror',e=>{errors.push(e.stack);console.error(e.stack)})
  await page.goto(base+'areas/yuquan/tests/scenery.html'+(selected.includes('--people')?'?people=1':''))
  await page.waitForFunction(()=>window.city!==undefined,null,{timeout:90000})
  console.log(await page.evaluate(()=>{const c=window.city.renderer.getContext();return c.getParameter(c.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL??c.RENDERER)}))
  for(const name of names){
    const view=views.get(name)
    const data=await page.evaluate(([a,n])=>{
      const {profileRoots,entry}=window.city
      const hidden=[]
      if(n==='check'){
        for(const c of Object.values(profileRoots))if(c!==entry.root&&c.visible){
          hidden.push(c)
          c.visible=false
        }
      }
      try{return window.show(...a)}finally{for(const c of hidden)c.visible=true}
    },[view,name])
    console.log(name,JSON.stringify(data))
    if(selected.includes('--terrain')){
      const baseline=await page.evaluate(a=>{window.city.windowGround.enabled=false;return window.show(...a)},view)
      console.log('original',name,baseline.tri,baseline.count)
      await page.screenshot({path:'artifacts/full-'+name+'.jpg',type:'jpeg',quality:92})
      await page.evaluate(a=>{window.city.windowGround.enabled=true;window.show(...a)},view)
    }
    if(selected.includes('--pair')){
      await page.evaluate(a=>{window.unfiltered=true;window.show(...a)},view)
      await page.screenshot({path:'artifacts/bare-'+name+'.jpg',type:'jpeg',quality:92})
      await page.evaluate(a=>{window.unfiltered=false;window.show(...a)},view)
    }
    await page.waitForTimeout(100)
    await page.screenshot({path:'artifacts/'+name+'.jpg',type:'jpeg',quality:92})
  }
  if(selected.includes('bench')){
    console.log(await page.evaluate(async()=>{
      const data={}
      for(let q of ['auto','light','high']) {
        const {renderer}=window.city
        window.show(0,2,23,0,4,0,9,61,false,q)
        let start=performance.now()
        for(let i=0;i<80;i++){
          await new Promise(r=>requestAnimationFrame(r))
          window.city.update(9,i*.016,.016)
          window.city.draw(q)
        }
        data[q]=[+(80000/(performance.now()-start)).toFixed(2),renderer.info.render.triangles]
      }
      return data
    }))
  }
  if(errors.length)throw new Error(errors[0])
} finally {
  await close()
}
