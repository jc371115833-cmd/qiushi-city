import {faces,looks} from '../../engine/avatar/wardrobe.js'
import {portraitDraft,type PlayerState} from '../../gameplay/profile'
import {preset,type Profile} from '../../platform/identity'

export type WardrobeDraft={
  portrait:Profile
  look:number
  /** Selecting a swatch in the lobby opts in to a shared outfit. Opening
   * or cancelling the editor must never settle per-campus legacy choices. */
  selected:boolean
}

export function wearable(opened:Readonly<PlayerState>,look:number){
  return !!looks[look]&&(looks[look].id!=='graduation'||Object.hasOwn(opened.journey.times,'yuquan.finale'))
}

export function campusOutfit(opened:Readonly<PlayerState>,portrait:Profile,look:number):WardrobeDraft|undefined{
  if(!wearable(opened,look)||portrait.hazumi||portrait.guest!==undefined)return
  const next={...portrait}
  if(next.template!==undefined)next.uniform=true
  return {portrait:next,look,selected:true}
}

/** Presets are indexed by stable IDs, never the ordering of the UI cards.
 * A template sharing a legacy base mesh must not replace the old face. */
export function oldOutfits(opened:Readonly<PlayerState>){
  return Object.entries(opened.presets).flatMap(([area,saved])=>{
    const look=looks.findIndex(item=>item.id===saved.look)
    const base=faces.findIndex(item=>item.id===saved.face)
    if(!/^[a-z][a-z0-9-]{0,48}$/.test(area)||base<0||!wearable(opened,look))return []
    const portrait=opened.portrait?.template===undefined?portraitDraft(opened,base):{...preset(base),original:true as const}
    return [{area,look,portrait,selected:true}]
  })
}

const copy=(entry:WardrobeDraft)=>({...entry,portrait:{...entry.portrait}})
function same(a:WardrobeDraft,b:WardrobeDraft){
  return a.look===b.look&&a.selected===b.selected&&
    (Object.keys({...a.portrait,...b.portrait}) as (keyof Profile)[]).every(k=>a.portrait[k]===b.portrait[k])
}

/** Store a completed gesture as one operation, including its outfit. */
export function editHistory(initial:WardrobeDraft){
  const history=[copy(initial)]
  let cursor=0
  return {
    get canUndo(){return cursor>0},
    get canRedo(){return cursor<history.length-1},
    replace(next:WardrobeDraft){history[cursor]=copy(next)},
    finish(next:WardrobeDraft){
      if(same(history[cursor],next))return
      history.splice(cursor+1,history.length,copy(next))
      if(history.length>81)history.shift()
      cursor=history.length-1
    },
    step(delta:-1|1){
      const next=history[cursor+delta]
      if(!next)return
      cursor+=delta
      return copy(next)
    },
  }
}
