import type {Front} from '../core/front'
import type {Zone} from '../retail/shopfront'
import {labGlass} from '../teaching/labGlass'

const trim='#c1bcae',bronze='#534e46'
export function factoryWindow(k:Zone,f:Front,x:number,y:number,w:number,h:number,n:number,seed:number){
  const left=x-w/2,dx=w/n,paint=seed%5===1?'#77776c':trim
  f.face(k.g,x,y,.018,w+.172,h+.196,'#392f2c')
  for(let i=0;i<n;i++){
    const p=left+i*dx
    const tint=(seed+i)%6<3?'#a6b2ad':'#879997'
    labGlass(f,k,p+.5*dx,y,.036,dx-.036,h,true,tint)
    if(i)f.face(k.finish,p,y,.073,.049,h,paint)
  }
  for(const s of [-1,1]){
    f.box(k.finish,x+s*(w/2+.029),y,.067,.079,h+.113,.131,paint)
    f.box(k.g,x,y+s*(h/2+.06),.082,w+.219,.104,s<0?.251:.167,s<0?trim:bronze)
  }
  const rail=y+h*.274
  f.face(k.finish,x,rail,.092,w,.052,paint)
  if(seed%4===1){
    const l=left+w-dx+.024,r=left+w-.024,top=y+h*.5
    k.clear.quad(f.at(l,rail,.348),f.at(r,rail,.348),f.at(r,top,.094),f.at(l,top,.094),'#85a0a3')
    for(const u of [l,r])f.line(k.metal,[u,rail,.351],[u,top,.104],.021,trim,4)
    f.box(k.finish,(l+r)/2,rail,.341,r-l,.046,.041,paint)
  }
}
