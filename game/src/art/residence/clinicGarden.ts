import {cos,sin,rng} from '../../math'
import {contact,type Zone} from '../retail/shopfront'
import type {Front} from '../core/front'
import {spray} from '../landscape/foliage'

// Glazed planter with a tapered rim. The close leaves follow arched stems
// and spread to either side, instead of filling a single sphere.
export function clinicPot(f:Front,k:Zone,u:number,d:number,y:number,size:number){
  const stem='#55734a',r=rng(355+Math.round(u*312)),a=(i:number,h:number,w:number)=>f.at(u+w*cos(i)*size,y+h*size,d+w*sin(i)*size)
  const [x,,z]=f.at(u,y,d)
  const ring=(h:number,l:number,b:number,t:number,tint:string)=>k.finish.pole(x,y+h*size,z,b*size,t*size,l*size,tint,17)
  ring(.012,.083,.283,.292,'#6d655c')
  ring(.069,.493,.268,.379,'#aca18c')
  ring(.293,.037,.331,.34,'#928068')
  ring(.512,.092,.392,.401,'#d5c7aa')
  ring(.603,.009,.348,.348,'#463624')
  contact(f,k,u,y+.048,d,1.362*size,1.257*size)
  for(let i=0;i<22;i++){
    const ang=i*2.399963,ratio=i/22,w=.157+.473*ratio
    const h=1.54-ratio*.521+.18*r()
    const base=a(ang,.604,.094),joint=a(ang,h*.757,w*.34),tip=a(ang,h-.209*ratio,w)
    k.finish.rod(base,joint,.014*size,.007*size,stem,4,false)
    k.finish.rod(joint,tip,.009*size,.004*size,stem,4,false)
    const b=ang-f.yaw,c=cos(b),s=sin(b)
    const tile=i%3?1:0,brightness=.8+.34*r()
    spray(k.sprigs,{center:a(ang,h*.894,w*.759),
      right:[-.264*s*size,0,.264*c*size],up:[.351*c*size,(.37-ratio*.296)*size,.351*s*size],
      normal:[c*.55,.835,s*.55],base:i%4?'#426a35':'#779454',brightness,tile,bend:.18})
    if(i%5===2){
      const flower=a(ang,h+.068,w*.978)
      k.little.ellipsoid(...flower,.06*size,.098*size,.059*size,'#f1e4c4',6,4)
    }
  }
}
