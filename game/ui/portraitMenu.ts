import {asset} from '../assets/catalog.js'
import {faces,portraitPath} from '../engine/avatar/wardrobe.js'
import {guestNames,guestTemplate,templates} from '../platform/identity'

const portraits=import.meta.env?import.meta.glob<string>('../assets/character/anime-*.webp',{eager:true,query:'?url',import:'default'}):{}
const courier=import.meta.env?import.meta.glob<string>('../assets/character/hazumi.webp',{eager:true,query:'?url',import:'default'}):{}
export const hazumiPortrait=courier['../assets/character/hazumi.webp']
const guestCards=import.meta.env?import.meta.glob<string>('../assets/character/guests/*.webp',{eager:true,query:'?url',import:'default'}):{}
export const naturalStudents=guestNames.map((name,guest)=>{
  const {base}=guestTemplate(guest)
  return {name,guest,base,image:guestCards['../assets/character/guests/'+guest+'.webp']??asset(portraitPath(3,base))}
})
export const students=[templates[0],templates[1]]

/** The campus selectors persist base mesh IDs (0 and 2), not studio template IDs. */
export function portraitOptions(duo:boolean,hazumi=false,natural=false){
  if(!duo)return faces.map(({name},base)=>({name,base,image:(look:number)=>asset(portraitPath(look,base))}))
  if(natural)return naturalStudents.map(({name,base,image,guest})=>({name,base,guest,image:(_look:number)=>image}))
  return students.map(({name,base},id)=>({
    name:hazumi&&id===1?'羽澄':name,base,image:(look:number)=>hazumi&&id===1?hazumiPortrait:portraits['../assets/character/anime-'+id+'.webp']??asset(portraitPath(look,base)),
  }))
}
