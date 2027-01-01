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
import {sceneryBatch} from '../../../../../engine/scene/scenery.js'

// Approximate sRGB averages keep the materials' existing tints usable even
// when the browser cannot fetch or decode a WebP.
const files={
  asphalt:[asphalt,146,127,110],stone:[stone,77,79,78],grass:[grass,151,131,89],
  paving:[paving,136,125,110],bark:[bark,156,147,130],brick:[brick,106,83,75],
  plaster:[plaster,142,132,115],sky:[sky,118,128,133]
} as const
type Name=keyof typeof files
export type Textures=Record<Name,T.Texture>

async function optional<T>(load:()=>Promise<T>,ms:number){
  let timer=0
  const deadline=new Promise<undefined>(resolve=>{
    timer=window.setTimeout(()=>resolve(undefined),ms)
  })
  try{
    return await Promise.race([load(),deadline])
  }catch{return undefined}
  finally{clearTimeout(timer)}
}

export function loadCampusArt(){
  const batch=sceneryBatch(),maps={} as Textures
  // Both CSS faces use font-display: swap. Handle either rejection immediately,
  // even if images are still downloading. The system font remains usable.
  const fonts=['32px Brush','800 24px Race'].map(face=>optional(()=>document.fonts.load(face),5000))
  // Buildings can reference the final texture objects while their images
  // are in flight. A sign painted on canvas already needs its typeface.
  for(const key of Object.keys(files) as Name[]){
    const [url,r,g,b]=files[key]
    const map=maps[key]=tileTexture(batch.texture(url,`rgb(${r},${g},${b})`),key==='sky'?1:4)
    if(key==='sky')map.wrapT=T.ClampToEdgeWrapping
  }
  return {maps,fonts:Promise.all(fonts),ready:batch.ready}
}
