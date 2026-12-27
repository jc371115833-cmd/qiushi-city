import * as T from 'three'
import {Batch,canvasMap,type Geo,type P3,shadow,tint,textPlate,tileTexture} from '../core/mesh'
import type {Surfaces} from '../core/surfaces'
import {sites,bronzeCourt as court,bronzeLevel,bronzeBase} from '../../world/survey'
import {rng,TAU,sin,cos,sample} from '../../math'

const {x,z}=sites.zhu

// The curb is measured relative to the same lawn datum as the walkable
// bronzeWalk() steps. A low, dark slab supports the existing fixed memorial.
function stonework(root:T.Group,b:Batch,k:Batch,s:Surfaces){
  const pale=b.get(s.masonry),trim=k.get(s.plain),metal=k.get(s.metal),r=rng(6078)
  const granite=tileTexture(canvasMap(256,256,c=>{
    c.fillStyle='#e5e6e1';c.fillRect(0,0,256,256)
    for(let i=0;i<9400;i++){
      c.fillStyle=i%4?'#2b404343':'#ffffee78'
      c.fillRect(r()*256,r()*256,.71+r()*1.2,.69+r())
    }
  }))
  const dark=new T.MeshPhongMaterial({map:granite,specular:0x666365,vertexColors:true,shininess:53})
  const slab=b.get(dark)
  for(let i=0;i<court.steps;i++){
    const d=court.front-i*court.tread,h=court.base+(i+1)*court.rise
    pale.box(x,h*.5,z+(d-court.back)/2,court.width,h,d+court.back,'#d7b7a6',0,1.78)
    trim.box(x,h-.044,z+d+.007,court.width,.087,.035,'#b49f8e')
    pale.box(x,h-.009,z+d,court.width+.032,.027,.096,'#edd3c6',0,1.03)
    for(let j=-3;j<=3;j++){
      trim.box(x+j*.895,h-.054,z+d+.032,.007,.081,.005,'#574637')
      trim.box(x+j*.895,h+.005,z+d-.18,.009,.003,.423,'#75675c')
    }
  }
  for(const sign of [-1,1])for(const offset of [-1,0,1]){
    trim.box(x+sign*2.318,bronzeLevel+.002,z+.219+offset*1.264,.983,.003,.007,'#80756a')
  }
  slab.box(x,bronzeLevel+.5*court.plinthH,z,court.plinthW,court.plinthH,court.plinthD,'#434a4b',0,.93)
  slab.box(x,bronzeBase-.013,z,court.plinthW+.006,.029,court.plinthD+.008,'#464d4c',0,.91)
  slab.box(x,bronzeLevel+.042,z,court.plinthW+.014,.081,court.plinthD+.013,'#303734',0,.92)
  for(let i=-1;i<=1;i++)trim.box(x+i*.949,bronzeBase+.002,z,.006,.003,court.plinthD,'#1f2827')
  const inscription=textPlate('竺 可 桢',.553,.253,{font:'"Microsoft YaHei", sans-serif',color:'#ffe3a3',
    sub:'(1890—1974)',emissive:.31,width:256})
  inscription.position.set(x,bronzeLevel+.227,z+court.plinthD*.5+.012)
  root.add(inscription)
  const contact=shadow(2.03,1.68);contact.position.set(x,bronzeBase+.007,z+.071);contact.rotation.x=-Math.PI/2
  root.add(contact)
  for(let j=0;j<3;j++){
    const d=z+1.174,u=x+1.075*(j-1)
    for(const off of [-.38,.38])metal.box(u+off,bronzeBase+.032,d,.036,.063,.112,'#373c3b')
    metal.box(u,bronzeBase+.081,d,.947,.069,.092,'#abafa7')
    trim.box(u,bronzeBase+.073,d+.049,.925,.025,.008,'#6d7777')
    k.get(s.lit).box(u,bronzeBase+.118,d,.898,.006,.063,'#f8d6a8')
  }
  // A square-paver approach dissolving into grass, visible in the
  // earlier full-height views, between the two low evergreen borders.
  for(let i=0;i<10;i++)for(let j=-6;j<=6;j++){
    if(i>2&&Math.abs(j)>1&&r()<(i-1)*.109)continue
    const u=x+.439*j,d=z+court.front+.218+i*.435
    pale.box(u,.042+r()*.004,d,.431,.033,.427,sample(r,['#ddc8b2','#cfb7a6','#e3ceb8','#d3c0ae']),0,1.02)
  }
  return dark
}

// Overlapping trimmed shrubs, cut to a common level. Uneven edges, gaps
// close to the soil and a few taller sprays remain after trimming.
function planting(screen:Geo,plants:Geo,low:Geo,sprays:Geo){
  const r=rng(738137)
  const flat=(u:number,y:number,d:number,w:number,h:number,l:number,c:string,tufts:number)=>{
    screen.box(u,y+h*.5,d,w,h,l,c,0,1.362)
    for(let j=0;j<tufts;j++){
      const a=r(),b=r(),side=j%5
      const xx=side===1?1:side===2?0:a,zz=side===3?1:side===4?0:b
      const yy=side===0?1:r()
      const size=.071+.11*r()
      const px=u+(xx-.5)*(w-.046),pz=d+(zz-.5)*(l-.046)
      plants.ellipsoid(px,y+yy*h,pz,size,.064+r()*.052,size*.81,tint(c,.68+r()*.71),6,3)
    }
  }
  low.box(x,.169,z-2.317,7.483,.278,1.642,'#363934')
  flat(x,bronzeLevel+.076,z-2.361,6.877,court.screen-bronzeLevel-.076,1.035,'#557634',163)
  for(let i=-3;i<=3;i++){
    const u=x+i*.962
    low.pole(u,.286,z-2.359,.093,.082,.495,'#574b36',8)
    screen.ellipsoid(u,1.648,z-2.338,.614,1.543,.604,'#507133',13,7)
  }
  flat(x,.256,z-1.91,7.267,.487,.533,'#8b9e42',44)
  for(const sign of [-1,1]){
    const t=(n:number)=>x+n*sign
    flat(t(4.42),.094,z-.823,1.61,.597,1.491,'#aabd5d',38)
    flat(t(3.996),.074,z+.279,2.021,.451,.611,'#803d46',29)
    flat(t(3.384),.092,z+1.83,.986,.282,3.016,'#7e8d37',28)
    flat(t(4.197),.082,z+1.807,.536,.37,2.76,'#78343f',32)
    for(let j=0;j<16;j++){
      const a=t(2.944+r()*1.144),v=z+4.401+r()*.417
      plants.ellipsoid(a,.182,v,.172,.157,.236,'#809447',6,3)
    }
    for(const [u,v,size] of [[7.113,-7.338,1.338],[9.876,-8.209,1.741],[13.431,-9.814,1.393]]){
      low.pole(t(u),0,z+v,.101,.087,.771,'#504633',7)
      screen.ellipsoid(t(u),size*.719,z+v,size,size*.546,size*.89,'#4c7030',12,8)
      for(let i=0;i<20;i++){
        const a=TAU*i/20
        plants.ellipsoid(t(u)+size*.741*sin(a),.692*size+r()*.282,z+v+size*.696*cos(a),.328,.382,.35,
          tint('#577e36',.614+.737*r()),6,4)
      }
    }
  }
  // Planted pots from the anniversary photos; use asymmetric heads
  // and a few small leaves to break up the low silhouette.
  for(const sign of [-1,1])for(let i=0;i<7;i++){
    const u=x+sign*(2.518+(i%2)*.191),v=z+1.892-.466*i
    low.pole(u,bronzeLevel,v,.112,.169,.235,'#ad633d',10)
    low.pole(u,bronzeLevel+.212,v,.179,.178,.043,'#b97442',10)
    low.pole(u,bronzeLevel+.254,v,.154,.152,.007,'#463425',9)
    plants.ellipsoid(u,bronzeLevel+.342,v,.237,.177,.26,'#64963c',8,5)
    const petals=['#dc6387','#ec917f','#ece4b0','#d8556c','#ed9cb6','#d65337','#f2bda2']
    for(let j=0;j<13;j++){
      const t=r()*TAU,R=.19*Math.sqrt(r()),px=u+cos(t)*R,pz=v+sin(t)*R
      const h=bronzeLevel+.499-R*.458+r()*.06,c=petals[(i+(j%6?0:1))%petals.length]
      const pt=(a:number):P3=>[px+.05*sin(a),h+.029,pz+.053*cos(a)]
      for(let l=0;l<5;l++)sprays.tri([px,h,pz],pt(t+l*TAU/5),pt(t+(l+1)*TAU/5),tint(c,.67+.52*r()))
    }
  }
}

export function libraryGarden(s:Surfaces){
  const outer=new T.Group(),fine=new T.Group(),far=new Batch(),near=new Batch()
  const granite=stonework(fine,far,near,s)
  planting(far.get(s.bushes),near.get(s.bushes),far.get(s.plain),near.get(s.plain))
  far.finish(outer);near.finish(fine)
  return {outer,fine,update(a:number,b:number,night:number){
    const q=(x-a)**2+(z-b)**2
    outer.visible=q<279**2;fine.visible=q<63**2
    granite.emissive.setRGB(.018,.022,.024).multiplyScalar(night)
  }}
}
