import {blade,officeEntry,officeWing,officePitch} from '../../world/buildings/administration'
import type {GateEntry} from '../../world/buildings/teachingEntry'
import {aircon,letters,type Zone} from '../retail/shopfront'
import type {Front} from '../core/front'
import {levelWork} from './labEntry'
import {porchWorks} from './gatePorch'
import {labGlass} from './labGlass'

const ivory='#ddd9ce',chalk='#efeee7',shade='#8b8a80',zinc='#b5b6b0'

// Keep the full-depth fins. The sun shades cast a comb of shadows into
// the window recesses, visible especially at the oblique courtyard view.
export function briseSoleil(k:Zone,f:Front){
  const {pitch,edge,depth,w,base}=blade
  const {m,half,soffit}=officeEntry
  const h=officeWing.h-.37,right=edge+7*pitch
  const span=right-edge+w
  f.face(k.stucco,m,h*.5,.008,span,h,ivory,2.61)
  for(let i=0;i<=7;i++){
    const x=edge+pitch*i
    const low=Math.abs(x-m)<half-.1?soffit:0
    f.box(k.stucco,x,(h+low)*.5,depth*.5,w,h-low,depth,ivory,2.71)
    f.face(k.finish,x+.061,(h+low)*.5,depth+.008,.037,h-low,'#d2cfc3')
  }
  for(let j=0;j<officeWing.levels;j++){
    const y=j*officePitch+2.138
    for(let i=0;i<7;i++){
      const u=edge+pitch*(i+.5)
      if(j===0&&Math.abs(u-m)<half)continue
      const w=pitch-1.014,height=1.837
      f.face(k.g,u,y,.035,w+.232,height+.197,'#5c5a50')
      labGlass(f,k,u,y,.053,w,height,false,'#e9eae3')
      f.box(k.finish,u,y-height*.5-.039,.126,w+.168,.102,.256,chalk)
      for(const dx of [-1,0,1])
        f.box(k.finish,u+w*.5*dx,y,.088,dx?.092:.058,height+.137,.11,zinc)
      f.box(k.finish,u,y+.423,.091,w,.067,.108,zinc)
      for(let t=0;t<4;t++)
        f.box(k.finish,u,y+1.081,.334+.211*t,pitch-.257,.102,.119,'#a19e92')
      if(j%2&&(i+3*j)%4===1){
        const x=u+(j%2?.48:-.481)
        aircon(f,k,x,y-1.367,.339,.924)
        f.line(k.little,[x-.451,y-1.304,.328],[x-.698,y-.753,.107],.023,zinc)
      }
    }
  }
  const band=base+officePitch
  for(const y of [band,band+2*officePitch]){
    f.box(k.stucco,m,y,depth*.5,span+.072,1.202,depth+.133,'#cecbbf',2.725)
    f.box(k.g,m,y+.58,depth+.045,span+.144,.077,.161,chalk)
    f.box(k.g,m,y-.571,depth+.031,span+.089,.071,.159,shade)
    // Thin run marks under the joints in the older coping.
    for(let i=0;i<43;i++){
      const u=edge+.312+i*.537
      const l=.108+.361*Math.abs(Math.sin(i*7.735))
      f.face(k.little,u,y+.534-l*.5,depth+.074,.026+(i%4)*.013,l,i%3?'#bbb8af':'#a9a699')
    }
  }
  letters(f,k,m,band-.03,depth+.096,5.352,.859,'行政楼','#3c3732','#221e1c','700',.59)
  for(const u of [edge-.369,right+.369]){
    f.line(k.finish,[u,.21,.159],[u,h-.177,.159],.082,zinc,8)
    for(let i=0;i<6;i++)f.box(k.little,u,.876+i*officePitch,.115,.214,.077,.292,shade)
  }
}

export function officePorch(k:Zone,f:Front,e:GateEntry){
  const {datum,m,half,top,projection,soffit,slab}=e
  levelWork(k,datum,()=>{
    porchWorks(k,f,e)
    const x=m-half+.443
    f.box(k.steel,x,top+1.877,.293,.604,.779,.062,zinc)
    f.panel(k.signs,x,top+1.877,.33,.529,.69,'13',{bg:'#234361',color:'#f8edd2',sub:'YUQUAN',width:144})
    if(e===officeEntry){
      f.box(k.steel,m+half-.452,top+1.548,.281,.371,2.056,.095,'#9d8263')
      f.panel(k.signs,m+half-.452,top+1.548,.335,.335,2.015,'第十三教学楼',{color:'#25292a',bg:'#d3b87b',vertical:true,width:96})
      for(let i=-3;i<=3;i++){
        const u=m+i*1.462
        f.box(k.finish,u,soffit+slab*.486,projection+.011,.018,slab-.181,.024,shade)
        f.box(k.metal,u,soffit-.193,.487,.128,.165,.327,'#605e57')
        f.box(k.bright,u,soffit-.187,.661,.099,.107,.048,'#fff1ba')
      }
    }else{
      letters(f,k,m,soffit+.194,projection+.033,3.18,.296,'第十三教学楼','#3b362d','#423c34')
    }
  })
}
