/** Read-only import from the original character editor. New edits go through openProfile. */
export const profileKey='qiushi.avatar.v1'
export const complexions=['#f5cfb6','#e9b495','#d69775','#b77555','#855339']
export const dyes=['#211f24','#483026','#764431','#9a7861','#4c4f65']
const contours={
  cheek:'脸颊宽度',jaw:'下颌宽度',chin:'下巴长度',temple:'太阳穴宽度',cheekbone:'颧骨高度',
  cheekDepth:'面颊饱满',jawAngle:'下颌角高度',chinWidth:'下巴宽度',chinDepth:'下巴前突',
} as const
const eyeFields={
  eyes:'眼睛大小',spacing:'双眼间距',eyeHeight:'眼睛高度',eyeWidth:'眼裂宽度',eyeOpen:'睁眼幅度',
  eyeTilt:'眼尾倾斜',eyeDepth:'眼窝深浅',brow:'眉毛高度',browArch:'眉峰高度',
  browSpacing:'眉间距',browTilt:'眉尾倾斜',
} as const
const noseFields={
  nose:'鼻梁高度',bridgeWidth:'鼻梁宽度',noseRoot:'山根高度',tipDepth:'鼻尖前突',
  tipHeight:'鼻尖高低',tipWidth:'鼻头宽度',alarWidth:'鼻翼宽度',alarHeight:'鼻翼高低',
} as const
const lipFields={
  mouth:'嘴唇宽度',mouthHeight:'唇部高低',lipDepth:'嘴唇前突',upperLip:'上唇厚度',
  lowerLip:'下唇厚度',lipPeak:'唇峰高度',smile:'嘴角弧度',cornerDepth:'嘴角深浅',
} as const
export const measurements={...contours,...eyeFields,...noseFields,...lipFields}
export type Measure=keyof typeof measurements
export type Shape=Record<Measure,number>
function group(name:string,fields:Partial<typeof measurements>){
  return {name,keys:Object.keys(fields) as Measure[]}
}
export const shapeGroups=[group('脸型',contours),group('眉眼',eyeFields),group('鼻子',noseFields),group('唇部',lipFields)]
const neutral=Object.fromEntries(Object.keys(measurements).map(k=>[k,0])) as Shape
export type Profile=Shape&{
  name:string,base:number,hair:number,dye:number,skin:number,glasses:boolean,original?:true
}
const baseCount=4
export const cuts=['短发','偏分','束发']
export function preset(base=0):Profile{
  if(!Number.isInteger(base)||base<0||base>=baseCount)base=0
  const shape:Partial<Shape>[]=[
    {},
    {cheek:10,jaw:38,chin:18,eyes:-12,spacing:-8,brow:12,nose:23,mouth:14},
    {cheek:-16,jaw:-18,chin:8,eyes:20,spacing:-6,brow:8,nose:4,mouth:-12},
    {cheek:19,jaw:6,chin:-18,eyes:28,spacing:8,brow:-10,nose:-12,mouth:0},
  ]
  return {base,name:'',hair:[0,1,2,2][base],dye:[0,1,1,2][base],skin:[1,2,0,1][base],glasses:false,...neutral,...shape[base]}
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
  if(typeof p.base!=='number'||!Number.isInteger(p.base)||p.base<0||p.base>=baseCount)return null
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
  if(p.original===true)result.original=true
  result.name=typeof p.name==='string'?displayName(p.name):''
  return result
}
// Landmarks measured in mm from the eye plane of each neutral head. The
// procedural Yuquan head shares one layout across all four portraits.
export const heads=[
  {eye:30,brow:12,tip:-34,seam:-65,chin:-103},
  {eye:31,brow:13,tip:-36,seam:-66,chin:-107},
  {eye:28,brow:13,tip:-29,seam:-56,chin:-91},
  {eye:29,brow:11,tip:-29,seam:-54,chin:-86},
]
const procedural={eye:32,brow:21,tip:-31,seam:-68,chin:-111}
function smooth(t:number){
  return t<=0?0:t>=1?1:t*t*(3-2*t)
}
function falloff(v:number,radius:number,core=0){
  return smooth((radius-Math.abs(v))/(radius-core))
}

// The same continuous deformation is applied to the skin, eyes, lashes and
// expression poses. Use absolute rest coordinates, even on consecutive edits.
export function sculptPoint(x:number,y:number,z:number,s:Shape & {base?:number},
  out:[number,number,number]=[0,0,0],lightweight=false){
  out[0]=x;out[1]=y;out[2]=z
  if(z<=0||y>=46||y<=-148)return out
  const h=lightweight?procedural:heads[s.base??0]
  const a=Math.abs(x),side=Math.sign(x)
  const mask=smooth(z/43),front=smooth((z-30)/40)

  // Keep the jaw hinge separate from the chin and taper before the ears.
  const jaw=falloff(y-h.seam,44,6)*smooth((a-14)/40)*mask
  const cheek=falloff(y+25,38)*smooth((a-18)/42)*mask
  const temple=falloff(y-9,37)*smooth((a-40)/27)*mask
  const chin=falloff(y-h.chin,39,3)*falloff(a,48,8)*mask
  let dx=.076*s.jaw*jaw+.062*s.cheek*cheek+.039*s.temple*temple+.002*s.chinWidth*a*chin
  let dy=.057*s.jawAngle*jaw+.044*s.cheekbone*cheek-.075*s.chin*chin
  let dz=.058*s.chinDepth*chin+.046*s.cheekDepth*front*falloff(a-41,31)*falloff(y+34,30)

  if(front>0&&y>-30){
    // Translate the orbit as a whole. Stretch around each pupil and vary
    // aperture most near the centre, leaving the canthi in place.
    const u=a-h.eye
    const orbit=front*falloff(u,h.eye,8)*falloff(y,30,5)
    const iris=falloff(u,20,5)
    dx+=orbit*(.033*s.spacing+u*(.00116*s.eyes+.0012*s.eyeWidth))
    dy+=orbit*(.029*s.eyeHeight+.00115*u*s.eyeTilt+y*(.00135*s.eyes+.0015*s.eyeOpen*iris))
    dz+=orbit*(.035*s.eyeDepth+.00085*(z-82)*s.eyes)
    const brow=front*falloff(a-33,33,17)*smooth((y-1)/(h.brow+3))*falloff(y-h.brow,25,6)
    dx+=brow*.027*s.browSpacing
    dy+=brow*(.026*s.brow+.017*s.browArch*falloff(a-38,16)+.001*(a-30)*s.browTilt)
  }

  if(front>0&&a<30){
    const v=y-h.tip
    const bridge=front*falloff(y+18,32)*falloff(a,21)
    const tip=front*falloff(v,18,2)*falloff(a,16,2)
    const wing=front*falloff(v+5,14,2)*falloff(a-13,13,3)
    dx+=a*(.0028*s.bridgeWidth*bridge+.0026*s.tipWidth*tip)+.027*s.alarWidth*wing
    dy+=.029*s.tipHeight*tip+.020*s.alarHeight*wing
    dz+=.069*s.nose*bridge+.043*s.noseRoot*front*falloff(a,16)*falloff(y+1,21)+.048*s.tipDepth*tip
  }

  if(front>0&&a<47){
    // The upper and lower lip stretch away from their shared seam so that
    // thickness changes leave a closed mouth closed.
    const v=y-h.seam
    const mouth=front*falloff(v,23,5)*falloff(a,47,16)
    const corner=front*falloff(v,22)*falloff(a-23,23)
    const lip=front*falloff(a,26,5)*falloff(v,14,3)*(v>0?s.upperLip:s.lowerLip)
    const peak=front*falloff(a-6,6)*falloff(v-7,9)
    dx+=.0025*a*s.mouth*mouth
    dy+=.029*s.mouthHeight*mouth+.00265*v*lip+.0105*s.lipPeak*peak+.027*s.smile*corner
    dz+=.041*s.lipDepth*mouth+.0016*Math.abs(v)*lip+.031*s.cornerDepth*corner
  }
  // On the shorter heads the lips, nose and eyes sit closer together.
  // Limit displacement in proportion to face length to avoid foldovers.
  const scale=Math.min(1,-h.chin/103)
  out[0]=x+side*dx*scale
  out[1]=y+dy*scale
  out[2]=z+dz*scale
  return out
}
