import type {Zone} from '../retail/shopfront'
import type {Front} from '../core/front'

// Aluminium casements use the day/night glazing atlas already shared by campus shops.
export function labGlass(f:Front,k:Zone,u:number,y:number,d:number,w:number,h:number,small=false,color='#eff4f3'){
  const i=(Math.abs(Math.floor(13*u+5*y+22*d))%8),v=small?.001:.501
  k.pane.quad(f.at(u-w/2,y-h/2,d),f.at(u+w/2,y-h/2,d),f.at(u+w/2,y+h/2,d),f.at(u-w/2,y+h/2,d),
    color,[i/8+.001,v,(i+1)/8-.001,v+.498])
}
export function framedGlass(f:Front,k:Zone,u:number,y:number,d:number,w:number,h:number,frame='#575a55'){
  f.face(k.g,u,y,d+.017,w+.116,h+.14,frame)
  labGlass(f,k,u,y,d+.034,w,h,w<1.99)
  f.box(k.finish,u,y-h/2-.039,d+.076,w+.155,.084,.176,'#ceccc2')
  f.box(k.finish,u,y+h/2+.034,d+.076,w+.155,.069,.17,'#77776e')
}
export function labRibbon(f:Front,k:Zone,left:number,right:number,y:number,d:number,h:number,count:number,
  shade='#e1e8e8',mullion='#a7abaa'){
  const w=(right-left)/count
  f.face(k.g,(left+right)/2,y,d+.014,right-left+.12,h+.15,'#3b4143')
  for(let i=0;i<count;i++){
    labGlass(f,k,left+(i+.5)*w,y,d+.034,w-.03,h,w<1.88,shade)
    f.box(k.finish,left+i*w,y,d+.081,.066,h+.097,.137,mullion)
  }
  f.box(k.finish,right,y,d+.081,.065,h+.097,.137,mullion)
  for(const sign of [-1,1])f.box(k.g,(left+right)/2,y+sign*(h/2+.04),d+.06,right-left+.18,.089,.157,mullion)
}
// Lightweight steel tie rods below a laminated street canopy.
export function glassMarquise(f:Front,k:Zone,a:number,b:number,h:number,d:number,len:number,bays:number){
  const w=(b-a)/bays,alu='#47535b'
  f.box(k.steel,(a+b)/2,h-.041,d+len,b-a+.14,.169,.087,alu)
  for(let i=0;i<=bays;i++){
    const u=a+i*w
    f.box(k.steel,u,h-.084,d+len/2,.088,.137,len,alu)
    f.line(k.metal,[u,h+.922,d-.052],[u,h,d+len-.374],.025,'#a8aeac')
    f.box(k.metal,u,h+.926,d,.117,.196,.141,alu)
    if(i===bays)break
    const r=w/3
    for(let j=0;j<3;j++){
      const t=u+r*j
      k.clear.quad(f.at(t,h,d+len),f.at(t+r-.026,h,d+len),f.at(t+r-.026,h,d),f.at(t,h,d),'#67a896')
      if(j)f.box(k.metal,t,h,d+len/2,.033,.038,len,'#668a83')
    }
  }
}
