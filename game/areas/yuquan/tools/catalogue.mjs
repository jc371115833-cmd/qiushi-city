import {startSession} from './live.mjs'
import {mkdir,writeFile} from 'node:fs/promises'
await mkdir('artifacts',{recursive:true})
const {browser,base,close}=await startSession()
try{
  const page=await browser.newPage({viewport:{width:1880,height:794}})
  page.on('pageerror',e=>console.log(e.stack))
  await page.goto(base+'areas/yuquan/tests/catalogue.html')
  await page.waitForFunction(()=>window.sheets)
  const out=await page.evaluate(()=>window.sheets)
  for(const [name,data] of Object.entries(out))if(!process.argv[2]||process.argv.slice(2).includes(name))await writeFile('areas/yuquan/src/textures/'+name+'.webp',Buffer.from(data,'base64'))
  await page.screenshot({path:'artifacts/catalogue.jpg',type:'jpeg',quality:90,fullPage:true})
}finally{await close()}
