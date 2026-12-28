import {eleven,gateHalls,oldFoyer,side11,gardenRoofs,type GateHall} from '../../world/buildings/gateHalls'
import {Front} from '../core/front'
import {aircon,type ShopKit,type Zone} from '../retail/shopfront'
import {labGlass} from './labGlass'
import {gatePorch,courtMarkings} from './gatePorch'
import {elevenInterior} from './elevenInterior'

const porcelain='#edece5',ivory='#deddd5',metal='#bbbfb9'
type Facade=GateHall['faces'][number]

// The garden sides are bays of recessed metal casements between continuous
// light piers. The ends of the spines have a blind stair wall facing the gate.
function windows(k:Zone,hall:GateHall,wall:Facade,f:Front){
  const {bottom,wing,porch}=wall
  const {section,h,levels}=wing
  if(f.len<3.25)return
  const old=hall===eleven,tower=section==='tower',link=section==='link'
  const pitch=(h-(tower?.996:.68))/levels
  const end=section==='spine'&&Math.abs(f.nz)>.9
  if(end){
    const m=f.len/2
    for(const y of [h-1.03,h-1.45]){
      for(const dx of [-3.41,3.41]){
        f.face(k.g,m+dx,y,.027,.721,.263,'#495557')
        for(let j=0;j<4;j++)f.box(k.finish,m+dx,y+.066*j-.09,.047,.72,.026,.06,metal)
      }
    }
    if(!bottom)for(let j=0;j<levels-1;j++){
      const mid=2.83+j*pitch
      if(j>0&&j<levels-2)continue
      for(const s of [-1,1])labGlass(f,k,m+s*1.09,mid,.055,1.32,1.82,true)
    }
    return
  }
  const thin=link||section==='annex',trim=tower?1.42:thin?.861:.676
  const bays=Math.max(1,Math.round((f.len-trim*2)/(thin?3.4:3.839)))
  const w=(f.len-2*trim)/bays
  const projecting=tower?old?.193:.168:old?.248:.308
  const reveal=thin?.179:tower?.474:old?.588:.511
  const pane=Math.max(1.1,w-reveal-.137)
  for(let i=0;i<bays;i++){
    const u=trim+w*(i+.5)
    for(let j=0;j<levels;j++){
      const floor=j*pitch,y=floor+(old?2.146:2.048)
      if(y-1<bottom||!j&&porch&&Math.abs(u-porch.m)<porch.half+pane*.5)continue
      const glassH=link?2.056:old?1.972:1.88
      const sill=y-glassH*.5
      // Salmon panels sit behind the projecting white piers, not on top.
      if(!thin&&j&&sill-1>bottom){
        const band=old?1.023:1.104
        const tile=tower?old?'#a56655':'#b16f58':old?'#ab5747':'#b86d5c'
        f.face(k.wall,u,sill-band/2-.103,.037,w-reveal+.083,band,tile,2.073)
        f.face(k.finish,u,sill-band-.095,.044,w-reveal+.092,.051,'#805448')
      }
      f.face(k.g,u,y,.049,pane+.204,glassH+.185,'#505458')
      labGlass(f,k,u,y,.068,pane,glassH,pane<1.923,old?'#e7f1f4':'#eaf4f6')
      f.box(k.g,u,sill-.08,.156,pane+.227,.115,.334,ivory)
      f.box(k.finish,u,y+glassH/2+.062,.123,pane+.21,.113,.191,'#a39f96')
      if(tower||porch||j===0){
        f.face(k.finish,u,y+.48,.084,pane,.044,metal)
        f.box(k.finish,u,y,.093,.045,glassH,.056,metal)
      }
      const seed=Math.abs(Math.sin(3.58*u+37.82*j+2.43*f.len+wall.a[1]))
      const aboveDoor=j===1&&porch&&Math.abs(u-porch.m)<porch.half+.85
      if(j&&!aboveDoor&&seed>(porch?.932:.984)&&sill-1.09>bottom){
        const c=u+Math.sign(Math.cos(seed*290+u))*Math.min(.622,pane*.189)
        aircon(f,k,c,sill-.627,.367,.943)
        f.line(k.little,[c+.448,sill-.732,.259],[c+.719,sill-.662,.098],.029,'#c0baaa',5)
        f.line(k.little,[c+.719,sill-.662,.098],[c+.74,sill+.146,.071],.03,'#dedad0',5)
      }
    }
  }
  for(let i=0;i<=bays;i++){
    const x=trim+i*w,low=porch&&Math.abs(x-porch.m)<porch.half?porch.soffit+porch.slab:Math.max(bottom,.283)
    const high=h-(tower?.763:.547)
    if(low>=high)continue
    const mid=(low+high)/2
    f.box(k.stucco,x,mid,projecting/2-.008,reveal,high-low,projecting+.018,porcelain,2.087)
    if(!thin)f.face(k.finish,x-reveal/2+.05,mid,projecting+.013,.036,high-low,'#d1c9c1')
    if(!bottom&&(i===0||i===bays||i%6===0)&&f.len>8){
      const u=x+(i===0?-.372:i===bays?.372:0)
      const d=projecting+.121
      f.line(k.finish,[u,low,d],[u,high-.134,d],.081,'#c1c1b8',7)
      f.line(k.finish,[u,high-.134,d],[u,high,.041],.083,'#aaa99e',7)
      for(let j=low+.578;j<high-.137;j+=pitch)f.box(k.little,u,j,d-.06,.201,.079,.267,'#8d8c81')
    }
  }
}
function exterior(k:Zone,hall:GateHall,face:Facade){
  const {a,b,wing,porch,bottom}=face
  const f=new Front(a,b),m=f.len/2,h=wing.h,foot=bottom||-.718
  const tower=wing.section==='tower'
  const color=hall===eleven?'#dedcd6':'#e4e1d9'
  function wall(l:number,r:number){
    const u=(l+r)/2,w=r-l
    f.face(k.stucco,u,(foot+h)/2,0,w,h-foot,color,3.71)
    if(bottom)return
    f.box(k.wall,u,.135,.044,w,.618,.105,'#99978f',2.12)
    f.box(k.g,u,.449,.061,w,.073,.176,'#c6c4bd')
  }
  if(porch===side11){
    const {m,glass,ceiling}=oldFoyer
    wall(0,m-glass);wall(m+glass,f.len)
    f.face(k.stucco,m,(h+ceiling)/2,0,glass*2,h-ceiling,color,3.71)
  }else wall(0,f.len)
  f.box(k.g,m,h-.44,.115,f.len+.311,.18,.359,'#9e9a91')
  f.box(k.stucco,m,h-.25,.121,f.len+.373,.311,.458,porcelain,2.513)
  f.box(k.g,m,h-.042,-.029,f.len+.135,.106,.399,'#ada99f')
  if(tower){
    f.box(k.g,m,h-.791,.153,f.len+.342,.162,.538,ivory)
    f.box(k.g,m,h-.911,.062,f.len+.168,.093,.338,'#726f6b')
  }
  windows(k,hall,face,f)
  if(porch)gatePorch(k,f,hall,porch)
}
function roofFinish(k:Zone,hall:GateHall){
  const {f}=hall.side
  const face=new Front(f.a,f.b),{h,equipment}=gardenRoofs.find(q=>q.side===hall.side)!
  const length=f.w
  // Short battens divide a continuous waterproof sheet. These are flush
  // with the deck, so the only raised obstacles are the service units.
  for(const d of [-.32,-13.542]){
    face.box(k.g,length/2,h+.037,d,length,.069,.283,'#aeaaa1')
    face.box(k.g,length/2,h+.082,d,length,.039,.116,'#d6d1c8')
  }
  for(let u=2.54;u<length-1;u+=3.65){
    face.box(k.finish,u,h+.01,-6.975,.053,.017,12.784,'#57585a')
    face.box(k.finish,u+.044,h+.01,-6.975,.028,.017,12.784,'#9f9b94')
  }
  for(const {u,d,w,depth,height} of equipment){
    const y=h+height
    face.box(k.g,u,h+.106,d,w,.212,depth,'#94948f')
    face.box(k.g,u,h+height/2+.051,d,w-.198,height-.141,depth-.185,'#b5b5ac')
    face.box(k.g,u,y-.039,d,w,.07,depth,'#d1d0c9')
    for(const sign of [-1,1]){
      for(let i=0;i<4;i++)face.box(k.finish,u,y-.159-i*.089,d+sign*(depth/2-.085),w-.388,.048,.028,'#51575a')
    }
    const [x,,z]=face.at(u,0,d)
    k.g.disk(x,y,z,.49,'#545a5c',12)
    k.finish.disk(x,y+.015,z,.103,'#acafae',9)
    for(let j=0;j<5;j++)k.finish.box(x,y+.011,z,.916,.012,.033,'#acada9',Math.PI*j/5)
    k.shadow.flat(x,h+.011,z,w+1.5,depth+1.5,'#171b1f',face.yaw)
  }
}
export function gateBuildings(shops:ShopKit){
  for(const hall of gateHalls)for(const nearAxis of [true,false]){
    const {f}=nearAxis?hall.main:hall.side
    shops.zone(new Front(f.a,f.b),k=>{
      function inZone(section:string){
        return (section==='tower'||section==='link')===nearAxis
      }
      for(const {p,h,section} of hall.parts)if(inZone(section)){
        k.stucco.floor(p,h,section==='spine'?'#727474':section==='return'?'#747171':'#756660',3.78)
      }
      for(const wall of hall.faces)if(inZone(wall.wing.section))exterior(k,hall,wall)
      if(!nearAxis){courtMarkings(k,hall);roofFinish(k,hall)}
    },nearAxis?68:87)
  }
  return elevenInterior(shops)
}
