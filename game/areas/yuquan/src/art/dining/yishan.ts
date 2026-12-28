import * as T from 'three'
import {centre,axis,yBase,yDeck,front,doorHalf,half,top,depth,peak,rearWest,rearEast,insideYishan,yLocal} from '../../world/dining/yishan'
import {abs,cos,sin,rng} from '../../math'
import {type Surfaces} from '../core/surfaces'
import {Batch,type Geo,flatMat,textPlate,canvasMap} from '../core/mesh'
import {truss,yFinish} from './yishanFinish'
import {yStairsModel} from './yishanStairs'
import {diningRooms} from './yishanRoom'
import type {Visitor} from '../core/doorStrips'
import {glassDoors} from './glassDoors'
import {entryGarden} from './yishanGarden'

const frame='#f5f6f2',blue='#c3cdd2',till='#8c969a'
export function glazing(){
  const m=flatMat({side:T.DoubleSide,transparent:true,depthWrite:false,opacity:.267})
  m.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 sight=normalize(vViewPosition);
      vec3 ray=(vec4(reflect(-sight,normal),0.)*viewMatrix).xyz;
      float gleam=smoothstep(-.115,.476,ray.y+.062*sin(ray.x*16.));
      float grazing=pow(max(0.,1.-abs(dot(normal,sight))),3.);
      outgoingLight+=mix(vec3(.134,.17,.16),vec3(.73,.866,1.),gleam)*.71;
      diffuseColor.a+=grazing*.49+.053*gleam;
      #include <opaque_fragment>
    `)
  }
  return m
}
function treesInPots(g:Geo){
  const r=rng(904)
  for(const sign of [-1,1]){
    const u=4.304*sign,z=1.04
    g.pole(u,.079,z,.282,.373,.456,'#5f4433',12)
    g.pole(u,.514,z,.371,.375,.08,'#443831',12)
    for(let j=0;j<32;j++){
      const a=2.419*j,x=u+r()*.436*cos(a),d=z+r()*.416*sin(a),y=.857+r()*.785
      g.rod([u,.51,z],[x,y,d],.018,.005,'#4c5632',4,false)
      for(let k=0;k<2;k++){
        const t=a+3.14*k
        g.tri([x,y-.044,d],[x+.262*cos(t),y+.095,d+.262*sin(t)],[x-.143*sin(t),y+.016,d+.143*cos(t)],j%2?'#548443':'#326229')
      }
    }
  }
}

function building(g:Geo,trim:Geo,pane:Geo){
  // Windows retain the shallow white frames and the square hinged
  // central lights, even where the tree crowns hide the top ribbon.
  function window(u:number,y:number,width:number,h:number,z:number){
    pane.box(u,y,z,width,h,.022,'#8faabd')
    for(const j of [-1,1]){
      trim.box(u+j*width/2,y,z,.106,h+.111,.167,frame)
      trim.box(u,y+j*h/2,z,width+.284,.127,.236,frame)
      trim.box(u+j*width*.195,y,z,.063,h,.11,'#e0e6e7')
    }
    if(h>1.68)for(const k of [-1,0,1]){
      trim.box(u,y+.249*h*k,z,width*.39,.061,.104,frame)
      if(!k)trim.box(u,y,z,width,.052,.078,frame)
    }
  }
  for(const level of [0,yDeck]){
    const high=level>0,base=level+.052,clear=high?top-yDeck:yDeck
    for(const sign of [-1,1]){
      // Fixed leaves flank a pair of operable glass doors.
      for(const j of [0,1,2,3]){
        const u=(doorHalf+.023+j*1.149)*sign
        trim.box(u,base+1.68,-.037,.071,3.361,.176,frame)
        trim.box(u,base+3.846,-.037,.058,1.144,.138,frame)
        if(j<3){
          pane.box(u+.574*sign,base+1.618,-.017,1.117,3.087,.021,'#94a2a0')
          trim.box(u+.574*sign,base+.207,.033,1.16,.233,.12,till)
          trim.box(u+.574*sign,base+1.162,.061,1.16,.092,.109,'#c9a348')
        }
      }
      g.box(sign*5.126,base+clear*.5,-.149,.554,clear,.304,'#eef1e9')
      for(let j=0;j<6;j++){
        const a=j?4+4*j:5.39,b=8+4*j,span=b-a,x=sign*(b+a)/2
        const sill=high?.724:.932,windowH=high?3.048:2.576
        g.box(x,base+sill*.5,-.145,span,sill,.3,'#eae9e5')
        g.box(sign*(a+.259),base+2.058,-.119,.518,4.117,.389,'#f2f0ec')
        g.box(x,base+sill+windowH+.221,-.146,span,.442,.304,blue)
        window(sign*((a+b)/2+.259),base+sill+windowH*.5,span-.561,windowH,-.138)
        if(high){
          window(x,base+4.761,span-.155,1.069,-.103)
          g.box(x,base+5.556,-.129,span,.538,.3,frame)
          trim.box(x,base+4.759,-.078,.081,1.119,.183,frame)
        }else g.box(x,base+4.309,-.128,span,1.078,.347,frame)
      }
    }
    pane.box(0,base+3.836,-.039,9.785,1.119,.026,'#b2c2cf')
    for(const y of [3.264,4.369])trim.box(0,base+y,.006,10.846,.099,.168,frame)
    g.box(0,base+(clear+4.419)/2,-.143,10.82,clear-4.352,.303,frame)
    trim.box(0,base+3.811,-.112,.071,1.036,.159,frame)
  }
  for(const s of [-1,1]){
    const x=half*s
    // Stack the opaque stair walls below the window bays. The back
    // corners open on opposite levels in the two renovation plans.
    g.box(x,top/2,-27.067,.432,top,5.365,'#d1d7d8')
    for(const k of [0,1]){
      const base=k?yDeck:0,h=k?top-yDeck:yDeck
      if(k!==(s>0?1:0))g.box(x,base+h/2,-36.13,.432,h,12.76,'#d1d7d8')
      else rearGlazing(g,pane,trim,true,x,29.733,depth,3,base,h)
    }
    for(const k of [0,1]){
      const y=k?yDeck:0,h=k?top-yDeck:yDeck
      g.box(x,y+.35,-12.195,.341,.769,24.49,blue)
      g.box(x,y+h-.244,-12.184,.371,.488,24.46,frame)
      for(let j=0;j<6;j++){
        const d=2+4*j
        pane.box(x,y+(h+.236)/2,-d,.031,h-1.19,3.716,'#aac0c6')
        g.box(x,y+h*.5,-d+1.933,.383,h,.305,frame)
        for(const w of [-1,0,1])trim.box(x,y+h*.5,-d+w,.124,h,.063,frame)
      }
      for(const h of [1.581,2.746,3.816,4.539])trim.box(x,y+h,-12.036,.144,.073,24.152,frame)
    }
    for(const z of [-.296,-10.38,-22.933,-41.613])trim.pole(x+s*.268,.023,z,.073,.073,10.703,'#adbbc0',8)
    // High concrete roof, ridge runs along the 14 bays. Glazed ends
    // bring light to the long, uninterrupted upper hall.
    pane.tri([x,top-.28,-5.914],[x,peak,-11.438],[x,top-.28,-16.962],'#c9dbdf')
    for(let j=-4;j<=4;j++){
      const height=(peak-top+.217)*(1-abs(j)/5)
      trim.box(x,top-.21+height/2,-11.438+j*1.088,.137,height,.054,frame)
    }
    const z=-11.438+5.521*s
    truss(g,[0,peak,-11.438],[0,top,z],half*2+.73,.221,'#737775')
    truss(g,[0,peak-.102,-11.438],[0,top-.102,z],half*2+.681,.133,'#a9a9a2')
    truss(trim,[x+.249*s,peak,-11.438],[x+.249*s,top,z],.196,.297,frame)
    for(let j=-13;j<=13;j++)truss(trim,[2*j,peak+.135,-11.438],[2*j,top+.12,z],.054,.046,'#606767')
  }
  g.box(0,top-.16,-2.906,56.64,.327,6.078,'#b1b4b2')
  g.box(0,top-.16,-21.033,56.683,.327,8.394,'#8e9190')
  g.box(0,9.632,-33.591,56.381,1.976,17.817,'#cbcdca')
  g.box(0,top-.24,-depth+.153,56.481,.409,.423,frame)
  g.box(0,top-.02,0,56.792,.275,.945,frame)
  for(const k of [0,1]){
    const base=k?yDeck:0,h=k?top-yDeck:yDeck
    const left=k?-half:rearWest,right=k?rearEast:half
    g.box((left+right)/2,base+h/2,-depth+.161,right-left,h,.348,'#c2c5c2')
    rearGlazing(g,pane,trim,false,depth-.162,k?rearEast:-half,k?half:rearWest,k?3:2,base,h)
  }
  for(const k of [0,1])for(let j=-6;j<=6;j++){
    if(j===-1||j===1||!k&&j<=-5||k&&j>=4)continue
    const x=4*j
    g.box(x,2.16+k*4.83,-depth-.031,2.95,1.918,.087,'#768c96')
    for(const side of [-1,0,1])trim.box(x+side*1.46,2.16+k*4.83,-depth-.082,.054,1.918,.091,frame)
  }
  for(let j=0;j<7;j++){
    const x=-22.694+j*6.36
    trim.box(x,top+.481,-32.28,3.685,1.176,3.167,'#a6aaa8')
    for(let k=0;k<6;k++)trim.box(x,top+.116+k*.132,-33.88,2.965,.073,.092,'#747777')
    trim.rod([x,top+.483,-30.248],[x,top+.483,-26.217],.31,.31,'#b8beb9',8)
  }
}

function rearGlazing(wall:Geo,pane:Geo,trim:Geo,side:boolean,offset:number,a:number,b:number,n:number,y:number,h:number){
  const centre=(a+b)/2,span=(b-a)/n,sill=.929,height=2.249
  const box=(g:Geo,p:number,z:number,w:number,k:number,d:number,c:string)=>
    g.box(side?offset:p,y+z,side?-p:-offset,side?d:w,k,side?w:d,c)
  box(wall,centre,sill/2,b-a,sill,.398,'#e1dfd9')
  box(wall,centre,(h+sill+height)/2,b-a,h-sill-height,.398,frame)
  box(trim,centre,sill-.063,b-a,.136,.511,'#d2d2c9')
  for(let i=0;i<n;i++){
    const p=a+(i+.5)*span
    box(wall,p-span*.5+.223,h*.5,.457,h,.404,frame)
    box(wall,p+span*.5-.223,h*.5,.457,h,.404,frame)
    box(pane,p,sill+height*.5,span-.882,height,.038,'#b8cbc8')
    for(const j of [-1,0,1])box(trim,p+j*(span-.941)/3,sill+height/2,.062,height,.145,'#acc1c5')
    box(trim,p,sill+height*.68,span-.889,.073,.147,'#dfebe6')
  }
}
function entrance(root:T.Group,body:Geo,trim:Geo,pane:Geo,lit:Geo){
  yStairsModel(body,trim,true)
  const w=front.outer*2
  body.box(0,5.212,5.427,w+.068,1.419,.175,'#a4b0bb')
  for(const y of [4.508,5.881]){
    body.box(0,y,5.49,w+.248,.092,.262,'#ebefec')
    trim.box(0,y-.063,5.42,w+.25,.033,.201,till)
  }
  for(const j of [-5,-4,-2,2,4,5])trim.box(j*3.142,5.189,5.545,.078,1.384,.133,frame)
  trim.box(0,5.179,5.518,7.983,1.257,.05,'#87949c')
  const letters=textPlate('怡 膳 堂',4.565,1.114,{font:'Brush, KaiTi, STKaiti, serif',color:'#fffde3',emissive:.824,width:768})
  letters.position.set(-.138,5.196,5.579)
  const no3=textPlate('叁',.374,.538,{color:'#efe9cf',border:'#efe9cf',width:120})
  no3.position.set(2.238,5.318,5.582)
  // Soft spill is masked by the real glyphs, so the lit fascia stays
  // legible even when the sun is behind the entrance.
  const label=letters.material.map!
  const halo=canvasMap(896,320,c=>{
    c.globalAlpha=.867
    c.filter='blur(17px)'
    c.drawImage(label.image,64,66)
    c.filter='blur(5px)'
    c.drawImage(label.image,64,66)
  })
  const glow=new T.Mesh(new T.PlaneGeometry(5.324,1.899),new T.MeshBasicMaterial({
    map:halo,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.42,color:'#ffe4b5'
  }))
  glow.position.copy(letters.position);glow.position.z-=.016
  root.add(letters,no3,glow)
  // Glass over the deck. The narrow lip of each girder remains visible
  // against the transparent sheets and the first line of clerestories.
  pane.box(0,8.391,2.554,w+.215,.039,5.748,'#c4e0e5')
  for(let i=-7;i<=7;i++){
    const x=i*2.243
    trim.box(x,8.294,2.626,.104,.217,5.837,frame)
    trim.box(x,8.205,2.626,.157,.046,5.941,frame)
  }
  for(const z of [.095,1.846,3.585,5.449])trim.box(0,8.34,z,w+.244,.134,.113,frame)
  // Slatted soffit and recessed warm light beneath the upper landing.
  for(let i=-24;i<=24;i++){
    const x=i*.213
    trim.box(x,4.469,2.738,.204,.119,5.31,i%3?'#dbb993':'#c9a77e')
    trim.box(x+.091,4.411,2.738,.013,.014,5.31,'#997955')
  }
  for(const z of [.176,5.263])lit.box(0,4.385,z,10.321,.031,.086,'#ffdaad')
  for(const s of [-1,1])lit.box(s*5.099,4.371,2.683,.087,.029,5.177,'#ffdaad')
  for(const x of [-3.331,-1.326,1.326,3.331])for(const z of [.84,2.643,4.448]){
    trim.pole(x,4.346,z,.184,.181,.092,'#7c807d')
    lit.pole(x,4.326,z,.154,.154,.032,'#fff1ca',14)
  }
  for(const side of [-1,1]){
    body.box(5.764*side,2.275,2.947,.681,4.55,.578,frame)
    trim.box(side*5.766,6.594,2.945,.174,3.397,.203,frame)
    trim.box(side*10.516,8.625,1.664,.059,1.782,.047,till)
    truss(trim,[side*10.516,9.672,-.19],[side*10.516,8.34,5.232],.058,.058,railColor)
  }
  // Bronze kick plates, pull bars and a shallow threshold on each level.
  for(const h of [0,yDeck])for(const s of [-1,1]){
    for(const x of [1.548,2.417,2.707,3.576,3.856,4.691]){
      trim.pole(x*s,.961+h,.158,.019,.019,.677,'#b49869',7)
      for(const y of [.969,1.627])trim.box(x*s,y+h,.094,.032,.036,.172,'#ad9262')
    }
    trim.box(2.544*s,.093+h,.049,5.091,.031,.344,'#b9b6aa')
    trim.box(5.107*s,1.471+h,.038,.281,.538,.071,'#8499a0')
    trim.box(5.107*s,1.585+h,.078,.231,.184,.014,'#f3f0da')
  }
  treesInPots(trim)
  return {letters:[letters,no3],glow}
}
const railColor='#849195'
export function yishan(s:Surfaces){
  const root=new T.Group(),details=new T.Group(),batch=new Batch(),more=new Batch()
  root.name='怡膳堂 · 第三食堂'
  root.position.set(centre.x,yBase,centre.z);root.rotation.y=-axis;root.userData.surveyed=true
  const glass=glazing(),swing=glassDoors(details,s.metal,glass)
  const body=batch.get(s.trim),window=batch.get(glass),frame=more.get(s.trim),bulb=more.get(s.lit)
  building(body,frame,window)
  const words=entrance(details,body,frame,window,bulb)
  entryGarden(frame,more.get(s.sprigs))
  batch.finish(root)
  more.finish(details,true)
  root.add(details)
  const finish=yFinish(),room=diningRooms(root,finish)
  return {root,update(x:number,y:number,z:number,night:number,dt:number,visitor?:Visitor){
    const dx=x-centre.x,dz=z-centre.z,d2=dx*dx+dz*dz
    root.visible=d2<530*530
    if(!root.visible)return
    details.visible=d2<174*174
    swing(dt,visitor)
    finish.night.value=night
    for(const w of words.letters)w.material.emissiveIntensity=1.18+night*.644
    words.glow.material.opacity=.492-.235*night
    const p={x,y,z},local=yLocal(p)
    room(d2,insideYishan(p,0,false),y-yBase,local.d)
  }}
}
