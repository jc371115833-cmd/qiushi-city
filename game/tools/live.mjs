import {chromium} from 'playwright'
import {createServer} from 'vite'
import {existsSync} from 'node:fs'
import {readAreas,byId} from './areas.mjs'
// Use Playwright's pinned browser when available. On Windows machines with
// Edge already installed the browser tests can also run without a download.
export const startBrowser=()=>{
  const hasChromium=existsSync(chromium.executablePath())
  const channel=!hasChromium&&process.platform==='win32'?'msedge':'chromium'
  return chromium.launch({channel,headless:true,args:[
    '--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader',
    '--disable-background-timer-throttling','--disable-renderer-backgrounding'
  ]})
}

// A self-contained Vite instance prevents a local dev server (or another
// checkout on its port) from affecting the test. Always release both handles.
export async function startSession(id,{localCast=false}={}){
  const area=byId(readAreas(),id)
  const server=await createServer({mode:localCast?'private-cast':'development',
    server:{host:'127.0.0.1',port:0,hmr:false,watch:null},logLevel:'error'})
  try{
    await server.listen()
    const base=server.resolvedUrls.local[0]
    const browser=await startBrowser()
    const close=async()=>{try{await browser.close()}finally{await server.close()}}
    return {base,url:new URL(area.path,base).href,browser,close}
  }catch(error){
    await server.close()
    throw error
  }
}

// One destination uses a direct button. More destinations open a native dialog.
export async function chooseArea(page,id,touch=false){
  const click=locator=>touch?locator.tap():locator.click()
  const link=page.locator('[data-boot] [data-destination="'+id+'"]')
  if(await link.count()!==1)throw Error('目的地不存在 '+id)
  const menu=await page.locator('[data-boot] [data-destination]').count()>1
  await click(page.locator('[data-switch-area]'))
  if(menu)await click(page.locator('[data-area-picker] [data-destination="'+id+'"]'))
}
