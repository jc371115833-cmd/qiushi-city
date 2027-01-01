import { guestFiles, guestIndex, type Profile } from '../../platform/identity'
import { isModuleEnabled } from '../../platform/workshop/access'

export function characterModule(profile?:Profile|null){
  const id=guestIndex(profile)
  return profile?.hazumi?'hazumi':id===undefined?undefined:guestFiles[id]
}

// A whole outfit has its own visible head. Other walkers still need the
// shared crowd atlas, but none of the editor-only sculpt or hair libraries.
export function portraitFamily(profile?:Profile|null){
  if(characterModule(profile))return 'crowd'
  if(profile?.template==null)return 'classic'
  return profile.anime?'anime':profile.realistic?'realistic':'study'
}

/** Never write this rendering fallback to the profile. Re-enabling a module
 * must recover the exact nickname, expression, face and outfit in the save. */
export function visiblePortrait(profile:Profile|null):Profile|null{
  const id=characterModule(profile)
  if(!profile||!id||isModuleEnabled(id))return profile
  const {guest,hazumi,...base}=profile
  return base
}
