import assert from 'node:assert/strict'
import {photographDragonfly} from '../areas/huajiachi/tools/pond.mjs'

// A clean playthrough of the published routes. All input goes to the page,
// including the survey waypoints, the shutter and the leaf rubbing strokes.
export async function collectSurvey(page){
  await page.keyboard.press('j')
  await page.locator('[data-mission="survey"]').click()
  const hint=page.locator('#missionHub.tracking em')
  // Follow the on-screen distance and bearing. Stopping in the middle of
  // the second circle lines up the eastward walk to the last station.
  const walk=async (key,goal,centre=false)=>{
    await hint.filter({hasText:goal}).waitFor()
    if(key==='a')await page.keyboard.down('Shift')
    await page.keyboard.down(key)
    try{
      await hint.filter({hasText:'停稳采样'}).waitFor()
      if(centre)await page.waitForFunction(()=>{
        const arrow=document.querySelector('#missionHub.tracking i')
        // Crossing the centre puts the target behind us. Its horizontal
        // component can be exactly zero or either sign on a straight walk.
        return arrow&&new DOMMatrix(getComputedStyle(arrow).transform).a<0
      })
    }finally{
      await page.keyboard.up(key)
      if(key==='a')await page.keyboard.up('Shift')
    }
  }
  await walk('w','观测广场')
  await walk('w','中央楼前',true)
  await walk('a','装备楼前')
  await page.locator('#missionHub em').filter({hasText:'已完成 1 / 4'}).waitFor()
}

export async function collectStation(page,area){
  const board=page.locator('#adventureBoard[open]')
  await page.keyboard.press('j')
  await board.locator('[data-act=start]').click()
  await board.locator('.gameTools .clue').click()
  if(area==='xixi'){
    const letters=await board.locator('.verse span').allInnerTexts()
    assert.ok(letters.length)
    for(const letter of letters)await board.locator('[data-tile]').filter({hasText:letter}).click()
  }else{
    assert.equal(area,'huajiachi')
    await photographDragonfly(page)
  }
  await board.locator('[data-act=journal]').waitFor()
  await board.locator('[data-act=close]').click()
}

export async function collectGate(page){
  await page.keyboard.press('p')
  await page.locator('#photo.recognized').waitFor()
  await page.keyboard.press('Space')
  await page.locator('#album img').waitFor()
  await page.locator('#album [data-act=photoBack]').click()
}

export async function collectLeaf(page){
  await page.keyboard.press('m')
  await page.locator('#places [data-id=sweetgum]').click()
  await page.locator('#travel').click()
  await page.locator('#action').filter({hasText:'枫香'}).waitFor()
  await page.keyboard.press('e')
  const paper=page.locator('#leafPaper canvas')
  await paper.waitFor()
  const box=await paper.boundingBox()
  for(const fraction of [.24,.42,.6,.78,.12]){
    if(await page.locator('#leafResult').isVisible())break
    const y=box.y+box.height*fraction
    await page.mouse.move(box.x+.08*box.width,y)
    await page.mouse.down()
    await page.mouse.move(box.x+.92*box.width,y,{steps:3})
    await page.mouse.up()
  }
  await page.locator('#leafResult').waitFor()
  await page.locator('#panel .close:visible').click()
}
