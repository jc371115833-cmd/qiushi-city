// Desktop tests that need to click the HUD must release the real browser
// lock first. Exercise the same shortcut and cursor state as a player.
export async function expectMouse(page,locked){
  await page.waitForFunction(expected=>{
    const canvas=document.querySelector('#game,#world')
    return canvas&&document.pointerLockElement===(expected?canvas:null)&&
      (getComputedStyle(canvas).cursor==='none')===expected
  // Software WebGL may hold the main thread through several animation
  // frames on CI. Still require both the browser lock and the CSS cursor.
  },locked,{polling:50,timeout:process.env.CI?30000:10000})
}

export async function releaseMouse(page){
  await expectMouse(page,true)
  await page.keyboard.press('Backquote')
  await expectMouse(page,false)
}

// Reloading or following a link may have consumed the original activation.
// Do not toggle an already-free cursor back into relative mode.
export async function clickHud(button){
  if(await button.evaluate(b=>!!b.closest('#hud')&&!!document.pointerLockElement))await releaseMouse(button.page())
  await button.click()
}
