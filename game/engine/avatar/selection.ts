import { guestFiles, guestIndex, type Profile } from '../../platform/identity'
import { isModuleEnabled } from '../../platform/workshop/access'

export function characterModule(profile?:Profile|null){
  const id=guestIndex(profile)
  return profile?.hazumi?'hazumi':id===undefined?undefined:guestFiles[id]
}

/** Never write this rendering fallback to the profile. Re-enabling a module
 * must recover the exact nickname, expression, face and outfit in the save. */
export function visiblePortrait(profile:Profile|null):Profile|null{
  const id=characterModule(profile)
  if(!profile||!id||isModuleEnabled(id))return profile
  const {guest,hazumi,...base}=profile
  return base
}
