import * as T from 'three'
import {type Batch,type Geo,textPlate} from '../core/mesh'
import type {Surfaces} from '../core/surfaces'
import {deck,eave,length,mainDepth as depth,westGate,eastGate,base,local,cycleBay,fourthTrees} from '../../world/dining/fourth'
import {PI} from '../../math'
import {padY} from '../../world/grades'

const silver='#bdbfb8',dark='#384450',ivory='#efebe2',gun='#57636a'

function doorway(g:Geo,trim:Geo,glass:Geo,west:boolean){
  const x=west?0:length,t=west?-1:1,gate=west?westGate:eastGate
  const {d,width}=gate,r=width/2
  const box=(b:Geo,u:number,y:number,z:number,w:number,h:number,l:number,c:string)=>
    b.box(x+t*z,y,-d+u,l,h,w,c)
  const col=west?'#cbd3d1':ivory
  const span=west?6.644:5.821,h=3.19
  g.box(x-t*.137,(deck+h)/2,-d,.308,deck-h,span,col)
  const a=d-span*.5,b=d+span*.5
  g.box(x-t*.146,deck/2,-a*.5,.311,deck,a,ivory)
  g.box(x-t*.145,deck/2,-(depth+b)*.5,.311,deck,depth-b,ivory)
  for(const s of [-1,1]){
    const u=s*(r+span*.5)/2
    box(glass,u,1.396,-.121,span*.5-r,2.563,.026,'#9bafb6')
    box(g,u,2.923,-.131,span*.5-r,.47,.141,'#47606e')
    box(g,s*r,1.63,-.099,.103,3.241,.216,dark)
    box(g,s*span/2,1.623,-.099,.193,3.234,.219,dark)
    box(g,u,1.258,-.097,span*.5-r,.13,.152,'#244465')
    box(g,u,.147,-.077,span*.5-r,.128,.139,dark)
    box(g,u,2.723,-.088,span*.5-r,.098,.151,dark)
    box(trim,u,1.952,-.038,.046,1.39,.051,silver)
    for(let j=-2;j<=2;j++)box(trim,u+j*.184,1.267,-.012,.098,.043,.014,ivory)
    const folded=s*(r+.147)
    box(glass,folded,1.401,.411,.017,2.647,1.007,'#aac9d0')
    for(const z of [-.119,.919])box(trim,folded,1.401,z,.047,2.648,.052,gun)
    for(const y of [.151,1.236,2.683])box(trim,folded,y,.405,.068,.076,1.061,y===1.236?'#274c69':gun)
    box(trim,folded-s*.089,1.391,.763,.033,.797,.043,silver)
    box(trim,folded-s*.072,1.792,.759,.149,.037,.031,silver)
    box(trim,folded-s*.072,.991,.759,.149,.035,.034,silver)
    box(g,s*(r+.074),.054,.087,.276,.138,1.958,'#b6b2aa')
  }
  box(g,0,3.186,-.099,width,.123,.16,gun)
  box(g,0,3.327,-.121,width,.211,.272,'#c0bdb6')
}

export function fourthEntry(signs:T.Group,b:Batch,detail:Batch,s:Surfaces,glass:T.Material){
  const g=b.get(s.trim),steel=detail.get(s.metal),lit=detail.get(s.lit),window=b.get(glass),pane=b.get(s.glass)
  for(const west of [true,false]){
    const t=west?-1:1,x=west?0:length
    doorway(g,steel,window,west)
    // Glazed end walls, with the metal-faced projecting entry above the west porch.
    g.box(x-t*.143,(deck+eave)*.5,-depth/2,.304,eave-deck,depth,'#ddd8ce')
    for(let j=0;j<8;j++){
      const d=1.886+j*3.705
      if(west&&d>9.71&&d<24.36)continue
      pane.box(x+.056*t,deck+2.094,-d,.077,2.587,2.475,'#607580')
      g.box(x+.053*t,deck+.795,-d,.496,.109,2.672,silver)
      for(const k of [-1,0,1])steel.box(x+.127*t,deck+2.09,-d+k*1.177,.083,2.597,.063,gun)
      steel.box(x+.135*t,deck+2.719,-d,.077,.077,2.464,silver)
    }
    g.box(x+.016*t,deck-.193,-depth/2,.406,.288,depth+.056,'#ccc9c1')
    for(const d of [.301,8.364,depth-.313])g.box(x+t*.092,eave*.5,-d,.252,eave,.264,'#cdc8b9')
    for(const j of [0,1,2]){
      const d=1.653+j*3.304
      if(!west&&j===2)continue
      pane.box(x+t*.041,1.936,-d,.084,1.914,2.138,'#607583')
      g.box(x+t*.047,.971,-d,.449,.128,2.273,silver)
      steel.box(x+t*.105,1.937,-d,.083,1.937,.069,dark)
      steel.box(x+t*.107,2.471,-d,.081,.068,2.097,dark)
    }
  }
  // Leave the pedestrian desire line clear of the parking stripe.
  const cycle=cycleBay
  for(let i=0;i<=cycle.count;i++){
    const v=cycle.d+(i-cycle.count*.5-.5)*.88
    steel.flat(cycle.u,.062,-v,1.881,.036,'#e2dbbd')
  }
  for(const s of [-1,1])steel.flat(cycle.u+s*.918,.062,-cycle.d+.44,.048,.88*cycle.count,'#ded6c2')
  for(const [x,z] of fourthTrees){
    const {u,d}=local({x,z}),h=padY(x,z)-base
    steel.box(u,h+.031,-d,1.19,.083,1.19,'#514d40')
    for(const s of [-1,1]){
      steel.box(u+s*.663,h+.043,-d,.135,.127,1.446,'#999689')
      steel.box(u,h+.043,-d+s*.655,1.208,.127,.127,'#a8a597')
      for(let k=-6;k<=6;k++){
        const w=Math.abs(k)<4?.314:.591
        steel.box(u+s*(.599-.5*w),h+.075,-d+.088*k,w,.019,.048,'#73776f')
      }
    }
  }
  for(const side of [-1,1]){
    const x=side<0?0:length
    for(const v of [1.234,8.292,depth-.62]){
      steel.pole(x+side*.181,.094,-v,.064,.064,eave-.344,silver,8)
      steel.pole(x+side*.182,.053,-v,.094,.094,.687,gun,9)
      for(const y of [.74,3.326,6.063,8.671])steel.box(x+side*.161,y,-v,.233,.046,.149,gun)
    }
  }
  const c=westGate.d
  g.box(-1.02,3.889,-c,2.493,.264,14.651,'#b7b5ac')
  g.box(-1.068,6.157,-c,2.373,4.507,14.734,'#90938e')
  for(let j=0;j<12;j++){
    const d=c+(j-5.5)*1.223
    for(let i=0;i<4;i++){
      const y=4.546+i*1.107
      g.box(-2.273,y,-d,.103,1.091,1.207,j%3?'#dddcd4':'#d5d6ce')
    }
    steel.box(-2.332,4.042,-d,.061,.052,1.222,silver)
  }
  g.box(-1.147,8.472,-c,2.543,.126,14.977,'#8c918d')
  g.box(-2.347,3.925,-c,.107,.151,14.853,'#848788')
  for(const d of [10.023,14.394,19.645,24.022]){
    g.box(-1.989,1.933,-d,.402,3.883,.389,'#e2ddd0')
    g.box(-1.991,.229,-d,.457,.448,.436,'#6a695f')
    g.box(-1.991,3.67,-d,.437,.181,.42,'#afb0a4')
  }
  for(let j=-5;j<=5;j++){
    const d=c+j*1.248
    lit.box(-1.113,3.743,-d,1.034,.042,.046,'#fff9dc')
    steel.box(-1.098,3.757,-d+.614,2.139,.031,.029,'#777d7c')
  }
  for(const t of [-1,1]){
    const d=c+t*5.207
    g.box(-.116,1.72,-d,.257,2.748,2.146,'#7c837b')
    pane.box(-.268,1.727,-d,.047,2.631,2.032,'#344344')
    steel.box(-.314,1.777,-d,.051,2.623,.069,gun)
    steel.box(-.311,1.237,-d,.072,.092,2.035,gun)
    steel.box(-.389,.461,-d,.313,.104,2.129,'#b0ac9e')
  }
  const label=(x:number,y:number,d:number,value:string,w:number,h:number,c:string,direction=-1)=>{
    const word=textPlate(value,w,h,{color:c,font:'KaiTi,STKaiti,serif',emissive:.418,width:531})
    word.position.set(x,y,-d);word.rotation.y=direction*PI/2;signs.add(word)
  }
  label(-2.367,5.942,c,'第 四 食 堂',6.379,1.105,'#992f22')
  label(-.169,3.472,c,'浙江大学  ·  玉泉校区',2.726,.267,'#685143')
  label(length+.188,3.514,eastGate.d,'第 四 食 堂',2.786,.39,'#89492e',1)
  // Low thresholds allow the same walking line when entering from either end.
  for(let j=0;j<2;j++){
    g.box(-1.238,.022+.047*j,-c,3.871-j*.561,.051,14.983-j*.386,'#aaa599')
    g.box(length+.706,.022+.041*j,-eastGate.d,1.985-j*.399,.051,7.208-j*.352,'#afaea4')
  }
  g.box(length+.719,3.873,-eastGate.d,1.706,.233,7.311,silver)
  g.box(length+1.551,4.013,-eastGate.d,.158,.222,7.434,gun)
  for(const d of [-2.813,0,2.813])lit.box(length+.747,3.736,-eastGate.d+d,.944,.033,.071,'#fffde1')
}
