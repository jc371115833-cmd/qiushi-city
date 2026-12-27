import type {Geo,P3} from '../core/mesh'
import {tint} from '../core/mesh'
import {rng} from '../../math'
import {mainDepth as depth,length,eave,ridge,sideWings,court} from '../../world/dining/fourth'

const light='#d1d3cc',edge='#737872',slate='#9b9e9a'

// The hipped roof runs from the hospital end towards the tennis courts.
// The other side of the block is a lower set of roofs enclosing an open well.
export function hallRoof(g:Geo,r:Geo){
  const left=-.619,right=length+.613,a=.619,b=-depth-.639
  const z=-depth*.5,i=left+a-z,j=right-a+z
  const sw:P3=[left,eave,a],se:P3=[right,eave,a],ne:P3=[right,eave,b],nw:P3=[left,eave,b]
  const l:P3=[i,ridge,z],h:P3=[j,ridge,z]
  g.quad(sw,se,h,l,'#c8cbca');g.quad(ne,nw,l,h,'#bbc2c2')
  g.tri(nw,sw,l,'#bcc1bc');g.tri(se,ne,h,'#d4d6d2')
  g.box(length/2,eave-.134,z,right-left,.266,a-b,'#727976')
  g.box(length/2,eave-.231,z,right-left+.229,.099,a-b+.219,light)
  for(const [u,v] of [[sw,l],[se,h],[ne,h],[nw,l],[l,h]])g.rod(u,v,.107,.107,slate,7)
  const lines=(u:number,v:number,p:number,m:number,sgn:number,side:boolean)=>{
    const pos=(x:number,y:number,z:number):P3=>side?[z,y,x]:[x,y,z]
    for(let x=u+.21;x<v-.041;x+=.437){
      const run=Math.min(x-u,v-x,m)
      r.rod(pos(x,eave+.012,p),pos(x,eave+.012+(ridge-eave)*run/m,p+run*sgn),.026,.026,'#a5adad',4,false)
    }
  }
  lines(left,right,a,a-z,-1,false);lines(left,right,b,z-b,1,false)
  lines(b,a,left,a-z,1,true);lines(b,a,right,a-z,-1,true)
  for(const u of [.426,7.496,19.55,31.618,43.674,length-.369]){
    r.pole(u,.012,.21,.067,.067,eave-.109,'#9da5a3',7)
    for(const h of [.41,2.78,5.24,7.723])r.box(u,h,.183,.167,.036,.185,'#79837f')
  }
}

export function serviceCourt(g:Geo,r:Geo,pane:Geo){
  const random=rng(1996)
  // Draw windows only on exposed sides. Keep the open courtyard unroofed.
  const wall=(u:number,d:number,dx:number,dd:number,h:number,levels=2)=>{
    const w=Math.hypot(dx,dd),n=Math.max(1,Math.round(w/3.568)),pitch=w/n
    const t=dx/w,p=dd/w
    const block=(b:Geo,l:number,y:number,z:number,k:number,j:number,v:number,c:string)=>{
      b.box(u+t*l+p*z,y,-d-p*l+t*z,Math.abs(t)*k+Math.abs(p)*v,j,Math.abs(p)*k+Math.abs(t)*v,c)
    }
    block(g,w/2,.344,.046,w,.667,.092,'#8e918d')
    block(g,w/2,h-.332,.058,w,.142,.117,'#c4c7bf')
    for(let i=0;i<n;i++){
      const x=(i+.5)*pitch,span=Math.min(pitch*.644,2.417)
      for(let k=0;k<levels;k++){
        const y=h*(k+.548)/levels
        if(!k&&(i===2||i===n-2)&&levels===2&&w>18){
          block(g,x,1.305,.075,2.361,2.688,.152,'#565f61')
          block(r,x,1.26,.163,.044,2.505,.053,light)
          block(r,x,2.697,.436,2.647,.122,.961,'#a2aaa4')
          for(const side of [-1,1])block(r,x+side*.512,1.81,.154,.742,.749,.049,'#2c3a43')
        }else{
          block(g,x,y,.036,span+.139,1.829,.097,edge)
          block(pane,x,y,.109,span,1.725,.042,random()>.72?'#58646b':'#364751')
          block(r,x,y-.919,.167,span+.288,.113,.396,'#a5aaa4')
          block(r,x,y+.353,.158,span,.062,.058,light)
          for(const s of [-1,1])block(r,x+s*.179*span,y,.159,.061,1.747,.051,light)
          if(k&&random()>.52){
            block(r,x+.806,y-1.357,.328,.893,.56,.497,'#d6d6c9')
            for(let j=-2;j<=2;j++)block(r,x+.801,y-1.366+j*.076,.586,.728,.028,.023,'#5b6263')
          }
        }
      }
    }
  }
  for(const q of sideWings){
    const {west:l,east:t,south:a,north:b,h}=q,w=t-l,d=b-a
    g.box((l+t)/2,h/2,-(a+b)/2,w-.008,h,d-.008,tint('#d2cabc',.937+random()*.082))
    g.box((l+t)/2,h+.041,-(a+b)/2,w+.125,.147,d+.112,'#91938c')
    for(const x of [l+.084,t-.084])g.box(x,h+.143,-(a+b)/2,.156,.318,d,'#d1cabd')
    for(const k of [a+.083,b-.083])g.box((l+t)/2,h+.14,-k,w,.329,.164,'#d6d1c5')
    if(l<1)wall(l,b,0,a-b,h,h<6?1:2)
    if(t>49)wall(t,a,0,d,h)
    if(b>60)wall(t,b,-w,0,h,h<6?1:2)
    if(w>8){
      const x=l+.34*w,v=-a-.35*d
      g.box(x,h+.585,v,3.96,1.07,2.26,'#c1bfab')
      for(let i=-2;i<=2;i++)r.box(x,h+.545+i*.139,v+1.143,3.416,.067,.135,'#727574')
      r.rod([x,h+.41,v],[x+3.531,h+.41,v],.204,.204,'#a39e92',8)
    }
  }
  const {west:l,east:t,south:a,north:b}=court
  wall(t,a,l-t,0,eave);wall(l,b,t-l,0,8.229)
  wall(l,a,0,b-a,7.465);wall(t,b,0,a-b,7.883)
  g.box((l+t)/2,.013,-(a+b)/2,t-l,.078,b-a,'#b1a899')
  for(let x=l+.758;x<t;x+=.846)r.box(x,.055,-(a+b)/2,.022,.008,b-a,'#888477')
  for(let j=a+.768;j<b;j+=.846)r.box((l+t)/2,.055,-j,t-l,.008,.022,'#888477')
}

const frame='#303a40'
export function longWindows(g:Geo,r:Geo,glass:Geo,deck:number){
  const n=17,pitch=length/n
  for(const k of [0,1]){
    const y=k?deck:0,h=k?eave-deck:deck,sill=k?.241:.975,head=k?3.625:3.095
    const top=h-head,hh=head-sill,centre=y+(head+sill)/2
    g.box(length/2,y+sill*.5,-.16,length,sill,.341,'#dfdace')
    g.box(length/2,y+head+top/2,-.159,length,top,.344,'#dbd8ce')
    for(let i=0;i<n;i++){
      const u=(i+.5)*pitch,w=pitch-.412
      g.box(u-pitch*.5,y+h/2,-.143,.423,h,.374,'#e3ded1')
      glass.box(u,centre,-.123,w,hh,.023,'#9cb0b5')
      for(const sign of [-1,1]){
        g.box(u+sign*(w*.5-.032),centre,-.138,.072,hh,.183,frame)
        r.box(u+sign*w*.17,centre,-.113,.046,hh,.104,frame)
        g.box(u,y+(sign>0?head-.044:sill+.042),-.135,w,.099,.151,frame)
      }
      r.box(u,y+sill-.011,-.081,w+.107,.054,.528,light)
      if(!k)r.box(u,y+head-.481,-.113,w,.058,.111,frame)
      if(k)r.box(u,deck+.921,-.301,.041,.892,.066,'#746f65')
    }
    if(k)r.box(length/2,y+1.111,-.343,length,.072,.071,'#766044')
  }
  g.box(length-.117,eave/2,-.133,.253,eave,.386,'#e3ded1')
  g.box(length/2,deck-.187,-.027,length,.383,.353,'#b3aca1')
  for(const y of [.26,deck-.42,eave-.571])r.box(length*.5,y,.048,length,.082,.141,'#9f9b8e')
}