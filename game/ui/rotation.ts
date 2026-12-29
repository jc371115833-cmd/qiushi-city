/** A CSS-rotated stage and the native landscape viewport can have identical
 * logical sizes. Drop contacts at the physical turn, even without pointercancel.
 * Browser chrome resizing on the same axis must not interrupt a drag. */
export function clearOnTurn(clear:()=>void,screen:Pick<Window,'innerWidth'|'innerHeight'|'addEventListener'>=window){
  let portrait=screen.innerHeight>screen.innerWidth
  screen.addEventListener('resize',()=>{
    const next=screen.innerHeight>screen.innerWidth
    if(next===portrait)return
    portrait=next
    clear()
  })
}
