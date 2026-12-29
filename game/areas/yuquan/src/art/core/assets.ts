import * as T from 'three'
import asphalt from '../../textures/asphalt.webp'
import stone from '../../../../../assets/textures/granite.webp'
import grass from '../../../../../assets/textures/grass.webp'
import paving from '../../../../../assets/textures/paving.webp'
import bark from '../../../../../assets/textures/bark.webp'
import brick from '../../textures/brick.webp'
import plaster from '../../textures/plaster.webp'
import sky from '../../textures/sky.webp'
import {tileTexture} from './mesh'

// Approximate sRGB averages keep the materials' existing tints usable even
// when the browser cannot fetch or decode a WebP.
const files={
  asphalt:[asphalt,146,127,110],stone:[stone,77,79,78],grass:[grass,151,131,89],
  paving:[paving,136,125,110],bark:[bark,156,147,130],brick:[brick,106,83,75],
  plaster:[plaster,142,132,115],sky:[sky,118,128,133]
} as const
type Name=keyof typeof files
export type Textures=Record<Name,T.Texture>

async function optional<T>(load:()=>Promise<T>,ms:number,discard?:(item:T)=>void){
  let timer=0,expired=false
  const deadline=new Promise<undefined>(resolve=>{
    timer=window.setTimeout(()=>{expired=true;resolve(undefined)},ms)
  })
  try{
    const request=load().then(item=>{
      if(expired)discard?.(item)
      return item
    })
    return await Promise.race([request,deadline])
  }catch{return undefined}
  finally{clearTimeout(timer)}
}

async function loadTexture(loader:T.TextureLoader,key:Name){
  const [url,r,g,b]=files[key]
  const load=()=>loader.loadAsync(url)
  let map=await optional(load,12000,t=>t.dispose())
  if(!map&&!url.startsWith('data:')){
    await new Promise(resolve=>setTimeout(resolve,300))
    map=await optional(load,6000,t=>t.dispose())
  }
  if(!map){
    console.warn('Texture unavailable, using fallback',key)
    map=new T.DataTexture(new Uint8Array([r,g,b,255]),1,1)
    map.needsUpdate=true
  }
  tileTexture(map,key==='sky'?1:4)
  if(key==='sky')map.wrapT=T.ClampToEdgeWrapping
  return map
}

export async function loadCampusArt(){
  const loader=new T.TextureLoader(),maps={} as Textures
  const images=(Object.keys(files) as Name[]).map(async key=>{maps[key]=await loadTexture(loader,key)})
  // Both CSS faces use font-display: swap. Handle either rejection immediately,
  // even if images are still downloading. The system font remains usable.
  const fonts=['32px Brush','800 24px Race'].map(face=>optional(()=>document.fonts.load(face),5000))
  await Promise.all([...images,...fonts])
  return maps
}
