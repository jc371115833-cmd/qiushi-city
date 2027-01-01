import {guestReady,prepareGuest} from '../../engine/avatar/guests'
import {hazumiReady,prepareHazumi} from '../../engine/avatar/hazumi'
import {characterModule,visiblePortrait} from '../../engine/avatar/selection'
import {workshop} from '../../gameplay/workshop/index'
import type {Profile} from '../../gameplay/profile'
import {guestIndex,type Profile as Portrait} from '../../platform/identity'

type Selection=Pick<Profile,'look'|'face'|'portrait'>
type Apply=(look:number,face:number,portrait:Portrait|null)=>void

// The workshop snapshot is empty until IndexedDB and the installation cache
// have been checked. Never treat that initial state as an explicit disable.
export async function preparePlayerOutfit(portrait:Portrait|null){
  if(import.meta.env?.MODE==='portable'||!characterModule(portrait))return
  // A blocked cross-tab lock must not prevent entry to the base game.
  let timer:ReturnType<typeof setTimeout>|undefined
  try{
    await Promise.race([workshop.refresh(),new Promise<void>(done=>{timer=setTimeout(done,12000)})])
  }finally{clearTimeout(timer)}
  await pendingModel(visiblePortrait(portrait))
}

// A ready model can be fitted in this exact tick, including the hand-off
// from an editor preview. Never fetch a disabled, missing or unrelated GLB.
function pendingModel(portrait:Portrait|null){
  const id=characterModule(portrait)
  if(!id)return
  const index=guestIndex(portrait)
  if(index===undefined?hazumiReady():guestReady(index))return
  return index===undefined?prepareHazumi():prepareGuest(index)
}

// On a live change keep the last complete actor until the requested model
// is ready. Camera, weather and clock changes must not replace its skeleton.
export function bindPlayerOutfit(profile:Selection,apply:Apply){
  let signature='',revision=0
  let fitting:Promise<void>|undefined
  let shown:Selection|undefined
  function display(look:number,face:number,portrait:Portrait|null){
    shown={look,face,portrait}
    apply(look,face,portrait)
  }
  return function sync(){
    const {look,face}=profile
    const portrait=visiblePortrait(profile.portrait)
    const key=JSON.stringify([look,face,portrait])
    if(key!==signature){
      signature=key
      const request=++revision
      const pending=pendingModel(portrait)
      fitting=undefined
      if(!pending)return display(look,face,portrait)
      fitting=pending.then(()=>{
        if(request!==revision)return
        display(look,face,visiblePortrait(portrait))
      })
    }
    // While B loads, the player can disable the still-visible A from another
    // tab. Release A immediately without restarting B or changing the save.
    if(shown){
      const fallback=visiblePortrait(shown.portrait)
      if(fallback!==shown.portrait)display(shown.look,shown.face,fallback)
    }
    return fitting
  }
}
