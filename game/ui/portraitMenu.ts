import {asset} from '../assets/catalog.js'
import {portraitPath} from '../engine/avatar/wardrobe.js'
import {guestFiles,guestIndex,guestNames,guestTemplate,hazumiTemplate,templates,type Profile} from '../platform/identity'
import {isModuleEnabled,requestModule} from '../platform/workshop/access'
import {localCast} from '../platform/workshop/localCast'

const portraits=import.meta.env?import.meta.glob<string>('../assets/character/anime-*.webp',{eager:true,query:'?url',import:'default'}):{}
const courier=import.meta.env?import.meta.glob<string>('../assets/character/hazumi.webp',{eager:true,query:'?url',import:'default'}):{}
export const hazumiPortrait=courier['../assets/character/hazumi.webp']
const naturalCards=import.meta.env?import.meta.glob<string>('../assets/character/grove-*.webp',{eager:true,query:'?url',import:'default'}):{}
export const naturalStudents=['林川','苏禾'].map((name,id)=>({
  name,base:templates[id].base,
  image:naturalCards['../assets/character/grove-'+id+'.webp']??asset(portraitPath(3,templates[id].base)),
}))
export const students=templates.slice(0,2).map(({name,base,gender},id)=>({
  name,base,gender,
  image:(look:number)=>portraits['../assets/character/anime-'+id+'.webp']??asset(portraitPath(look,base)),
}))

// A complete outfit has its own persisted ID, independent of the animation rig.
// Keep the two editable natural students and four classic base IDs unchanged.
const guestCards=import.meta.env&&import.meta.env.MODE!=='portable'?import.meta.glob<string>('../assets/character/guests/{[0-9],1[0-4]}.webp',{eager:true,query:'?url',import:'default'}):{}
const guestLabels=[
  'Knit sweater','Pleated skirt','Tall student','Business 01','Business 02','Firefighter 03','Firefighter 01','Cadet 01','Cadet 02',
  'Canglan','Canglan Mini','Qingwu','Qingwu Mini','Qixia','Qixia Mini',
]
const themes:Record<string,string>={deepseek:'DeepSeek',chatgpt:'ChatGPT',claude:'Claude'}
export const guestStudents=guestNames.map((name,guest)=>{
  const {base}=guestTemplate(guest),module=guestFiles[guest]
  const theme=themes[module.replace(/-mini$/,'')]
  const group=!theme?'classic':module.endsWith('-mini')?'mini':'senior'
  const local=localCast[module]
  return {name,guest,base,module,theme,group,en:local?.labelEn??guestLabels[guest],
    image:local?.image??guestCards['../assets/character/guests/'+guest+'.webp']??asset(portraitPath(3,base))}
})

// Gallery order is independent of the IDs saved in guest or printed on cards.
export const guestGroups=[
  {id:'senior',name:'校园学姐',en:'Campus seniors'},
  {id:'mini',name:'迷你搭档',en:'Mini companions'},
  {id:'classic',name:'经典造型',en:'Classic outfits'},
].map(group=>({...group,items:guestStudents.filter(item=>item.group===group.id)}))

/** A Workshop try-on seeds an unsaved draft. Never open an unavailable
 * character or silently replace the profile when an extension changes. */
export function outfitPreview(id:string){
  if(!isModuleEnabled(id))return
  if(id==='hazumi')return hazumiTemplate()
  const index=guestFiles.findIndex(file=>file===id)
  return index>=0?guestTemplate(index):undefined
}

// Call only on a deliberate selection. Opening an old save must not trigger
// a workshop dialog, a download or any write to the player's profile.
export function requestCharacter(id?:string){
  if(!id||isModuleEnabled(id))return true
  requestModule(id,'selection')
  return false
}

/** A card opens its own workshop prompt. Return to the chosen preview only
 * if the player enabled it. Download-only and cancel keep the old draft. */
export function pickCharacter(id:string|undefined,pick:()=>void,signal?:AbortSignal){
  if(requestCharacter(id))return pick()
  const panel=document.querySelector<HTMLDialogElement>('dialog[data-workshop-panel][open]')
  panel?.addEventListener('close',()=>{
    // The close event arrives on a later task. An install that finishes
    // after "Download in background" must not change the current draft.
    if(id&&panel.returnValue===id&&isModuleEnabled(id))pick()
  },{once:true,signal})
}

// The wardrobe loading card and the player's record must show the same
// character, even if an older campus journal still names a different jacket.
export function portraitImage(look:number,face:number,shown:Profile|null){
  const guest=guestIndex(shown)
  if(guest!==undefined)return guestStudents[guest].image
  if(shown?.hazumi&&hazumiPortrait)return hazumiPortrait
  const id=shown?.template??0
  if(shown?.natural&&naturalStudents[id])return naturalStudents[id].image
  if(shown?.anime&&students[id])return students[id].image(look)
  return asset(portraitPath(look,face))
}
