import {studentMeasurements} from './studentMeasurements'
import {localCast} from './workshop/localCast'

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
  name:string,base:number,hair:number,dye:number,skin:number,glasses:boolean,original?:true,template?:number,build?:number,uniform?:boolean,realistic?:boolean,anime?:boolean,natural?:boolean
  guest?:number,hazumi?:boolean,expression?:number,intensity?:number
}
export const buildNames=['匀称','轻盈','清瘦','小巧','健朗','高挑']
export const faces=['清朗','砚川','知夏','沐晴']
export const cuts=['短发','偏分','束发','披发','碎刘海','齐肩']
// Keep the four source meshes and legacy save IDs stable. These are individual
// character studies. The country labels only organise the studio's gallery.
export const templates=[
  {name:'明远',country:'中国',gender:'男',base:0,hair:0,dye:0,skin:0,
    shape:{cheek:-20,jaw:8,chin:-16,temple:-12,cheekbone:14,cheekDepth:28,jawAngle:9,chinWidth:2,chinDepth:0,
      eyes:16,spacing:12,eyeTilt:17,eyeWidth:69,eyeOpen:26,brow:30,browSpacing:21,browArch:38,browTilt:-9,
      nose:21,noseRoot:11,tipDepth:14,tipWidth:-56,alarWidth:-45,alarHeight:-12,bridgeWidth:-30,
      mouth:11,mouthHeight:27,lipDepth:4,upperLip:1,lowerLip:9,smile:24,cornerDepth:-12}},
  {name:'书宁',country:'中国',gender:'女',base:2,hair:3,dye:0,skin:0,
    shape:{cheek:-5,jaw:6,chin:4,temple:3,cheekbone:-8,cheekDepth:33,jawAngle:23,chinWidth:7,chinDepth:6,
      eyes:20,spacing:23,eyeWidth:42,eyeTilt:8,eyeOpen:13,eyeDepth:16,brow:42,browArch:10,browTilt:14,
      nose:19,noseRoot:-2,tipDepth:12,tipWidth:-4,alarWidth:-14,bridgeWidth:-10,tipHeight:-9,
      mouth:7,upperLip:12,lowerLip:5,lipPeak:6,mouthHeight:5,smile:48,lipDepth:-2}},
  {name:'悠真',country:'日本',gender:'男',base:0,hair:4,dye:1,skin:1,
    shape:{cheek:-27,jaw:11,chin:-1,temple:-19,cheekbone:-12,cheekDepth:12,jawAngle:-12,chinWidth:-25,chinDepth:14,
      eyes:28,eyeWidth:21,eyeOpen:30,eyeHeight:18,spacing:12,eyeTilt:-23,eyeDepth:-12,brow:35,browArch:43,browSpacing:18,
      nose:25,noseRoot:22,tipHeight:16,tipDepth:22,bridgeWidth:-15,alarWidth:-39,tipWidth:-39,
      mouth:12,upperLip:9,lowerLip:-11,lipDepth:-14,smile:16,cornerDepth:19}},
  {name:'美月',country:'日本',gender:'女',base:3,hair:2,dye:1,skin:1,
    shape:{cheek:-18,jaw:12,chin:4,temple:-11,cheekbone:6,cheekDepth:32,jawAngle:18,chinWidth:-17,chinDepth:12,
      eyes:21,spacing:25,eyeWidth:42,eyeOpen:-3,eyeTilt:13,brow:28,browArch:20,browSpacing:9,browTilt:42,
      nose:7,noseRoot:-8,tipDepth:11,tipHeight:2,tipWidth:-17,alarWidth:-29,
      mouth:12,mouthHeight:-7,lipDepth:-8,upperLip:4,lowerLip:1,smile:70,cornerDepth:16}},
  {name:'志勋',country:'韩国',gender:'男',base:1,hair:1,dye:0,skin:1,
    shape:{cheek:-16,jaw:18,chin:-6,temple:-12,cheekbone:23,cheekDepth:-5,jawAngle:18,chinWidth:-17,chinDepth:5,
      eyes:22,spacing:17,eyeTilt:15,eyeWidth:45,eyeOpen:22,eyeDepth:23,brow:32,browArch:-15,browSpacing:13,browTilt:20,
      nose:21,noseRoot:8,tipHeight:-5,tipDepth:13,tipWidth:-48,alarWidth:-47,bridgeWidth:-25,
      mouth:-16,mouthHeight:8,lipDepth:5,upperLip:6,lowerLip:21,lipPeak:13,smile:20}},
  {name:'瑞妍',country:'韩国',gender:'女',base:2,hair:5,dye:1,skin:0,
    shape:{cheek:-12,jaw:-17,chin:19,temple:-12,cheekbone:20,cheekDepth:-2,jawAngle:25,chinWidth:3,chinDepth:8,
      eyes:9,spacing:15,eyeWidth:63,eyeTilt:47,eyeOpen:-33,eyeDepth:3,brow:20,browArch:4,browTilt:48,browSpacing:-18,
      nose:24,noseRoot:21,tipDepth:28,tipHeight:-18,bridgeWidth:-31,tipWidth:-29,alarWidth:-35,
      mouth:17,mouthHeight:-13,lipDepth:8,upperLip:19,lowerLip:19,lipPeak:15,smile:30,cornerDepth:-8}},
] as const
export function template(index:number):Profile{
  const model=templates[index]
  if(!model)return preset()
  const {base,hair,dye,skin,shape}=model
  return {...neutral,name:'',base,hair,dye,skin,glasses:false,template:index,...shape}
}
// Keep all earlier save IDs readable, but only the first two rigs have the new art.
export function animeTemplate(index:number):Profile{
  return {...template(index===1?1:0),anime:true}
}
// These portraits share the two campus rigs, never the old save identity.
export function naturalTemplate(index:number):Profile{
  const id=index===1?1:0
  const shape=id
    ? {cheek:-20,jaw:-16,chin:-31,chinWidth:-21,cheekDepth:15,jawAngle:18,chinDepth:-22,
        eyes:68,eyeWidth:58,eyeOpen:41,eyeTilt:17,brow:6,browArch:-13,spacing:16,
        nose:23,noseRoot:6,tipDepth:5,tipHeight:4,tipWidth:-47,bridgeWidth:-27,alarWidth:-44,
        mouth:-48,smile:-21,mouthHeight:24,upperLip:5,lowerLip:-16,lipDepth:28}
    : {cheek:-18,jaw:-6,chin:-16,chinWidth:-17,cheekDepth:14,jawAngle:18,chinDepth:-21,
        eyes:58,eyeWidth:70,eyeOpen:66,eyeTilt:22,brow:12,browArch:-11,spacing:21,
        nose:37,noseRoot:21,tipDepth:22,tipWidth:-46,bridgeWidth:-32,alarWidth:-42,
        mouth:-47,smile:-26,mouthHeight:30,upperLip:-8,lowerLip:-18,lipDepth:36}
  return {...template(id),...neutral,...shape,natural:true,realistic:true,hair:id?2:4,dye:0}
}
// These IDs are persisted separately from the two hidden motion drivers.
// Append future outfits, never renumber the existing selections.
const defaultGuestNames=[
  '短发学生·针织衫','短发学生·百褶裙','高个学生','商务男 01','商务男 02','消防女 03','消防男 01','军人女 01','军人女 02',
  '沧澜','沧澜 Q版','青梧','青梧 Q版','栖霞','栖霞 Q版',
] as const
// A pack is an explicit list of downloads. New characters never silently
// increase its size or join its enable/cancel operations.
export const classicGuestFiles=[
  'student-knit','student-pleat','lanky','business-1','business-2','fire-f','fire-m','military-1','military-2',
] as const
const themedGuestFiles=['deepseek','deepseek-mini','chatgpt','chatgpt-mini','claude','claude-mini'] as const
export const guestFiles=[...classicGuestFiles,...themedGuestFiles] as const
export const guestNames=defaultGuestNames.map((name,i)=>localCast[guestFiles[i]]?.label??name)
const femaleGuests=new Set<string>(['student-knit','student-pleat','fire-f','military-1','military-2',...themedGuestFiles])
export function guestTemplate(index:number):Profile{
  const guest=Number.isInteger(index)&&guestNames[index]?index:0
  return {...naturalTemplate(femaleGuests.has(guestFiles[guest])?1:0),guest}
}
// 林川 and 苏禾 keep their original slots. Only an explicit guest selection
// replaces the student mesh. An invalid or legacy selection needs no GLB.
export function guestIndex(profile?:Profile|null){
  const id=profile?.guest
  return profile?.natural&&id!==undefined&&Number.isInteger(id)&&guestNames[id]?id:undefined
}
// Keep the original GLB morph names separate from the display labels. IDs are
// persisted, so append new controls instead of reordering the existing ones.
export const hazumiMorphs=['','閉眼','微笑','張嘴','皺眉','驚訝','開心笑','難過','害羞',
  '眉_上抬','眉_下壓','眉_內側壓低','眉_內側抬高','眼_半閉','眼_睜大','眼_下瞼上推','眼_笑彎','眼_瞳孔縮小',
  '視線_左','視線_右','視線_上','視線_下','口_上揚','口_下彎','口_張開','口_圓','口_縮窄','臉紅']
export const hazumiExpressions=['中性','闭眼','微笑','张嘴','皱眉','惊讶','开心笑','难过','害羞',
  '眉毛上抬','眉毛下压','眉内侧压低','眉内侧抬高','半闭眼','睁大眼','下眼睑上推','笑眼','瞳孔缩小',
  '向左看','向右看','向上看','向下看','嘴角上扬','嘴角下弯','张口','圆口','抿嘴','脸红']
export function hazumiTemplate():Profile{
  // Use the second student's joint measurements for the driver and fallback.
  return {...animeTemplate(1),hazumi:true,expression:0,intensity:100}
}
export function preset(base=0):Profile{
  if(!Number.isInteger(base)||base<0||base>=faces.length)base=0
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
  if(typeof p.base!=='number'||!Number.isInteger(p.base)||!faces[p.base])return null
  const id=p.template
  const result=typeof id==='number'&&Number.isInteger(id)&&templates[id]?.base===p.base?template(id):preset(p.base)
  if(p.hazumi===true&&p.anime===true&&result.template===1){
    const avatar=hazumiTemplate()
    const {expression,intensity}=p
    if(typeof expression==='number'&&Number.isInteger(expression)&&hazumiMorphs[expression])avatar.expression=expression
    if(typeof intensity==='number'&&Number.isFinite(intensity))avatar.intensity=Math.round(Math.max(0,Math.min(100,intensity)))
    avatar.name=typeof p.name==='string'?displayName(p.name):''
    return avatar
  }
  if(typeof p.build==='number'&&Number.isInteger(p.build)&&buildNames[p.build])result.build=p.build
  if(result.template!==undefined&&p.uniform===true)result.uniform=true
  if((result.template===0||result.template===1)&&p.anime===true){
    result.anime=true
    const {expression,intensity}=p
    if(typeof expression==='number'&&Number.isInteger(expression)&&hazumiMorphs[expression]!==undefined)result.expression=expression
    if(typeof intensity==='number'&&Number.isFinite(intensity))result.intensity=Math.round(Math.max(0,Math.min(100,intensity)))
  }
  else if(result.template!==undefined&&p.realistic===true){
    if(p.natural===true&&(result.template===0||result.template===1)){
      Object.assign(result,naturalTemplate(result.template))
      if(typeof p.guest==='number'&&Number.isInteger(p.guest)&&guestNames[p.guest]
        &&guestTemplate(p.guest).base===result.base)result.guest=p.guest
    }
    result.realistic=true
  }
  for(const k of Object.keys(measurements) as Measure[]){
    const v=p[k]
    if(typeof v==='number'&&Number.isFinite(v))result[k]=Math.round(Math.min(100,Math.max(-100,v)))
  }
  for(const [key,n] of [['skin',complexions.length],['dye',dyes.length],['hair',cuts.length]] as const){
    const v=p[key]
    if(typeof v==='number'&&Number.isInteger(v)&&v>=0&&v<n)result[key]=v
  }
  result.glasses=p.glasses===true
  if(result.template===undefined&&p.original===true)result.original=true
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
// Secondary forms in mm. These are not slider offsets: the malar plane,
// brow ridge and chin pad have their own falloffs in the *rest* face.
// A little left/right variation in the arch and smile breaks mirror symmetry.
const planes=[
  {bone:1.5, angle:-2.3, pad:1.8, length:1, ridge:1.3, cheek:1.2, lid:-.30, asym:.48, lip:-2.8},
  {bone:1.2, angle:.8, pad:.9, length:1.9, ridge:.3, cheek:2.3, lid:.26, asym:-.38, lip:-1.6},
  {bone:-.8, angle:-3.3, pad:.6, length:2.5, ridge:.7, cheek:-.3, lid:.05, asym:-.58, lip:-2.1},
  {bone:-2.3, angle:-2.9, pad:.7, length:4, ridge:-.3, cheek:1.7, lid:.12, asym:.5, lip:-1.2},
  {bone:.4, angle:-2.6, pad:2.3, length:-1.6, ridge:1.6, cheek:1.7, lid:-.1, asym:.36, lip:-3.4},
  {bone:2.1, angle:-.2, pad:1.6, length:3.2, ridge:.8, cheek:.6, lid:.32, asym:-.31, lip:-2.4},
] as const
function smooth(t:number){
  return t<=0?0:t>=1?1:t*t*(3-2*t)
}
function falloff(v:number,radius:number,core=0){
  return smooth((radius-Math.abs(v))/(radius-core))
}

// Transfer the eye plane from the downloaded heads to the two editable
// heads (crown-to-chin distances and the old orbit heights in mesh units).
const eyeLift=studentMeasurements.map((m,i)=>
  (m.eye-m.chin)/(m.height-m.chin)*(i?214:233.86)-(i?88:98))

// The same continuous deformation is applied to the skin, eyes, lashes and
// expression poses. Use absolute rest coordinates, even on consecutive edits.
export function sculptPoint(x:number,y:number,z:number,s:Shape & {base?:number,template?:number,realistic?:boolean,anime?:boolean,natural?:boolean},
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
  const form=s.template===undefined?undefined:planes[s.template]
  if(form){
    if(!lightweight&&s.realistic){
      // Keep the iris, both lids and the eye socket together as a single unit.
      const female=(s.base??0)>=2
      const u=a-h.eye
      const socket=front*falloff(u,27,14)*falloff(y,26,7)
      dx+=socket*((female?.047:.068)*u-(female?2.16:2.93))
      dy+=socket*(-1.02-.006*y-.022*u)
      const lip=front*falloff(y-h.seam,21,7)*falloff(a,38,16)
      dx+=a*(female?.122:.126)*lip
      dy-=lip*falloff(a-21,20,2)*(s.template===3?2.85:1.7)
      dx+=a*(female?.113:.17)*front*falloff(a,23,9)*falloff(y-h.tip,19,6)
      dz-=front*falloff(y-h.tip,36,3)*falloff(a,21,3)*(female?1.5:2.15)
      const plane=smooth((a-12)/32)*mask*falloff(y+47,62,21)
      dx+=plane*((female?-1.84:-2.46)*falloff(y+41,42,5)+1.51*falloff(y+74,29,6))
      dy+=mask*smooth((a-29)/25)*falloff(y+50,47,2)*(s.template===3?2.26:1.3)
      dy-=chin*.56
      if(s.natural){
        // Profile the whole mandible up toward the ear, preserving the lip seam.
        const lower=mask*smooth((-y-23)/44)
        const jawline=lower*smooth((a-11)/37)
        dx-=jawline*(female?.89:.76)*falloff(y-h.seam,50,16)
        dy+=jawline*(female?1.9:2.4)*falloff(y-h.seam-7,52,18)
        dz-=(female?2.1:2.6)*chin+.96*plane*falloff(y+35,38)
        // Move both lids and the eye globe forward without detaching the lashes.
        dz+=socket*(female?2.9:2.2)
        dy+=socket*y*(female?.074:.026)
        dz+=front*falloff(a,15,4)*falloff(y-h.tip-11,25,6)*1.55
        const pout=lip*falloff(a,19,6)
        dz+=pout*(female?.85:1.19)
        dy-=lip*falloff(a-20,13,3)*(female?1.08:.69)
        if(female)dy+=pout*.68*Math.tanh(y-h.seam+.23)
      }
    }
    if(!lightweight&&!s.realistic){
      // The ink drawing uses a tapered jaw, a softer nose profile and
      // longer eye corners. Carry the whole orbit, including both lids.
      const female=(s.base??0)>=2
      const lower=smooth((-y-7)/60)*falloff(y+67,57,23)
      const sidewall=smooth((a-16)/34)*mask
      dx-=sidewall*(lower*(female?2.07:2.31)+.79*falloff(y+32,51))
      dx+=a*.026*falloff(y-h.seam,18,7)*falloff(a,39,18)*front
      dz-=front*falloff(y-h.tip,34,5)*falloff(a,22,4)*(female?3.5:4.6)
      dz-=front*falloff(y-h.seam,26,6)*falloff(a,34,12)*1.9
      dy-=(female?.05:-2.1)*chin
      dx-=.068*a*chin
      if(front>0&&y>-27){
        const u=a-h.eye
        const socket=front*falloff(u,h.eye,12)*falloff(y,25,6)
        dx+=socket*((female?.224:.178)*u-(female?.52:1.62))
        const laughing=s.template===3
        dy+=socket*((laughing?-.236:female?.128:-.067)*y+.016*u+.65*falloff(u,15,6))
        if(laughing)dy+=socket*(1.28-.01*u*u)
        if(s.anime){
          // Lift the lids around the cornea, including its blink target.
          // A broad falloff keeps the temples and nose root continuous.
          const orbit=mask*falloff(u,h.eye,10)*falloff(y,24,5)
          dx+=orbit*((female?.206:.069)*u+(female?1.92:1.24))
          dy+=orbit*((female?.318:.24)*y+(female?.06:-.11)-.009*u)
          dz+=orbit*1.2
        }
        dy+=front*falloff(a-30,30,13)*smooth((y-4)/8)*falloff(y-14,24,7)*(female?.74:.55)
      }
    }
    if(s.anime&&!lightweight){
      const female=s.template===1
      const contour=mask*smooth((a-8)/38)*falloff(y+55,68,21)
      dx-=contour*((female?.54:.68)+.8*falloff(y+56,30))
      // Narrow the nose in profile and let the chin flow into a soft V.
      dz-=front*falloff(y-h.tip,31,3)*falloff(a,21,3)*(female?1.43:1.28)
      const smile=front*falloff(y-h.seam,22,7)*falloff(a,38,15)
      dx-=a*smile*(female?.11:.065)
      dy-=smile*falloff(a-21,17,3)*(female?.71:.12)
      dy+=mask*falloff(y-h.chin,98,6)*(female?2.44:2.16)
      dz-=chin*(female?3.1:3.3)
      dy+=front*falloff(a-18,19,6)*falloff(y-h.brow,12,3)*(female?.28:1.7)
    }
    const below=smooth((-y+3)/(-h.seam+10))
    const lengthMask=below*falloff(y-h.seam,81,36)*mask
    const sidePlane=smooth((a-16)/37)*mask
    const malar=falloff(y+19,36,5)
    dx+=sidePlane*(form.bone*malar+form.angle*falloff(y-h.seam,42,7))
    dy-=form.length*lengthMask
    if(!lightweight&&!s.realistic)dy+=[.8,1.7,1.1,1.3,4.6,2.45][s.template!]*lengthMask
    dz+=form.pad*chin+form.cheek*front*malar*falloff(a-37,32,3)

    if(front>0&&y>-30){
      const socket=front*falloff(a-h.eye,25,7)
      const arch=socket*falloff(y-h.brow,17,4)
      const lid=socket*falloff(y-4,11,3)
      dz+=form.ridge*arch+.65*socket*falloff(y+7,10)-.52*socket*falloff(y-7,4)
      dy+=form.asym*side*arch+form.lid*lid
      // Taper the outer canthus, holding the pupil's centre still.
      dy+=.9*falloff(y,14,2)*front*falloff(a-h.eye-13,13,2)
    }
    if(front>0&&a<43){
      const v=y-h.seam
      const rim=front*falloff(a,39,12)*falloff(v,21,5)
      const peak=falloff(a-5.6,5.6)*falloff(v-5,8)
      const tip=front*falloff(y-h.tip,12)*falloff(a,11)
      // Project the tip independently of the bridge. Pull the philtrum
      // back gently, leaving the corners supported by the cheeks.
      dz+=1.12*tip+.56*peak*front+form.lip*rim-.55*front*falloff(a,4)*falloff(v-13,8)
      dy+=rim*((lightweight?.65:.19)*peak-.12*falloff(a,5)*falloff(v-2,7)+form.asym*side*falloff(a-19,14))
      if(!lightweight){
        // Relax the source mesh's open smile while keeping the two rims separate.
        const gap=v+(s.base===0?0:s.base===1?.5:.7)
        dy+=falloff(v,17,4)*falloff(a-20,20,1)*[1.36,1.64,.53,1.92,1.28,1.43][s.template!]*front
        dy-=(s.base===3?-.06:.15)*gap*falloff(gap,5,1)*rim
      }
    }
  }
  // On the shorter heads the lips, nose and eyes sit closer together.
  // Limit displacement in proportion to face length to avoid foldovers.
  const scale=Math.min(1,-h.chin/103)
  out[0]=x+side*dx*scale
  out[1]=y+dy*scale
  out[2]=z+dz*scale
  if(s.natural&&!lightweight&&s.template!==undefined){
    const lift=eyeLift[s.template]??0
    // Both endpoints of each eyelid and expression follow the same warp.
    // Feather the lift away from the face into the skull and hairline.
    const up=smooth((y+79)/69)*(1-smooth((y-7)/39))
    out[1]+=lift*.58*up*smooth(z/57)
    const jaw=smooth((-y-37)/35)*falloff(y+68,41,13)*smooth((a-13)/31)
    out[0]+=side*jaw*(s.template?3.4:4.6)*mask
    out[2]-=front*falloff(y+28,55,12)*falloff(a,24,4)*(s.template?2.2:1.4)
  }
  return out
}
