import {readLocal,writeLocal} from './storage'

export type Graphics='standard'|'high'
export const graphicsKey='qiushi.graphics.v1'
export const climateKey='qiushi.sky.v1'
export const skies={sun:'晴天',rain:'阵雨',mist:'薄雾'} as const
export type Climate=keyof typeof skies
export function readSky():Climate|null{
  const value=readLocal(climateKey)
  return value&&Object.hasOwn(skies,value)?value as Climate:null
}
// Yuquan stores its seasonal sky in its own options. Other areas use clear skies then.
export const setSky=(sky:Climate|null)=>writeLocal(climateKey,sky??'')
export const hasGraphics=()=>readLocal(graphicsKey)!=null
export function graphics():Graphics{
  return readLocal(graphicsKey)==='high'?'high':'standard'
}
export function setGraphics(mode:Graphics){
  return writeLocal(graphicsKey,mode)
}
export const qualityLabels={standard:'标准画质',high:'高画质'} as const
export function pixelBudget(w:number,h:number,dpr:number,mobile:boolean,high:boolean){
  const pixels=high?(mobile?2350000:4100000):(mobile?1250000:2304000)
  const native=dpr||1
  return Math.min(high?Math.min(2,Math.max(1.2,native)):Math.min(native,1.52),
    Math.sqrt(pixels/Math.max(w*h,1)))
}
