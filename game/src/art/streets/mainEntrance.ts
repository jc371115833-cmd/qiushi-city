import * as T from 'three'
import {SVGLoader} from 'three/examples/jsm/loaders/SVGLoader.js'
import {type Surfaces} from '../core/surfaces'
import {Batch,Geo,tint,canvasMap,type P3} from '../core/mesh'
import {curbFlowerBoxes,gateTrafficPosts,sideTurnstiles} from '../../world/streets/mainEntrance'
import {lightState} from '../../world/streets/yugu'
import {cos,sin,PI,TAU,rng} from '../../math'
const iron='#29292b',gold='#e1b959'

// Arched iron leaves with brass triangular tips, seen from both sides.
export function ironLeaf(width:number,side:number,s:Surfaces,inner:boolean){
  const g=new Geo(),n=inner?16:14,slope=(x:number)=>inner?2.207+.369*sin(PI*x*.5):2.139-.061*x
  for(let j=0;j<=n;j++){
    const t=j/n,x=width*t*side,y=slope(t),edge=j===0||j===n
    g.box(x,(y+.275)/2,0,edge?.069:.028,y+.034,edge?.079:.031,iron)
    g.pole(x,y+.103,0,.018,.012,.175,'#57504a',6)
    g.pole(x,y+.263,0,.034,0,.065,gold,5)
    if(j<n){
      const h=slope(t+1/n),q=x+width*side/n
      for(const d of [-.346,0])g.rod([x,y+d,0],[q,h+d,0],.023,.023,iron,5,false)
      g.box((q+x)/2,.251,0,.041,.153,.04,iron)
      if(!(j%2)){
        const u=x+width*side/n,v=q+width*side/n
        const z=(s:number)=>.032*s
        for(const dir of [-1,1]){
          const c:P3=[u,h-.304,z(dir)]
          const a:P3=[x+.041*side,y-.051,z(dir)],b:P3=[v-.041*side,slope(t+2/n)-.051,z(dir)]
          const mid:P3=[u,h-.118,z(dir)]
          for(const p of [a,b]){
            if(dir*(p[0]-u)<0)g.tri(c,mid,p,gold)
            else g.tri(c,p,mid,gold)
          }
          g.box(u,h-.078,.033*dir,.043,.102,.016,gold)
        }
      }
    }
  }
  for(const h of [.148,.316])g.box(width*.5*side,h,0,width,.062,.074,iron)
  const outer=width*side
  g.box(outer,.192,0,.09,.251,.103,iron)
  g.rod([outer,.075,-.056],[outer,.075,.056],.077,.077,iron,10)
  return g.mesh(s.metal)
}
function flowerBarrier(b:Batch,s:Surfaces){
  const g=b.get(s.plain),leaves=b.get(s.bushes),r=rng(971)
  for(const {x,z,w,h,tall} of curbFlowerBoxes){
    g.box(x,h*.5+.032,z,w,h-.063,.737,'#592b28')
    for(const sign of [-1,1]){
      const u=x+sign*(w*.5-.046)
      g.box(u,h*.5+.043,z,.112,h+.019,.797,'#762e2c')
      const face=z+sign*.382
      for(let j=0;j<4;j++){
        g.box(x,.138+j*(h-.034)*.25,face,w-.169,(h-.076)*.25,.043,j%2?'#883831':'#803530')
      }
      g.box(x,h*.71,face+.032*sign,w-.277,.061,.014,'#e8544c')
      for(let j=0;j<3;j++)g.box(x+(j-1)*.227,h*.71,face+.045*sign,.124,.056,.011,'#f3ead4')
    }
    g.box(x,h,z,w+.026,.078,.827,'#69352b')
    g.box(x,h+.023,z,w-.121,.066,.632,'#49301e')
    if(tall){
      g.pole(x,h,z,.049,.031,.307,'#754936',7)
      leaves.ellipsoid(x,h+.36,z,.384,.361,.352,'#61813e',10,7)
    }
    for(let i=0;i<12;i++){
      const u=x+(r()-.5)*(w-.186),v=z+(r()-.5)*.507
      const y=h+r()*.118+.068
      leaves.ellipsoid(u,y,v,.194,.123,.179,tint(tall?'#71913b':'#a6ad51',r()*.57+.711),6,3)
      if(i%2)g.ellipsoid(u,y+.124,v,.051,.042,.048,i%3?'#ebbad3':'#d14a5c',5,3)
    }
  }
}

function footlights(root:T.Group,b:Batch,s:Surfaces){
  const metal=b.get(s.metal),g=b.get(s.plain)
  const signal=[new Geo(),new Geo()]
  for(const [x,z] of gateTrafficPosts){
    metal.pole(x,.011,z,.092,.063,4.068,'#343937',9)
    metal.pole(x,.049,z,.153,.103,.886,iron,9)
    for(let j=0;j<4;j++)g.pole(x,.184+j*.181,z,.14-j*.008,.137-j*.008,.063,'#d7ddcf',9)
    if(x>0)continue
    metal.box(x,3.188,z,.423,1.193,.276,iron)
    for(let j=0;j<3;j++){
      const y=3.571-j*.379
      metal.rod([x,y,z+.134],[x,y,z+.152],.169,.169,'#282d29',16)
      if(j!==1)signal[j/2].rod([x,y,z+.155],[x,y,z+.174],.126,.126,j?'#44e28c':'#ff4538',14)
      for(let i=1;i<10;i++){
        const pt=(t:number,d:number):P3=>[x+.179*cos(t*PI/10),y+.179*sin(t*PI/10),z+d]
        g.quad(pt(i,.148),pt(i,.36),pt(i+1,.36),pt(i+1,.148),iron)
        g.quad(pt(i,.36),pt(i,.148),pt(i+1,.148),pt(i+1,.36),iron)
      }
    }
  }
  const parts=signal.map(q=>q.mesh(s.lit,false,false))
  root.add(...parts)
  const [x,z]=gateTrafficPosts[1]
  const tex=canvasMap(192,192,c=>{
    c.fillStyle='#f4f3ec';c.beginPath();c.arc(96,96,95,0,TAU);c.fill()
    c.fillStyle='#222527';c.beginPath();c.moveTo(32,81);c.lineTo(88,81);c.lineTo(125,61)
    c.lineTo(125,129);c.lineTo(88,107);c.lineTo(32,107);c.fill()
    c.strokeStyle='#252729';c.lineWidth=9;c.beginPath();c.arc(61,110,17,0,PI);c.stroke()
    for(const r of [19,35]){c.beginPath();c.arc(115,95,r,-.681,.681);c.stroke()}
    c.lineWidth=16;c.strokeStyle='#c92323';c.beginPath();c.arc(96,96,85,0,TAU)
    c.moveTo(35,35);c.lineTo(157,157);c.stroke()
  })
  const sign=new T.Mesh(new T.PlaneGeometry(.91,.91),new T.MeshLambertMaterial({map:tex,alphaTest:.45}))
  sign.position.set(x,3.341,z+.084);root.add(sign)
  metal.rod([x,3.341,z+.033],[x,3.341,z+.071],.439,.439,'#7a7d78',24)
  return (time:number)=>{const walk=lightState(time,0)===2;parts[1].visible=walk;parts[0].visible=!walk}
}

// Both stone friezes have their own design. Hand-drawn contours are
// extruded in local space. The foot of each relief sits behind a low hedge.
function relief(root:T.Group,b:Batch,s:Surfaces,side:number){
  const x=15.304*side
  const slab=b.get(s.stone)
  slab.box(x,2.666,2.524,5.885,3.117,.417,'#cabfb1',0,2.126)
  const paths:string[]=side===1?[
    'M12 8 H43 Q94 9 113 51 Q84 34 60 32 C91 45 117 84 97 123 Q85 100 65 95 Q57 132 36 139 V71 L14 58 V36 Q38 56 57 53 Q50 31 12 18Z',
    'M72 113 Q99 160 146 117 V143 Q120 167 88 154 L95 181 H61 Z',
    'M121 10 H142 V43 Q142 64 163 67 V82 H151 Q121 81 121 50 Z',
    'M163 42 Q147 15 172 12 H203 Q229 15 209 43 L208 27 H167 Z',
    'M189 81 V66 Q215 64 223 44 V10 H245 V43 Q245 76 206 81 Z',
    'M246 21 L304 8 V177 H284 V71 L253 98 V80 Q283 58 283 36 H246 Z',
    'M161 98 V140 Q161 169 123 176 L123 160 Q141 155 141 132 V98Z',
    'M182 98 H201 V175 H182 Z M215 98 H256 Q273 98 273 114 V178 H252 V124 Q252 113 242 113 H215Z'
  ]:[
    'M9 166 V46 H32 Q45 61 59 61 Q36 81 28 74 V166Z',
    'M12 12 H114 Q111 70 63 106 L52 88 Q82 64 89 31 H12Z',
    'M74 121 Q128 60 133 12 H154 Q151 90 95 132Z',
    'M36 138 Q83 156 148 140 V161 Q73 178 36 156Z',
    'M166 14 H188 V34 Q179 55 209 58 V75 Q162 75 166 14Z',
    'M208 15 H237 V45 Q231 61 216 63 V33 H208Z',
    'M251 14 H303 V31 H274 Q276 55 243 71 L238 53 Q256 44 251 14Z',
    'M168 96 H187 V139 H307 V157 H170Z',
    'M211 87 H232 V110 H255 Q281 107 280 81 H301 Q303 129 266 130 H211Z'
  ]
  const shapes:T.Shape[]=[]
  const loader=new SVGLoader()
  for(const d of paths){
    const data=loader.parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${d}"/></svg>`)
    shapes.push(...data.paths.flatMap(p=>SVGLoader.createShapes(p)))
  }
  const dot=new T.Shape()
  dot.absarc(side>0?185:205,44,8,0,TAU,false);shapes.push(dot)
  const geo=new T.ExtrudeGeometry(shapes,{depth:6.543,bevelEnabled:true,bevelThickness:1.217,bevelSize:.97,bevelSegments:2,curveSegments:10})
  geo.scale(.0173,-.01565,.018)
  const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({color:'#ebd8c6',roughness:.879}))
  mesh.position.set(x-2.721,4.144,2.722)
  mesh.castShadow=mesh.receiveShadow=true
  const shade=new T.Mesh(geo,new T.MeshLambertMaterial({color:'#746350'}))
  shade.position.copy(mesh.position).add(new T.Vector3(-.046,-.069,-.042))
  root.add(shade,mesh)
  const bottom=b.get(s.plain),leaf=b.get(s.bushes),r=rng(719)
  slab.box(x,.274,3.318,6.091,.536,1.279,'#b8a698',0,1.671)
  slab.box(x,.522,3.318,6.252,.128,1.412,'#dcd0c2',0,2.336)
  bottom.box(x,.574,3.318,6.041,.056,1.233,'#554132')
  leaf.box(x,.932,3.377,5.863,.541,1.18,'#42722f',0,1.942)
  for(let i=0;i<15;i++){
    const u=x+(i-7)*.386
    leaf.ellipsoid(u,1.081,3.375,.373,.185+r()*.114,.591,tint('#619038',.78+r()*.336),7,4)
  }
}

export function eastSquare(root:T.Group,b:Batch,s:Surfaces){
  const g=b.get(s.plain),stone=b.get(s.stone),metal=b.get(s.metal),glass=b.get(s.glass)
  const pale='#dfd1c5',coal='#4b4846'
  const r=rng(9128)
  for(const side of [-1,1]){
    stone.box(15.405*side,1.841,-.241,7.18,3.712,5.136,pale,0,1.821)
    stone.box(15.405*side,3.774,-.241,7.313,.161,5.303,'#d6c7b9',0,2.21)
    for(let j=1;j<=6;j++)g.box(15.415*side,j*.546,-.241,7.213,.017,5.158,'#968779')
    g.box(14.371*side,5.298,.324,10.336,1.086,7.264,'#8b7a6f')
    for(let i=0;i<16;i++){
      const u=(9.423+i*.655)*side
      stone.box(u,5.286,.323,.642,1.159,7.29,tint('#e4d6ca',.953+.052*r()),0,1.693)
    }
    for(let i=0;i<9;i++)stone.box(19.05*side,.358+.715*i,.123,1.296,.703,7.863,pale,0,1.79)
    for(let i=1;i<4;i++){
      const x=(12.818+i*1.656)*side
      stone.box(x,1.977,-2.888,1.517,1.768,.16,'#cbc6bd',0,2.13)
      glass.box(x,1.971,-2.978,1.393,1.652,.063,'#4c6871')
      for(let h=0;h<3;h++)metal.box(x,1.472+h*.579,-3.03,1.417,.046,.057,coal)
      metal.box(x,1.943,-3.036,.045,1.739,.056,coal)
      stone.box(x,1.084,-3.028,1.591,.132,.307,pale,0,1.713)
    }
    const slot=12.762*side
    g.box(slot,1.968,-2.875,1.877,2.941,.121,'#585957')
    for(let i=-3;i<=3;i++)stone.box(slot+i*.284,1.983,-3.019,.097,2.937,.286,pale,0,1.474)
    for(let j=0;j<=10;j++)stone.box(slot,.526+j*.292,-3.013,1.844,.08,.291,pale,0,1.854)
    relief(root,b,s,side)
    for(const x of sideTurnstiles){
      const u=x*side
      metal.box(u,.595,-1.179,.183,1.109,1.374,'#a9afad')
      metal.box(u,1.132,-1.184,.186,.134,1.381,'#3d4951')
      g.box(u,.202,-1.18,.19,.201,1.379,'#4a535e')
      for(const sign of [-1,1]){
        b.get(s.lit).box(u,1.183,-1.18+sign*.62,.162,.039,.138,'#58dab9')
        metal.box(u,1.361,-1.18+sign*.434,.07,.412,.07,'#6d7378')
        metal.box(u,1.594,-1.18+sign*.433,.228,.309,.103,'#23282b')
        g.box(u,1.569,-1.18+sign*.496,.188,.183,.035,'#354866')
      }
    }
    g.box(10.484*side,3.397,-1.214,2.842,.242,3.278,'#453e3a')
    for(let j=0;j<2;j++)b.get(s.lit).box((9.994+j)*side,3.27,-1.234,.279,.032,2.213,'#fff3da')
  }
  flowerBarrier(b,s)
  return footlights(root,b,s)
}
