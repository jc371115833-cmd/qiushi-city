import { startSession } from '../../../../tools/live.mjs'
import { checkAdventure } from './visit.mjs'

// Analytics requests are intercepted and rejected by each isolated test page.
process.env.VITE_ANALYTICS = '1'
const { browser, url, close } = await startSession('yiwu')
try {
  let capture
  if (process.env.YIWU_CAPTURE === '1') {
    const {mkdir} = await import('node:fs/promises')
    await mkdir('artifacts/yiwu',{ recursive: true })
    capture = async (page,name) => {
      await page.waitForTimeout(1050)
      await page.screenshot({path:'artifacts/yiwu/registered-' + name + '.png'})
    }
  }
  await checkAdventure(browser,url,capture)
} finally {
  await close()
}
