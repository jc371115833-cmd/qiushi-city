import type {Batch,Geo,P3} from '../core/mesh'
import type {Surfaces} from '../core/surfaces'
import {fieldPoint as pt} from '../../world/sports/athletics'
import {storeAt,storeYaw,shedGrid,cagePosts,southEdge,racks,poles} from '../../world/sports/fieldBoundary'
import {sin} from '../../math'

const silver='#a4aba8',forest='#35534b',yellow='#dabe56'
function field(u:number,v:number,h:number):P3{
  const [x,z]=pt(u,v)
  return [x,h,z]
}
function racksAndMasts(iron:Geo){
  for(const v of racks){
    const u=southEdge+.846
    for(let i=0;i<=6;i++){
      const a=v+(i-3)*1.006
      iron.pole(...field(u,a,.02),.056,.048,2.371,i===0||i===6?forest:yellow,6)
      iron.pole(...field(u,a,.021),.087,.083,.201,forest,7)
    }
    for(let j=0;j<10;j++){
      const h=.29+.229*j
      iron.rod(field(u,v-3.04,h),field(u,v+3.04,h),.042,.042,yellow,5)
    }
  }
  for(const [i,v] of poles.entries()){
    const u=southEdge-1.075,y=i===1?10.44:9.74
    iron.pole(...field(u,v,.014),.197,.177,.258,'#a6a89c',10)
    iron.pole(...field(u,v,.194),.086,.036,y,silver,10)
    iron.pole(...field(u,v,.18+y),.122,.093,.168,'#ddce80',8)
    iron.rod(field(u+.117,v,.387),field(u+.03,v,y),.011,.011,'#666a6a',5)
  }
}
function discus(iron:Geo,fence:Geo){
  const screen='#424c4d'
  for(const [i,[x,z]] of cagePosts.entries()){
    const h=5.447
    iron.pole(...field(x,z,.058),.082,.064,h,screen,7)
    iron.pole(...field(x,z,.054),.147,.123,.156,silver,7)
    if(!i)continue
    const [a,b]=cagePosts[i-1]
    for(const y of [.274,h])iron.rod(field(x,z,y),field(a,b,y),.046,.046,screen,5)
    // A little slack between the upright tubes.
    const piece=(k:number,y:number)=>field(a+(x-a)*k+.064*sin(k*3.142),b+(z-b)*k,y-.093*sin(k*3.142))
    for(let j=0;j<4;j++){
      const l=j/4,r=(j+1)/4
      fence.quad(piece(l,.201),piece(r,.201),piece(r,h),piece(l,h),screen,[l*5,0,r*5,6])
    }
  }
}

function storeroom(b:Batch,s:Surfaces,fence:Geo){
  const g=b.get(s.plain),m=b.get(s.metal),glass=b.get(s.glass)
  const beige='#dcc38e',eave='#e1cb9b',grey='#a4a99f'
  // The facade faces infield. Local x is tangent to the bend and d is
  // radial, so the long side of a box is ninety degrees from the radius.
  const box=(geo:Geo,u:number,h:number,d:number,w:number,y:number,k:number,c:string)=>{
    const [x,z]=storeAt(u,d)
    geo.box(x,h,z,w,y,k,c,-storeYaw-Math.PI/2)
  }
  const post=(u:number,h:number,d:number):P3=>{
    const [x,z]=storeAt(u,d);return [x,h,z]
  }
  box(g,.591,1.637,2.444,17.61,3.745,4.763,beige)
  box(g,.591,3.444,2.372,17.79,.433,4.983,eave)
  box(g,.591,.186,2.431,17.699,.569,4.881,'#99896a')
  box(g,.591,3.711,2.38,17.861,.081,5.106,grey)
  for(const u of [-8.104,-6.044,-3.956,-1.624,.523,2.771,4.904,7.097,9.217])
    box(g,u,1.607,-.036,.196,3.38,.308,eave)
  for(const x of [-7.021,-2.798,1.632,6.055]){
    box(g,x,1.272,-.092,1.876,2.662,.237,'#efe4cf')
    box(g,x,2.356,-.311,2.092,.08,.771,eave)
    if(x===-7.021||x===1.632){
      box(g,x,1.144,-.238,1.647,2.374,.072,forest)
      for(const side of [-1,1])box(m,x+side*.391,1.044,-.291,.768,2.028,.044,x<0?'#c4c2b8':'#68928c')
      for(let i=0;i<9;i++)box(m,x+(i-4)*.166,2.194,-.307,.027,.246,.043,grey)
    }else{
      box(glass,x,1.46,-.231,1.705,1.221,.074,'#375056')
      for(let j=0;j<13;j++){
        const a=x+(j-6)*.142
        m.rod(post(a,.848,-.383),post(a,2.121,-.383),.017,.017,forest,4)
        m.rod(post(a,2.121,-.383),post(a,2.281,-.19),.017,.017,forest,4)
      }
      for(const h of [.821,1.52,2.122])box(m,x,h,-.393,1.796,.047,.034,forest)
    }
  }
  box(g,-.921,1.62,-.236,.536,.739,.049,'#48887f')
  for(let j=0;j<5;j++)box(g,-.923,1.83-.111*j,-.264,.362,.028,.019,'#c1cec8')
  // Canopy in front of the equipment store, with a separate mesh cage.
  box(g,4.612,4.166,-2.111,14.881,.282,6.02,'#dbd9c9')
  for(const d of [-4.963,-2.176,.412]){
    box(m,4.607,3.657,d,14.703,.121,.101,silver)
    for(let j=0;j<16;j++){
      const x=-2.687+.914*j
      m.rod(post(x,j%2?3.66:4.08,d),post(x+.914,j%2?4.08:3.66,d),.047,.047,silver,5)
    }
  }
  for(const [i,u] of shedGrid.entries()){
    box(m,u,1.937,-4.467,.112,4.191,.129,silver)
    box(m,u,3.62,-2.143,.113,.099,5.831,silver)
    if(i>=2){
      const a=shedGrid[i-1]
      fence.quad(post(a,.172,-4.48),post(u,.172,-4.48),post(u,2.132,-4.48),post(a,2.132,-4.48),silver,[0,0,4.174,2.62])
      for(const h of [.184,2.124])m.rod(post(a,h,-4.484),post(u,h,-4.484),.043,.043,silver,6)
    }
  }
  for(const x of [1.016,11.83]){
    fence.quad(post(x,.086,0),post(x,.086,-4.467),post(x,2.131,-4.467),post(x,2.131,0),silver,[0,0,5,2.56])
    m.rod(post(x,2.123,.07),post(x,2.123,-4.488),.04,.04,silver,6)
  }
  for(let j=0;j<8;j++){
    const x=2.52+.775*j
    for(const side of [-1,1]){
      box(m,x,.412,-2.26+side*.557,.053,.815,.05,white)
      box(m,x,.114,-2.26+side*.557,.632,.061,.081,grey)
    }
    box(m,x,.844,-2.26,.043,.079,1.23,white)
  }
  for(let j=0;j<5;j++)box(g,9.795,.193+j*.191,-2.458,2.544,.165,1.737,'#b5894e')
}
const white='#e3e6dc'
export function boundaryEquipment(b:Batch,s:Surfaces,fence:Geo){
  const iron=b.get(s.metal)
  racksAndMasts(iron);discus(iron,fence);storeroom(b,s,fence)
}
