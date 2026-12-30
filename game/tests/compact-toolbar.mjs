import assert from 'node:assert/strict'

// Cover the 550px breakpoint on both a physical and a rotated screen.
// Verify hit targets, not just bounding rectangles or visibility.
export async function checkToolbar(page){
  const initial=page.viewportSize()
  for(const [width,height] of [[480,320],[320,480],[550,320],[320,550],[551,320],[568,320],[844,390]]){
    await page.setViewportSize({width,height})
    await page.waitForFunction(rotated=>document.querySelector('#stage').classList.contains('rotated')===rotated,height>width)
    const more=page.locator('#hudMore')
    await more.tap()
    await page.locator('#hudShortcuts:not([hidden])').waitFor()
    await page.locator('#help').tap({trial:true})
    const covered=await page.locator('#touch-bar button').evaluateAll(buttons=>buttons.filter(button=>{
      const r=button.getBoundingClientRect()
      return r.width&&!button.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
    }).map(button=>button.id))
    assert.deepEqual(covered,[],width+' × '+height+' toolbar must remain usable')
    if(width===480){
      await page.locator('#help').tap()
      await page.locator('#guide[open]').waitFor()
      await page.locator('#guide .close').tap()
    }else await more.tap()
    await page.locator('#hudShortcuts').waitFor({state:'hidden'})
  }
  await page.setViewportSize(initial)
}
