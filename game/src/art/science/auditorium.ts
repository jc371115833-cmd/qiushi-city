import * as T from 'three'
import {Batch} from '../core/mesh'
import {Front} from '../core/front'
import type {Surfaces} from '../core/surfaces'
import {lectureFinish,linen,brass,wood,mahogany} from './lectureFinish'
import {lectureStage} from './lectureStage'
import {auditoriumSeats} from './auditoriumSeats'
import {roomHalf,hallDoor,terrace,fanD} from '../../world/buildings/scienceHall'
import {sin,cos,rng} from '../../math'

export function auditorium(s:Surfaces){
  const root=new T.Group(),b=new Batch(),mat=lectureFinish(),r=rng(117)
  const g=b.get(mat.plain),lit=b.get(s.lit)
  auditoriumSeats(s,root,b)
  const screen=lectureStage(s,b,root)
  // Staggered acoustic panels, timber plinth and a narrow cove for the
  // lamps around three sides. The rear door continues into the lobby.
  const panel=(f:Front,rear=false)=>{
    const y=rear?terrace:0
    const back=rear?-.124:-.016
    f.box(g,f.len/2,(9.44+y)/2,back-.142,f.len,9.44-y,.284,'#9f8d77')
    const n=Math.round(f.len/1.169),w=f.len/n
    for(let j=0;j<n;j++){
      const u=(j+.5)*w,base=rear?terrace:Math.max(.861,2.309-.103*(f.bz<0?u:f.len-u))
      for(let i=0;i<7;i++){
        const bottom=Math.max(base+.837,i*1.31+(j%2===1?.785:.128))
        const top=Math.min(8.794,(i+1)*1.31+(j%2===1?.785:.128))
        if(top<=bottom+.02)continue
        f.box(g,u,(bottom+top)/2,back+.006,w-.014,top-bottom-.011,.052+r()*.06,r()>.47?'#e7dac6':'#e9ddc9')
      }
      f.box(g,u,base-.224,back+.005,w,2.041,.177,mahogany)
      f.box(g,u,base+.827,back+.064,w,.103,.071,wood)
      f.box(g,u,base+.796,back+.114,w,.023,.023,brass)
      if(j%2===0)lit.pole(...f.at(u,8.682,.303),.096,.096,.05,'#fff0cc',13)
    }
    f.box(g,f.len/2,8.974,.133,f.len,.497,.613,'#ded1b8')
    f.box(g,f.len/2,9.217,.432,f.len,.092,.128,wood)
    f.box(g,f.len/2,8.718,.364,f.len,.058,.078,brass)
  }
  const a=roomHalf,d=hallDoor+.245
  panel(new Front([-a,-d],[-a,-35.43]))
  panel(new Front([a,-35.43],[a,-d]))
  panel(new Front([a,-d],[1.396,-d]),true)
  panel(new Front([-1.396,-d],[-a,-d]),true)
  g.box(0,7.169,-hallDoor,2.893,4.76,.257,linen)
  g.box(0,5.118,-d+.073,3.053,.714,.105,mahogany)
  const out=new Front([a,-d],[-a,-d])
  out.panel(root,a,5.235,.041,1.168,.284,'安 全 出 口',{color:'#e7ffdf',bg:'#0c744e',emissive:1.27,width:256})
  out.box(g,a-4.31,5.518,.012,2.533,1.227,.151,wood)
  out.box(g,a-4.31,5.517,.107,2.386,1.083,.121,'#374348')
  out.box(g,a-4.31,5.496,.169,2.337,.047,.04,'#716953')
  out.box(g,a-4.31,5.498,.169,.054,1.064,.04,'#716953')
  g.box(0,9.632,-22.75,2*a+.06,.438,28.74,'#e9e2d9')
  for(let i=0;i<8;i++){
    const radius=16+i*2.57,n=Math.round(2*Math.asin(10.11/radius)*radius/1.63)
    for(let j=0;j<=n;j++){
      const q=(j/n-.5)*2*Math.asin(10.11/radius)
      const x=radius*sin(q),z=-fanD+radius*cos(q)
      g.pole(x,9.364,z,.142,.142,.06,'#b69671',13)
      lit.pole(x,9.347,z,.115,.115,.017,'#fff5e1',13)
      if(j===3&&i%2===0||j===n-3&&i%2!==0){
        g.box(x+.422,9.391,z+.614,.75,.067,.48,'#c1b7ab',q)
        for(let m=0;m<5;m++)g.box(x+.422+.061*sin(q)*m,9.351,z+.496+.061*cos(q)*m,.573,.021,.039,'#756f6a',q)
      }
    }
  }
  // A short drop keeps the projector above the sightline of the last row.
  g.pole(0,7.858,-22.961,.065,.065,1.614,'#bbb5ac')
  g.box(0,7.799,-22.961,.961,.344,.632,'#29282b')
  g.box(0,7.988,-22.961,.723,.062,.498,'#d0cabf')
  g.rod([-.221,7.826,-23.368],[-.221,7.826,-23.206],.119,.121,'#171923',13)
  lit.rod([-.221,7.826,-23.371],[-.221,7.826,-23.35],.092,.092,'#dbf3ff',12)
  lit.box(.391,7.844,-22.632,.034,.027,.01,'#66ffbc')
  b.finish(root,false)
  const door=new T.Group(),joinery=new Batch(),leaves=joinery.get(mat.plain)
  for(const sign of [-1,1]){
    const u=sign*.681
    leaves.box(u,terrace+1.239,-hallDoor+.017,1.356,2.478,.132,mahogany)
    for(const h of [.646,1.858]){
      leaves.box(u,terrace+h,-hallDoor-.064,1.134,1.034,.056,wood)
      leaves.box(u,terrace+h,-hallDoor-.097,1.072,.961,.026,'#763831')
    }
    leaves.pole(sign*.169,terrace+.853,-hallDoor-.181,.022,.022,.539,brass)
  }
  joinery.finish(door,false)
  root.add(door)
  return {root,screen,door}
}
