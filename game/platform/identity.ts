/** Read-only import from the original character editor. New edits go through openProfile. */
export const profileKey='qiushi.avatar.v1'
export const complexions=['#f5cfb6','#e9b495','#d69775','#b77555','#855339']
export const dyes=['#211f24','#483026','#764431','#9a7861','#4c4f65']
export const measurements={
  cheek:'脸颊宽度',jaw:'下颌宽度',chin:'下巴长度',eyes:'眼睛大小',
  spacing:'双眼间距',brow:'眉毛高度',nose:'鼻梁高度',mouth:'嘴唇宽度',
} as const
export type Measure=keyof typeof measurements
export type Shape=Record<Measure,number>
export type Profile=Shape&{
  name:string,base:number,hair:number,dye:number,skin:number,glasses:boolean
}
export const faces=['清朗','砚川','知夏','沐晴']
export const cuts=['短发','偏分','束发']
export function preset(base=0):Profile{
  const shape:Shape[]=[
    {cheek:0,jaw:0,chin:0,eyes:0,spacing:0,brow:0,nose:0,mouth:0},
    {cheek:10,jaw:38,chin:18,eyes:-12,spacing:-8,brow:12,nose:23,mouth:14},
    {cheek:-16,jaw:-18,chin:8,eyes:20,spacing:-6,brow:8,nose:4,mouth:-12},
    {cheek:19,jaw:6,chin:-18,eyes:28,spacing:8,brow:-10,nose:-12,mouth:0},
  ]
  return {base,name:'',hair:[0,1,2,2][base],dye:[0,1,1,2][base],skin:[1,2,0,1][base],glasses:false,...shape[base]}
}
export function displayName(value:string){
  return Array.from(value.replace(/[\p{C}<>]/gu,'').trim()).slice(0,12).join('')
}
export function decodeProfile(raw:string|null|undefined):Profile|null{
  if(!raw)return null
  try{return readPortrait(JSON.parse(raw))}catch{return null}
}
export function readPortrait(value:unknown):Profile|null{
  if(!value||typeof value!=='object'||Array.isArray(value))return null
  const p=value as Record<string,unknown>
  if(typeof p.base!=='number'||!Number.isInteger(p.base)||!faces[p.base])return null
  const result=preset(p.base)
  for(const k of Object.keys(measurements) as Measure[]){
    const v=p[k]
    if(typeof v==='number'&&Number.isFinite(v))result[k]=Math.round(Math.min(100,Math.max(-100,v)))
  }
  for(const [key,n] of [['skin',complexions.length],['dye',dyes.length],['hair',cuts.length]] as const){
    const v=p[key]
    if(typeof v==='number'&&Number.isInteger(v)&&v>=0&&v<n)result[key]=v
  }
  result.glasses=p.glasses===true
  result.name=typeof p.name==='string'?displayName(p.name):''
  return result
}
// Millimetres, origin at eye level. All surfaces (including lashes and lids)
// must move together. The falloff vanishes before the hairline and collar.
export function sculptPoint(x:number,y:number,z:number,s:Shape){
  const a=Math.abs(x),side=Math.sign(x)
  const weight=(v:number,r:number)=>{
    const t=Math.max(0,1-Math.abs(v)/r)
    return t*t*(3-2*t)
  }
  const front=Math.min(1,Math.max(0,(z-36)/35))
  const lower=weight(y+74,48)*Math.min(1,a/31)
  const cheeks=weight(y+24,38)*Math.min(1,a/54)
  const eyes=weight(y,21)*weight(a-32,30)*front
  const brows=weight(y-18,14)*weight(a-32,36)*front
  const nose=weight(a,22)*weight(y+31,33)*front
  const lips=weight(y+66,18)*weight(a,48)*front
  const chin=weight(y+113,44)*Math.min(1,Math.max(0,(z+9)/53))
  return [
    x+side*(lower*.096*s.jaw+cheeks*.068*s.cheek+eyes*(s.spacing*.055+(a-32)*s.eyes*.0023))+lips*x*.004*s.mouth,
    y-.116*s.chin*chin+eyes*y*.0038*s.eyes+brows*.056*s.brow,
    z+.087*s.nose*nose+eyes*(.011*s.eyes-side*.11*(x-side*32)*.001*s.eyes),
  ] as const
}
