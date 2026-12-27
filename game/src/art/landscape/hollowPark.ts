import * as T from 'three'
import {pondPlanting} from './pondPlanting'
import survey from '../../data/yuquan.json'
import {type Point,PI,TAU,max,rng,sample,sin,cos,eachEdge,line,chain,distance,lerp,move,hypot} from '../../math'
import {crags,gazeboAngle,gardenPost,pavilion,waterLevel,deckLevel,zigzag,rail,bankEdge,widths,landing,pondWalks,flowerLights,rearSeats,edgeDist} from '../../world/scenery/hollow'
import {drape,groundY} from '../../world/relief'
import {Geo,Batch,tint,type P3,type Color} from '../core/mesh'
import {Paving} from './slopes'
import type {Surfaces} from '../core/surfaces'

function bendBridge(base:Geo,fine:Geo){
  const plank=deckLevel+.055
  const left=rail(-1),right=rail(1)
  eachEdge(zigzag,(a,b,j)=>{
    const l=left[j],r=right[j],m=left[j+1],s=right[j+1]
    const n=Math.round(distance(a,b)/.274)
    base.floor([l,m,s,r],plank-.02,'#645a4d')
    for(let i=0;i<n;i++){
      const u=i/n,v=(i+.972)/n
      fine.floor([line(l,m,u),line(l,m,v),line(r,s,v),line(r,s,u)],plank,i%3?'#b5a898':'#aea69a')
    }
    const footings=Math.round(distance(a,b)/2.331)
    for(let i=0;i<=footings;i++){
      if(j>0&&i===0)continue
      const t=i/footings,u=line(l,m,t),v=line(r,s,t)
      for(const f of [.125,.875]){
        const [x,z]=line(u,v,f)
        base.box(x,plank-.411,z,.288,.798,.244,'#655f51')
        fine.box(x,waterLevel+.061,z,.303,.126,.269,'#535340')
      }
      base.wall(u,v,.253,plank-.194,.15,'#736b5a')
    }
    for(const bank of [left,right]){
      const x=bank[j],z=bank[j+1]
      base.wall(x,z,.171,plank-.071,.201,'#968673')
      base.wall(x,z,.178,plank+.229,.206,'#8f8780')
      fine.wall(x,z,.203,plank+.345,.052,'#bebab2')
      fine.wall(x,z,.19,plank+.148,.04,'#c5c1b6')
      fine.wall(x,z,.191,plank+.287,.021,'#625c54')
      for(let i=0;i<=footings;i++){
        if(j&&i===0)continue
        const [u,v]=line(x,z,i/footings)
        base.box(u,plank+.104,v,.213,.267,.226,'#958c7d')
      }
    }
  })
  // Both landings follow the walking surface up to the level deck.
  for(const step of [-1,1]){
    const approach=(t:number,side:number):P3=>{
      const [x,z]=landing(step,t),v=x+side*lerp(widths[step<0?0:3],.961,t)
      return [v,groundY(v,z)+.069,z]
    }
    const under=(p:P3):P3=>[p[0],p[1]-.821,p[2]]
    for(let i=0;i<10;i++){
      const k=i/10,h=(i+1)/10
      const a=approach(k,-step),b=approach(h,-step),c=approach(h,step),d=approach(k,step)
      base.quad(a,b,c,d,i%2?'#bdb8ad':'#b3aea5')
      base.quad(under(a),under(b),b,a,'#726556')
      base.quad(d,c,under(c),under(d),'#786d5e')
      fine.rod(a,d,.008,.008,'#63584c',4,false)
    }
  }
}
function gazebo(wood:Geo,roof:Geo,stone:Geo,trim:Geo){
  const {y:H,x,z}=pavilion
  const eaves=(j:number,f:number,t:number):P3=>{
    const p=gardenPost(j,.069+3.22*t),q=gardenPost(j+1,.069+3.22*t)
    const [a,b]=line(p,q,f),u=Math.abs(f-.5)*2
    const lift=.686*t**2*u**3+.124*t**4
    return [a,H+5.382-2.413*(1-(1-t)**2.61)+lift,b]
  }
  const kiln='#30353a',pine='#55382a'
  for(let i=0;i<3;i++)stone.pole(x,H-.561+i*.209,z,3.02-i*.148,3.016-i*.15,.213,i===2?'#adad9d':'#888677',12,2)
  for(let j=0;j<6;j++){
    const p=gardenPost(j),q=gardenPost(j+1)
    const [u,v]=p
    wood.pole(u,H+.134,v,.222,.221,.327,'#767567',8)
    wood.pole(u,H+.424,v,.151,.119,2.71,pine,10)
    for(const h of [.437,.527,2.59,2.721])trim.pole(u,H+h,v,.163,.166,.053,h>1?'#82563a':'#433628',10)
    wood.wall(p,q,.192,H+2.617,.193,'#442d1e')
    wood.wall(p,q,.192,H+2.97,.217,'#5d3824')
    for(let i=0;i<8;i++){
      const a=line(p,q,(i+.14)/8),b=line(p,q,(i+.86)/8)
      trim.rod([a[0],H+2.716,a[1]],[b[0],H+2.889,b[1]],.035,.035,'#69472d',5,false)
      trim.rod([a[0],H+2.889,a[1]],[b[0],H+2.715,b[1]],.035,.035,pine,5,false)
    }
    for(const f of [.273,.727]){
      const a=line(p,q,f),b=f<.5?p:q
      trim.rod([a[0],H+2.604,a[1]],[b[0],H+2.058,b[1]],.054,.096,'#492c21',6)
    }
    for(let i=0;i<12;i++)for(let k=0;k<8;k++){
      const a=i/12,b=(i+1)/12,c=k/8,d=(k+1)/8
      const p=eaves(j,a,c),q=eaves(j,b,c),r=eaves(j,b,d),s=eaves(j,a,d)
      roof.quad(p,q,r,s,(i+k)%3===0?'#394145':'#323a3d')
      trim.rod(p,s,.024+c*.016,.024+d*.016,'#424649',5,false)
      if(i===0){
        const up=(a:P3):P3=>[a[0],a[1]+.1,a[2]]
        wood.rod(up(p),up(s),.109,.11,kiln,7,false)
        trim.rod([p[0],p[1]+.216,p[2]],[s[0],s[1]+.216,s[2]],.029,.025,'#787475',5,false)
      }
      if(k===7){
        wood.rod(r,s,.073,.073,'#342f2a',6)
        trim.rod(r,s,.038,.038,'#67645c',6)
      }
    }
    const tip=eaves(j,0,1),f=gazeboAngle+TAU*j/6
    wood.rod([tip[0],tip[1]+.082,tip[2]],[tip[0]+.368*cos(f),tip[1]+.396,tip[2]+.368*sin(f)],.115,.014,kiln,7)
    wood.rod([u,H+2.726,v],[tip[0],tip[1]-.026,tip[2]],.098,.048,pine,7)
  }
  wood.pole(x,H+5.193,z,.256,.14,.449,'#4b4641',12)
  wood.ellipsoid(x,H+5.66,z,.224,.198,.224,'#333738',12,7)
  wood.pole(x,H+5.76,z,.148,.024,.254,kiln,10)
}
function pebble(g:Geo,x:number,h:number,z:number,r:number,w:number,seed:()=>number,col:Color){
  const n=5+Math.floor(seed()*3),spin=seed()*PI,a=seed()*.22
  const foot:P3[]=[],mid:P3[]=[],top:P3[]=[]
  for(let j=0;j<n;j++){
    const f=spin+j/n*TAU,l=r*(.755+seed()*.38),dx=l*cos(f),dz=l*sin(f)*.81
    foot.push([x+dx*.72,h-w*.71,z+dz*.78]);mid.push([x+dx,h+w*(.14+seed()*.363),z+dz])
    top.push([x+dx*.68+a*.24,h+w*(.724+.276*seed()),z+dz*.55])
  }
  for(let j=0;j<n;j++){
    const i=(j+1)%n
    g.quad(foot[j],mid[j],mid[i],foot[i],tint(col,.7))
    g.quad(mid[j],top[j],top[i],mid[i],col)
    if(j>1)g.tri(top[0],top[j],top[j-1],tint(col,1.104))
  }
}
function tussock(g:Geo,x:number,z:number,r:number,s:()=>number,y=groundY(x,z),fluff=true){
  const height=r*(1.13+s()*.513)
  const tones=['#678348','#6d8549','#859640','#87a648','#4c722e','#608535']
  const n=fluff?64:13
  for(let i=0;i<n;i++){
    const a=s()*TAU,vx=cos(a),vz=sin(a),f=s(),h=height*(1-.501*f)*(.81+s()*.39),w=(fluff?.041:.116)*r
    const pt=(t:number,k:number):P3=>{
      const d=(.346*f+t*(.35+f*.61))*r
      return [x+d*vx-k*vz*w,y-.05+h*(t*1.75-t*t*(.623+.661*f)),z+d*vz+k*vx*w]
    }
    const c=sample(s,tones)
    if(fluff){
      g.quad(pt(0,-1),pt(0,1),pt(.524,.61),pt(.524,-.61),c)
      g.tri(pt(.524,-.61),pt(.524,.61),pt(1,0),tint(c,1.27))
    }else g.tri(pt(0,-1),pt(0,1),pt(1,0),c)
    if(fluff&&i%5===0){
      const q:P3=[x+vx*r*f*.83,y+height*(1+s()*.48),z+vz*r*f*.72]
      g.rod([x+vx*.07,y,z+vz*.07],q,.009,.006,'#a6af65',3,false)
      g.rod(q,[q[0]+.114*vx,q[1]+r*(.24+s()*.31),q[2]+.114*vz],.046*r,.008,'#ded1aa',4)
    }
  }
}

function furniture(base:Geo,trim:Geo,lamp:Geo){
  for(const q of rearSeats){
    const h=groundY(q.x,q.z)
    const element=(u:number,y:number,d:number,w:number,t:number,l:number,c:string)=>{
      const p=move(q,q.yaw,d,u)
      base.box(p.x,h+y,p.z,w,t,l,c,-q.yaw)
    }
    for(const u of [-.739,.739]){
      element(u,.25,0,.091,.629,.476,'#323940')
      element(u,.625,-.246,.07,.848,.088,'#392f2a')
    }
    for(let k=0;k<5;k++)element(0,.521,k*.103-.206,2.09,.075,.094,k%2?'#996346':'#a46c4b')
    for(let k=0;k<4;k++)element(0,.647+.108*k,-.243,2.09,.091,.068,k%2?'#996346':'#854829')
  }
  for(const [x,z] of flowerLights){
    const h=groundY(x,z)
    base.pole(x,h-.08,z,.078,.069,.73,'#494b47',8)
    trim.pole(x,h+.61,z,.108,.103,.066,'#656a68',8)
    lamp.pole(x,h+.665,z,.082,.073,.162,'#fff5d4',8)
    trim.pole(x,h+.824,z,.112,.064,.079,'#545753',9)
    trim.pole(x,h+.735,z,.086,.086,.019,'#797c73',8)
  }
  for(const [x,z] of [[-8.442,-571.764],[-25.537,-600.356]]){
    const y=groundY(x,z)
    base.box(x,y+.427,z,1.21,.79,.57,'#29373a')
    for(let i=0;i<15;i++)trim.box(x-.553+i*.079,y+.444,z-.293,.067,.711,.028,i%3?'#875636':'#775332')
    for(let i=-1;i<=1;i++)base.box(x+i*.569,y+.969,z,.054,.41,.59,'#263438')
    base.box(x,y+1.186,z,1.267,.08,.643,'#344549')
    for(const sign of [-1,1]){
      trim.box(x+sign*.298,y+.634,z-.313,.23,.173,.01,sign<0?'#37787a':'#346d8a')
      trim.box(x+sign*.298,y+.627,z-.319,.121,.037,.01,'#ffffff')
    }
  }
}
// Separate boardwalks from the masonry paths. Alternate blue-grey flagstones
// have bands of fine gravel on either side.
function mosaic(paving:Paving,pebbles:Geo,rand:()=>number){
  const paths=survey.roads.filter(r=>r.id>=526831001&&r.id<=526831005).map(r=>r.p as Point[])
  for(const p of [...pondWalks,...paths]){
    eachEdge(p,(a,b)=>{
      paving.stripe(a,b,1.83,.052,'#8d887a',1.95,.125)
      paving.stripe(a,b,1.08,.062,'#a9aa9f',1.93,.11)
    })
    for(const v of chain(p,.567,.25)){
      const y=drape(v.x,v.z)
      if(y+0.09<groundY(v.x,v.z))continue
      paving.flat(v.x,.074,v.z,.984,.539,tint('#a2b0bb',rand()*.19+.836),-v.angle,2.36)
      for(const f of [-1,1]){
        const t=move(v,v.angle,0,.864*f)
        paving.flat(t.x,.077,t.z,.124,.55,'#b7bab9',-v.angle,1.33)
        if(rand()<.18)continue
        const a=move(v,v.angle,.17,.67*f)
        const b=move(v,v.angle,-.17,.67*f)
        for(const q of [a,b])pebbles.flat(q.x,drape(q.x,q.z)+.081,q.z,.061+rand()*.108,.07+rand()*.064,sample(rand,['#d2c094','#756955','#989387','#e0d6b3']),rand()*PI)
      }
    }
  }
}
export function hollowPark(s:Surfaces){
  const root=new T.Group(),base=new Batch(),close=new Batch(),lamps=new Geo(),rand=rng(719574)
  const wood=base.get(s.plain),stone=base.get(s.stone),dark=base.get(s.trim),glass=close.get(s.plain),grass=close.get(s.trim)
  const rough=new Paving(),bush=base.get(s.bushes)
  bendBridge(wood,glass)
  gazebo(wood,dark,stone,glass)
  furniture(wood,glass,lamps)
  mosaic(rough,glass,rand)
  // Natural blocks run all the way around the water, hiding the rim of
  // the level basin. Larger angular ones continue up the dry gully.
  const colors=['#777671','#858580','#807d72','#938574','#877462','#706d62']
  for(const pt of chain([...bankEdge,bankEdge[0]],.637)){
    if(edgeDist(pt.x,pt.z,[landing(-1,1),...zigzag,landing(1,1)])<1.66)continue
    const v=move(pt,pt.angle,0,rand()*.311-.148)
    const size=.374+rand()*.419
    pebble(stone,v.x,waterLevel-.059,v.z,size,.142+rand()*.37,rand,sample(rand,colors))
    const w=move(v,pt.angle,.145,.101)
    if(rand()>.38)pebble(stone,w.x,waterLevel+.07,w.z,size*.878,.149+rand()*.22,rand,'#676964')
    if(rand()<.32)tussock(grass,v.x,v.z,.317+rand()*.339,rand,waterLevel+.224,false)
  }
  for(const v of chain(crags,.388)){
    const p=move(v,v.angle,0,(rand()-.5)*2.46)
    if(pondWalks.some(path=>edgeDist(p.x,p.z,path)<1.381))continue
    const r=.137+rand()*.487
    pebble(stone,p.x,groundY(p.x,p.z)-r*.21,p.z,r,r*(.361+.62*rand()),rand,sample(rand,colors))
    if(rand()<.28)tussock(grass,p.x,p.z,r*.89,rand,undefined,false)
  }
  for(const [x,z,r] of [[-31.35,-612.14,.856],[-27.189,-632.543,.633],[1.382,-603.37,.836],[30,-609.421,.732],
    [-44.333,-644.939,1.574],[-46.612,-644.822,.848],[-36.446,-617.59,.643],[-52,-595.84,.853],[-6.694,-635.738,.913]]){
    pebble(stone,x,groundY(x,z)-.15,z,r,r*.857,rand,'#b6b5a6')
  }
  for(const [x,z,r] of [[-10,-614,1.62],[-24.56,-627,1.24],[-33.38,-639.468,1.12],[-44.51,-648,1.16],[-45.284,-644.483,1],
    [-39.205,-638.163,1.236],[.222,-607.5,1.237],[3.892,-603.349,1.144],[-41.176,-601.627,.778],[-39.571,-604.818,.889],[-55.78,-612.388,.884],
    [-29.626,-582.29,.578],[-23.725,-592.142,.54],[-11.093,-576.456,.618],[-14.58,-574.763,.524],[1.251,-574.371,.636],[-6.845,-598.942,.917]]){
    for(let i=0;i<4;i++){
      const u=x+(rand()-.5)*r*1.4,v=z+(rand()-.5)*r
      if(pondWalks.some(path=>edgeDist(u,v,path)<r+.96))continue
      tussock(grass,u,v,r*(.52+rand()*.416),rand,max(waterLevel+.027,groundY(u,v)))
    }
  }
  for(const [x,z,r] of [[-24.311,-637.146,1.12],[-42.332,-649.82,1.28],[-29.628,-631.633,.845],[-16.48,-626.83,.926],[-47.27,-642.238,.991],
    [-62.84,-628,1.36],[-27.83,-578.382,.732],[-24.882,-592.452,.671],[24.661,-608.269,1.036],[-5.64,-605.55,.91],[44.678,-617.618,.96]]){
    const y=groundY(x,z)
    wood.pole(x,y,z,.078,.05,r*1.2,'#634a33',6)
    bush.ellipsoid(x,y+r,z,r,r*.811,r,'#729e58',12,8)
    for(let i=0;i<15;i++){
      const a=i*2.387,d=rand()*.92*r
      bush.ellipsoid(x+cos(a)*d,y+r*(1+.51*rand()),z+sin(a)*d,.31*r,.43*r,.31*r,i%3?'#649746':'#69944b',6,4)
    }
  }
  for(const [u,v,r] of [[-31,-581,4],[-63,-651,7],[-33,-595,4],[-27.3,-610,6],[4,-597,3]]){
    for(let i=0;i<r;i++){
      const x=u+.656*i,z=v+.73*rand(),y=groundY(x,z)
      bush.ellipsoid(x,y+.369,z,.735,.363,.687,i%4?'#92553d':'#996543',7,5)
    }
  }
  pondPlanting(wood,bush,close.get(s.bushes),grass)
  const light=lamps.mesh(s.windowLight,false,false)
  const near=new T.Group()
  base.split(root,54,true,3490)
  close.split(near,48,false,2780)
  near.add(rough.sectors(s.stone,67,false,true))
  root.add(near,light)
  root.userData.surveyed=true
  return {root,update(x:number,z:number){
    const d=hypot(x+19,z+622)
    root.visible=d<298;near.visible=d<139;light.visible=d<108
  }}
}
