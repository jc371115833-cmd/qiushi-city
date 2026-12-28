import {cos,sin,rng,TAU} from '../../math'
import {bushes,cornerMaples} from '../../world/buildings/researchCourt'
import {contact,type Zone} from '../retail/shopfront'
import {spray} from '../landscape/foliage'
import type {P3} from '../core/mesh'
import type {Front} from '../core/front'

// Keep garden randomness local. Changing a leaf must not repopulate the rest of campus.
export function labGarden(k:Zone,f:Front){
  const r=rng(184103)
  const ball=(u:number,y:number,d:number,a:number,b:number,c:number,tone:string,n=7)=>{
    k.green.ellipsoid(...f.at(u,y,d),a,b,c,tone,n,n>8?6:4)
  }
  const leaves=(center:P3,a:number,w:number,tilt:number,tile:number,base:string,brightness:number)=>{
    const t=cos(tilt),norm=Math.sqrt(1+.49)
    spray(k.sprigs,{center,right:[cos(a)*w,0,-sin(a)*w],up:[-sin(a)*t*w,sin(tilt)*w,-cos(a)*t*w],
      normal:[.7*sin(a)/norm,1/norm,.7*cos(a)/norm],base,brightness,tile,bend:.178})
  }
  function pruned(u:number,d:number,w:number,h:number){
    ball(u,h*.629,d,w,h*.585,w*.942,'#4d7439',11)
    for(let j=0;j<33;j++){
      const b=j/33,angle=j*2.399,rad=Math.sqrt(1-b*b)*w*.989
      const spread=w*(.263+r()*.143)
      leaves(f.at(u+sin(angle)*rad,h*(.63+b*.579),d+cos(angle)*rad),
        angle+f.yaw,spread,1.518-b*1.291,j%2,j%2?'#92ad5c':'#71974e',.885+.24*b)
    }
  }
  for(const [i,{u,d}] of bushes.entries()){
    f.box(k.stucco,u,.081,d,3.413,.273,2.624,'#b7ac9b',1.92)
    f.box(k.finish,u,.197,d,3.31,.048,2.518,'#685344')
    for(const s of [-1,1])f.box(k.finish,u,.221,d+s*1.274,3.386,.075,.111,'#dbccba')
    for(let j=0;j<8;j++){
      const x=u-1.442+.411*j
      ball(x,.421,d+.76,.473,.347+.064*r(),.48,j%2?'#587735':'#577934')
    }
    const side=i%3===1?-1:1
    pruned(u-side*.372,d-.164,.951+.147*r(),1.463+.619*r())
    pruned(u+side*.941,d+.072,.528+.203*r(),.839+.371*r())
    contact(f,k,u,.049,d,5.17,4.653)
  }

  for(const [j,{u,d,scale}] of cornerMaples.entries()){
    const at=(x:number,y:number,z:number)=>f.at(u+x*scale,y*scale,d+z*scale)
    const foot=at(0,-.073,0),fork=at(-.178,.943,.072)
    const bark='#685246'
    k.finish.rod(foot,fork,.081*scale,.062*scale,bark,7)
    for(let i=0;i<6;i++){
      const alpha=i*2.399+j*1.95,x=cos(alpha),z=sin(alpha),t=.978+1.035*r()
      const joint=at(x*.477-.192,t,.332*z)
      k.finish.rod(fork,joint,.042*scale,.023*scale,bark,5)
      for(const spread of [-.54,.32]){
        const a=alpha+spread,b=cos(a)*(.878+r()*.368)-.19,c=sin(a)*1.096,h=t+.38+.934*r()
        const end=at(b,h,c)
        k.finish.rod(joint,end,.022*scale,.013*scale,bark,5)
        const tone=i%3?'#9e442c':'#c75b35'
        for(let l=0;l<6;l++){
          const angle=l*TAU/6+.448*r()
          const twig=at(b+.411*sin(angle),h+.355*(r()-.39),c+.411*cos(angle))
          k.finish.rod(end,twig,.014,.003,bark,4,false)
          leaves(twig,angle+f.yaw,(.477+.319*r())*scale,(l%2?.39:.91)+r()*.234,2,tone,.969+.4*r())
        }
      }
    }
    contact(f,k,u,.032,d,4.338,3.679)
  }
  // Small flowering shrubs at the return of the wall.
  for(let i=0;i<9;i++){
    const d=-1.738-i*.907,u=38.55+.311*r()
    ball(u,.487,d,.564,.594,.756,'#395f37')
    for(let j=0;j<8;j++){
      const h=.278+r()*.732,a=.436*Math.sqrt(1-(h-.487)**2)
      k.little.ellipsoid(...f.at(u+.409*r(),h,d+(r()-.5)*a*2),.056,.058,.064,j%2?'#c7354b':'#f1768b',4,3)
    }
  }
}
