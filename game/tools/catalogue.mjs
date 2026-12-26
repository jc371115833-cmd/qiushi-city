import {createServer} from 'vite'
import {startBrowser} from './live.mjs'
import {mkdir,writeFile} from 'node:fs/promises'
const server=await createServer({server:{host:'127.0.0.1',port:5282},logLevel:'error'})
await server.listen()
await mkdir('artifacts',{recursive:true})
const browser=await startBrowser()
try{
  const page=await browser.newPage({viewport:{width:1880,height:794}})
  page.on('pageerror',e=>console.log(e.stack))
  await page.goto(server.resolvedUrls.local[0]+'tests/catalogue.html')
  await page.waitForFunction(()=>window.sheets)
  const out=await page.evaluate(()=>window.sheets)
  for(const [name,data] of Object.entries(out))if(!process.argv[2]||process.argv.slice(2).includes(name))await writeFile('src/textures/'+name+'.webp',Buffer.from(data,'base64'))
  await page.screenshot({path:'artifacts/catalogue.jpg',type:'jpeg',quality:90,fullPage:true})
}finally{await browser.close();await server.close()}
