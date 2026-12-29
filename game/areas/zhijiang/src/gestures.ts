import {viewport} from '../../../platform/viewport'

// The browser may keep the same pointer after a physical turn. Check the
// coordinate system before the next sample, even if it is only a release.
// Listeners live on the temporary canvas, never on the window.
export function resetDragOnTurn(canvas:EventTarget,clear:()=>void,view=viewport){
  let rotated=view.rotated,portrait=view.height>view.width
  function check(){
    const next=view.height>view.width
    if(rotated===view.rotated&&portrait===next)return
    rotated=view.rotated;portrait=next
    clear()
  }
  for(const event of ['pointerdown','pointermove','pointerup'])canvas.addEventListener(event,check,true)
}
