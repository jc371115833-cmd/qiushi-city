import assert from 'node:assert/strict'

// Observe the visible SVG, not the simulator. Colour alone also turns on at
// the trailing edge, where one frame of Playwright latency can miss the ring.
export async function photographDragonfly(page) {
  const aim=page.locator('#adventureBoard[open] .aim')
  const target=await aim.getAttribute('cx')
  for(let attempt=0;attempt<3;attempt++){
    await page.waitForFunction(()=>{
      const ring=document.querySelector('#adventureBoard[open] .aim')
      const bug=document.querySelector('#adventureBoard[open] .dragonfly')
      if(!ring||!bug||!bug.transform.baseVal.numberOfItems)return false
      const {e:x,f:y}=bug.transform.baseVal.getItem(0).matrix
      return Math.hypot(x-ring.cx.baseVal.value,y-ring.cy.baseVal.value)<ring.r.baseVal.value*.45
    })
    await page.keyboard.press('Space')
    // A real hit advances the target or displays the result. Retry only a
    // reported miss, and only after the insect has left the current ring.
    if(!await aim.count()||await aim.getAttribute('cx')!==target)return
    const tip=await page.locator('#adventureBoard .gameTools [role=status]').innerText()
    assert.match(tip,/差一点/)
    await page.locator('#adventureBoard .aim[fill="#ffdf692e"]').waitFor()
  }
  assert.fail('蜻蜓连续三次未命中')
}
