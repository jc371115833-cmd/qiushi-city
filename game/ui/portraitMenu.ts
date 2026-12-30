import {asset} from '../assets/catalog.js'
import {faces,portraitPath} from '../engine/avatar/wardrobe.js'
import {guestFiles,guestNames,guestTemplate,naturalTemplate,templates,type Profile} from '../platform/identity'
import {isModuleEnabled,requestModule} from '../platform/workshop/access'

const portraits=import.meta.env?import.meta.glob<string>('../assets/character/anime-*.webp',{eager:true,query:'?url',import:'default'}):{}
const courier=import.meta.env?import.meta.glob<string>('../assets/character/hazumi.webp',{eager:true,query:'?url',import:'default'}):{}
export const hazumiPortrait=courier['../assets/character/hazumi.webp']
const naturalCards=import.meta.env?import.meta.glob<string>('../assets/character/grove-*.webp',{eager:true,query:'?url',import:'default'}):{}
const previousCards=import.meta.env?import.meta.glob<string>('../assets/character/student-*.webp',{eager:true,query:'?url',import:'default'}):{}
export const naturalStudents=['林川','苏禾'].map((name,id)=>({
  name,base:templates[id].base,
  image:naturalCards['../assets/character/grove-'+id+'.webp']??previousCards['../assets/character/student-'+id+'.webp']??asset(portraitPath(3,templates[id].base)),
}))
export const students=[templates[0],templates[1]]

// A complete outfit has its own persisted ID, independent of the animation rig.
// Keep the two editable natural students and four classic base IDs unchanged.
const guestCards=import.meta.env&&import.meta.env.MODE!=='portable'?import.meta.glob<string>('../assets/character/guests/*.webp',{eager:true,query:'?url',import:'default'}):{}
const guestLabels=['Knit sweater','Pleated skirt','Tall student','Business 01','Business 02','Firefighter 03','Firefighter 01','Cadet 01','Cadet 02']
export const guestStudents=guestNames.map((name,guest)=>{
  const {base}=guestTemplate(guest)
  return {name,guest,base,module:guestFiles[guest],en:guestLabels[guest],image:guestCards['../assets/character/guests/'+guest+'.webp']??asset(portraitPath(3,base))}
})

// Call only on a deliberate selection. Opening an old save must not trigger
// a workshop dialog, a download or any write to the player's profile.
export function requestCharacter(id?:string){
  if(!id||isModuleEnabled(id))return true
  requestModule(id,'selection')
  return false
}

/** Selecting a base shared with a guest must explicitly restore an editable
 * student. Merely changing the wardrobe's base ID would keep that guest. */
export function selectedPortrait(saved:Profile|null|undefined,face:number,guest?:number){
  const name=saved?.name??''
  if(guest!==undefined)return {...guestTemplate(guest),name}
  if(saved?.guest!==undefined&&(face===0||face===2))return {...naturalTemplate(face===2?1:0),name}
  return undefined
}

/** The campus selectors persist base mesh IDs (0 and 2), not studio template IDs. */
export function portraitOptions(duo:boolean,hazumi=false,natural=false){
  if(!duo)return faces.map(({name},base)=>({name,base,image:(look:number)=>asset(portraitPath(look,base))}))
  if(natural)return naturalStudents.map(({name,base,image})=>({name,base,image:(_look:number)=>image}))
  return students.map(({name,base},id)=>({
    name:hazumi&&id===1?'羽澄':name,base,image:(look:number)=>hazumi&&id===1?hazumiPortrait:portraits['../assets/character/anime-'+id+'.webp']??asset(portraitPath(look,base)),
  }))
}
