import {cos,sin,TAU,rng} from '../../math'
import {around,gardenLights,hedge,jade,pond,topiary,vases} from '../../world/scenery/jadePond'
import {type Batch,type Geo,type P3,tint} from '../core/mesh'
import type {Surfaces} from '../core/surfaces'
import {spray} from './foliage'
import {jadeStone} from './jadeStone'

function coping(g:Geo){
  const next=rng(2481)
  const {outer,inner,lip,segments}=pond
  // Section around the ring, from the foot across the cap and down into the water.
  const section:[number,number,string][]=[
    [outer-.042,-.015,'#6b6b61'],[outer-.042,.087,'#726f67'],[outer-.099,.119,'#a6a69d'],
    [outer-.099,.394,'#96948b'],[outer-.119,.405,'#736f63'],[outer-.119,.443,'#646258'],
    [outer,.464,'#8e8b7f'],[outer,.526,'#acaba3'],[outer-.022,lip,'#cfcdc2'],
    [inner+.023,lip,'#c8c6bf'],[inner,.521,'#b6b3a9'],[inner,.453,'#867f73'],
    [inner+.061,.439,'#5b5b50'],[inner+.061,.399,'#79786a'],[inner+.061,.334,'#474b39']
  ]
  for(let i=0;i<segments*2;i++){
    const a=i*TAU/(2*segments),b=(i+1)*TAU/(2*segments)
    function corner(d:number,h:number,t:number):P3{
      const [x,z]=around(d,t)
      return [x,h,z]
    }
    const color=.9+next()*.166
    for(let j=1;j<section.length;j++){
      const [r,y]=section[j-1],[d,h,c]=section[j]
      const u=i*.62,v=u+.62,k=h===y?y+.62:h
      g.quad(corner(r,y,a),corner(r,y,b),corner(d,h,b),corner(d,h,a),tint(c,color),[u,y,v,k])
      if((j>=7&&j<=11)||i%2===0){
        const dr=j<9?.001:j>9?-.001:0
        const dy=j===9?.001:0
        const f=a+.00083
        g.quad(corner(r+dr,y+dy,a),corner(r+dr,y+dy,f),corner(d+dr,h+dy,f),corner(d+dr,h+dy,a),'#57574e')
      }
    }
  }
}

export function jadeGarden(s:Surfaces,b:Batch,water:Geo){
  const stone=b.get(s.masonry),trim=b.get(s.trim),brass=b.get(s.metal)
  const leaves=b.get(s.bushes),sprigs=b.get(s.sprigs),lamp=b.get(s.lit)
  const r=rng(38019),{x,z}=jade
  water.disk(x,pond.line,z,pond.inner+.109,'#334f39',pond.segments*2)
  coping(stone)
  jadeStone(stone,trim,water)

  for(const {x:u,z:v} of vases){
    const column=(y:number,base:number,top:number,h:number,c:string)=>stone.pole(u,y,v,base,top,h,c,24,1.227)
    stone.box(u,.568,v,.912,.914,.912,'#aeaca4',0,1.66)
    stone.box(u,1.038,v,.934,.074,.934,'#bfbdb0',0,1.361)
    column(1.075,.359,.188,.111,'#bdbbae')
    column(1.178,.203,.144,.146,'#928f85')
    column(1.317,.139,.184,.07,'#c6c2b7')
    column(1.38,.187,.179,.067,'#98978b')
    column(1.441,.145,.162,.081,'#777568')
    column(1.519,.149,.417,.11,'#969386')
    column(1.62,.417,.594,.161,'#a5a492')
    column(1.78,.597,.626,.049,'#cccbbd')
    column(1.825,.628,.613,.052,'#b9b6a6')
    trim.disk(u,1.882,v,.559,'#4a4838',24)
    leaves.ellipsoid(u,1.89,v,.554,.123,.552,'#53683c',16,5)
    const petals=['#e4969e','#e9bd8b','#faebc6','#c3514d','#d9756f']
    for(let i=0;i<70;i++){
      const a=2.4*i,d=.49*Math.sqrt(r()),h=2.041+.053*r()-.162*d,px=u+d*cos(a),pz=v+d*sin(a)
      const c=petals[i%petals.length]
      for(let j=0;j<4;j++){
        const dx=.038*cos(a+j*1.571),dz=.038*sin(a+j*1.571)
        trim.tri([px,h,pz],[px+dx+dz,h+.046,pz+dz-dx],[px+dx-dz,h+.034,pz+dz+dx],c)
      }
    }
  }
  for(const p of gardenLights){
    const {x:u,z:v}=p
    brass.pole(u,.014,v,.078,.053,.644,'#868787',10)
    brass.pole(u,.654,v,.107,.092,.064,'#787d7e',12)
    lamp.pole(u,.714,v,.09,.09,.096,'#f4e5c8',12)
    brass.pole(u,.809,v,.119,.095,.044,'#555c5c',12)
    brass.pole(u,.851,v,.094,.023,.023,'#74797c',12)
  }

  // A low, clipped hedge behind the water, with two rounded shoulders.
  // Layer leaf clusters over the cut surfaces to break the silhouette.
  function tuft(u:number,y:number,v:number,w:number,h:number,color:string,a:number){
    const dx=cos(a),dz=sin(a)
    spray(sprigs,{
      center:[x+u,y,z+v],right:[w*dz,0,-w*dx],up:[dx*w*.242,h,dz*w*.242],
      normal:[dx*.681,.732,dz*.681],base:color,brightness:.808+r()*.474,tile:0,bend:.203
    })
  }
  for(let i=0;i<31;i++){
    const u=(i-15)*hedge.width/31,v=hedge.z-z
    leaves.box(x+u,.718,z+v,.94,1.238,1.012,'#395b32',0,1.5)
    for(let j=0;j<9;j++){
      const side=j%2?1:-1
      tuft(u+r()-.5,.59+r()*.403,v+side*.467,.521,.516,'#415f36',side*1.57+.52*r())
      tuft(u+r()-.5,1.303+r()*.077,v+side*.193,.427,.112,'#4a7038',j*2.4)
    }
  }
  for(const q of topiary){
    const u=q.x-x,v=q.z-z,w=q.r
    leaves.ellipsoid(q.x,.56,q.z,w,1.411,w,'#436b34',14,7)
    for(let i=0;i<96;i++){
      const a=i*2.4,b=i/96*1.256
      tuft(u+cos(a)*w*cos(b),.597+1.417*sin(b),v+sin(a)*w*cos(b),.494,.331,'#507635',a)
    }
  }
  for(const side of [-1,1]){
    for(let i=0;i<26;i++){
      const a=i*.077-.832,rad=10.157+r()*.379
      const u=side*rad*cos(a),v=rad*sin(a)
      leaves.ellipsoid(x+u,.323,z+v,.78,.349+.109*r(),.72,tint('#597d36',r()*.271+.813),7,4)
      for(let j=0;j<4;j++)tuft(u+r()-.5,.459+.16*r(),v+r()-.5,.399,.303,'#699043',j*1.57)
    }
    for(let i=0;i<10;i++)for(let j=0;j<3;j++){
      const u=side*(11.744+1.365*j+(.5-r())*.646),v=(i-4.5)*1.392
      const h=.642+r()*.393
      leaves.ellipsoid(x+u,.506,z+v,1.21,h,1.07,tint('#3c6435',.858+r()*.361),8,6)
      for(let k=0;k<6;k++)tuft(u+.791*cos(2.4*k),h+.372*r(),v+.703*sin(2.4*k),.557,.356,'#43733a',2.4*k)
    }
  }
}
