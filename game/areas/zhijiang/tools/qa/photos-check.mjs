import {expectMouse} from '../../../../tests/mouse.mjs'
import assert from 'node:assert/strict'
import {startSession} from '../../../../tools/live.mjs'

// Optional local inspection. No source images or pixel baselines are shipped.
const {browser,url,close}=await startSession('zhijiang')
try{
  const errors=[]
  const page=await browser.newPage({viewport:{width:1080,height:680}})
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(45000)
  const click=s=>page.locator(s).click()
  const book=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('zhijiang.journal.1')))
  await page.goto(url,{waitUntil:'domcontentloaded'})
  await click('#begin')
  await expectMouse(page,true)
  await page.keyboard.press('6')
  await page.locator('#selfie[aria-pressed=true]').waitFor({state:'attached'})
  await expectMouse(page,false)
  await click('#shot')
  await page.locator('#photo').waitFor()
  await page.keyboard.press('Escape')
  await page.locator('#photo').waitFor({state:'hidden'})
  await page.keyboard.press('1')
  await page.keyboard.press('j')
  await click('[data-task-pick=photos]');await click('#historicAlbum')
  const ids=await page.locator('[data-photo]').evaluateAll(list=>list.map(b=>b.dataset.photo))
  assert.equal(ids.length,6)
  assert.equal(await page.locator('.exposures canvas').count(),6)
  assert.equal(await page.locator('#showFolio').count(),0)
  await click('[data-photo="gate"]')
  await click('#shutter')
  assert.deepEqual((await book()).photos,[])
  await click('#leaveLens')
  await click('[data-photo="gate"]')
  for(const [i,id] of ids.entries()){
    if(i===0){
      // Pan toward the subject by hand. The helper finishes the fine adjustment.
      const from=await page.locator('#hint').innerText()
      await page.mouse.move(370,344);await page.mouse.down()
      await page.mouse.move(440,344,{steps:7});await page.mouse.up()
      await page.waitForFunction(previous=>document.querySelector('#hint').textContent!==previous,from)
    }
    await click('#centerLens')
    await page.locator('#finder.ready').waitFor()
    await click('#shutter')
    const print=page.locator('#print')
    await print.waitFor()
    assert.ok((await book()).photos.includes(id))
    if(process.env.QIUSHI_SCENERY==='1'){
      await print.screenshot({path:'artifacts/zj-v-'+id+'-print.png'})
    }
    if(i===0){
      const download=page.waitForEvent('download')
      await click('#savePrint')
      const file=await download
      assert.match(file.suggestedFilename(),/石壁题名\.png$/)
      assert.equal(await file.failure(),null)
    }
    if(i<ids.length-1)await click('#nextPrint')
  }
  await click('#showFolio')
  const poster=async()=>{
    const {width,height,tiles,png}=await page.locator('#folio').evaluate(c=>{
      const ctx=c.getContext('2d'),tiles=[]
      // Count the palette across each illustration, excluding its caption.
      for(let i=0;i<6;i++){
        const data=ctx.getImageData(115+i%2*630,310+Math.floor(i/2)*494,580,362).data
        let dark=0,paper=0,brick=0
        for(let k=0;k<data.length;k+=4){
          if(data[k]<50&&data[k+1]<90)dark++
          if(data[k]>231&&data[k+1]>215)paper++
          if(data[k]>135&&data[k+1]<115)brick++
        }
        tiles.push({dark,paper,brick})
      }
      return {width:c.width,height:c.height,tiles,png:c.toDataURL()}
    })
    assert.deepEqual([width,height],[1440,1920])
    for(const [i,tile] of tiles.entries()){
      assert.ok(tile.dark>3000&&tile.paper>3000&&tile.brick>100,ids[i]+' '+JSON.stringify(tile))
    }
    assert.equal(new Set(tiles.map(t=>t.dark)).size,6)
    return png
  }
  const proof=await poster()
  const save=page.waitForEvent('download')
  await click('#saveFolio')
  const file=await save
  assert.match(file.suggestedFilename(),/月轮拾景\.png$/)
  assert.equal(await file.failure(),null)
  if(process.env.QIUSHI_SCENERY==='1')await file.saveAs('artifacts/zj-v-folio.png')
  await page.reload({waitUntil:'domcontentloaded'})
  await click('#begin');await page.keyboard.press('j');await click('[data-task-pick=photos]');await click('#historicAlbum')
  assert.match(await page.locator('.summary').innerText(),/六处齐备/)
  assert.equal(await page.locator('.exposures b').count(),6)
  if(process.env.QIUSHI_SCENERY==='1')await page.screenshot({path:'artifacts/zj-v-album.jpg',quality:91})
  assert.deepEqual((await book()).photos,ids)
  await click('#showFolio')
  assert.ok(await poster()===proof,'读档后可重建同一张插画')
  await click('#backToAlbum');await click('#returnJournal')
  await page.locator('[data-task-pick=photos]').waitFor()
  await click('[data-task-pick=sketch]');await click('#sketchbook')
  const snap=async name=>{
    if(process.env.QIUSHI_SCENERY==='1')await page.screenshot({path:'artifacts/zj-v-'+name+'.jpg',quality:92})
  }
  await snap('sketchbook')
  assert.equal(await page.locator('#panorama').count(),0)
  await click('[data-house="green"]')
  const list=['green','white','lower','villa','grey']
  const frames=new Set()
  for(const [i,id] of list.entries()){
    await page.locator('#action').filter({hasText:'速写'}).waitFor()
    await page.keyboard.press('e')
    await page.locator('.swatches').waitFor()
    const sketches=await page.locator('.swatches canvas').evaluateAll(nodes=>nodes.map(n=>n.toDataURL()))
    assert.equal(new Set(sketches).size,3)
    // Keyboard users can activate the next study before the next RAF.
    // Compare sky-free crops above the answer cards, not just the title.
    const frame=await page.screenshot({clip:{x:372,y:146,width:330,height:175}})
    frames.add(frame.toString('base64'))
    assert.equal(frames.size,i+1,'每道题都必须显示当前楼房 '+id)
    await snap('study-'+id)
    if(!i){
      await click('[data-sketch="0"]')
      assert.deepEqual((await book()).sketches,[])
      assert.equal(await page.locator('[data-sketch="0"]').isDisabled(),true)
    }
    await click('[data-sketch="'+[1,2,0,1,2][i]+'"]')
    assert.deepEqual((await book()).sketches,list.slice(0,i+1))
    if(i<4)await click('#nextHouse')
  }
  await click('#panorama')
  await snap('sketches')
  const panorama=()=>page.locator('#hillside').evaluate(c=>({w:c.width,h:c.height,png:c.toDataURL()}))
  const strip=await panorama()
  assert.deepEqual([strip.w,strip.h],[2160,1350])
  const kept=page.waitForEvent('download')
  await click('#keepHill')
  const downloaded=await kept
  assert.match(downloaded.suggestedFilename(),/月轮山居图\.png$/)
  assert.equal(await downloaded.failure(),null)
  await page.reload({waitUntil:'domcontentloaded'})
  await click('#begin');await page.keyboard.press('j');await click('[data-task-pick=sketch]');await click('#sketchbook')
  await click('#panorama')
  assert.ok((await panorama()).png===strip.png,'五座山居的立面读档后仍能重绘')
  assert.deepEqual((await book()).photos,ids)
  assert.deepEqual(errors,[])
  console.log('之江六处古建复拍、偏移拒拍、拖动与辅助对焦、五座山居速写、照片与插画导出和读档重建通过。')
}finally{await close()}
