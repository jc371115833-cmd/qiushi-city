import {type Front} from '../core/front'
import {ledStrip,letters,type Zone} from './shopfront'
import {rng,sample} from '../../math'

const cream='#f3f1e5',metal='#888881',dark='#363d41'
export type StoreStyle='tea'|'food'|'shop'|'fruit'|'cycle'|'medical'
export type ShopBay=[string,string,string,StoreStyle,string?]
// Narrow takeaway windows and display counters. The back wall, shelf
// returns, upright frames and door glass occupy different depths.
export function retailBay(f:Front,k:Zone,a:number,b:number,style:ShopBay,old=false){
  const {g,finish,little,fixtures,signs,inside,bright,metal:m,clear}=k
  const [name,bg,ink,kind,sub]=style
  const w=b-a,x=(a+b)/2,seed=rng(Math.round(a*43+b*61)),tea=kind==='tea',open=kind==='fruit'||tea
  const trim=old?.831:1.417,centerY=3.035+trim*.5
  const tone=tea?'#e2c5a3':kind==='medical'?'#ebedde':kind==='shop'?'#d6bf95':'#866044'
  const frame=tea?'#9a856f':old?'#665f58':'#4d5251'
  f.box(g,x,1.538,.071,w,3.011,.188,'#2d3336')
  f.box(g,x,centerY,.175,w-.097,trim,.419,bg)
  f.box(g,x,centerY+trim*.5+.045,.16,w-.022,.103,.617,metal)
  f.box(g,x,2.976,.289,w-.013,.142,.617,dark)
  if(tea||kind==='shop'||kind==='medical'){
    f.face(inside,x,centerY,.392,w-.127,trim-.049,bg)
    f.box(bright,x,centerY+trim*.49,.393,w-.389,.023,.044,tea?'#ffe4c1':'#cceddd')
  }
  if(name){
    const labelWidth=Math.min(w-.633,name.length*(old?.638:.887))
    letters(f,k,x,centerY+(sub?.097:0),.409,labelWidth,old?.711:sub?.814:.967,name,ink,old?'#554236':'#313233')
    if(sub)f.panel(signs,x,centerY-.435,.411,Math.min(w-.926,4.37),.312,sub,{width:448,color:ink,emissive:.45})
  }
  if(old){
    for(let i=0;i<25;i++){
      const c=w/25
      f.box(finish,a+(i+.5)*c,2.918,.596,c+.003,.091,1.149,i%2?'#d9d6bd':'#675f62')
      f.box(finish,a+(i+.5)*c,2.789,1.14,c+.003,.186,.049,i%2?'#e7e4ce':'#5a5259')
    }
  }else ledStrip(f,k,x,2.883,.436,w-.686,.118)
  const count=Math.max(3,Math.round((w-.45)/1.319)),span=(w-.45)/count
  const opening=Math.floor(count/2)
  for(let i=0;i<count;i++){
    const u=x+(i-(count-1)/2)*span
    const entrance=i===opening||count>=6&&i===opening-1
    f.box(inside,u,1.483,.177,span-.083,2.684,.029,entrance?'#453e38':tone)
    f.box(inside,u,2.539,.215,span-.065,.424,.048,tea?'#f6ead5':'#75645a')
    if(entrance||kind==='cycle'){
      f.box(g,u,1.632,.219,span-.062,1.821,.066,'#444648')
      if(kind!=='cycle'){
        f.face(inside,u,1.742,.255,span-.069,1.281,tea?'#877056':'#705945')
        f.box(finish,u,.693,.289,span-.071,1.161,.122,'#53493c')
        f.box(finish,u,1.182,.345,span-.086,.061,.127,'#bcb5a5')
        f.box(bright,u,2.314,.287,span-.163,.049,.079,'#ffdfa2')
        for(const l of [0,1]){
          const y=1.29+.471*l
          f.box(finish,u,y,.314,span-.076,.058,.128,'#483b32')
          for(let j=0;j<6;j++){
            const xj=u+(j-2.5)*span*.133
            const color=sample(seed,tea?['#774929','#c3965d','#b08e46','#797e51']:['#bc5324','#bf7e2d','#c0b489','#89a284'])
            f.box(fixtures,xj,y+.171,.311,span*.088,.283,.073,color)
            f.box(little,xj,y+.309,.317,span*.096,.056,.089,'#523d30')
            f.box(fixtures,xj,y+.171,.355,span*.067,.126,.011,cream)
          }
        }
      }
    }
    else if(kind==='shop'||kind==='medical'){
      for(let level=0;level<5;level++){
        const y=.295+level*.398
        f.box(finish,u,y,.266,span-.09,.076,.186,cream)
        for(let j=0;j<7;j++){
          const height=.174+seed()*.113
          f.box(little,u+span*(j-3)*.121,y+height*.5+.043,.284,span*.096,height,.105,
            kind==='medical'?sample(seed,['#a1cbc1','#dee0ce','#84b5cb','#9bacc8']):sample(seed,['#d5943f','#f3cf70','#9f4233','#e1d4c7','#6b9571']))
        }
      }
    }else{
      f.box(g,u,1.61,.251,span-.19,1.489,.092,tone)
      f.box(finish,u,1.707,.317,span-.393,1.066,.065,cream)
      for(let j=0;j<8;j++){
        f.box(little,u-.047,1.352+j*.113,.359,(span-.467)*(.67+.182*seed()),.021,.011,frame)
      }
    }
    if(tea&&Math.abs(u-x)<w*.243){
      f.box(g,u,.652,.476,span+.005,1.189,.568,tone)
      f.box(finish,u,1.273,.499,span+.008,.085,.706,cream)
      f.face(inside,u,.711,.768,span-.02,1.026,tone)
      f.box(m,u,.22,.788,span-.013,.12,.043,'#967d62')
      f.box(bright,u,1.173,.791,span-.044,.023,.036,'#ffdb9a')
      for(let v=0;v<11;v++)f.box(little,u+span*(v-5)/11,.681,.783,.022,.873,.046,'#ae8765')
      if(i===opening-1){
        f.box(m,u,1.346,.613,.425,.047,.23,dark)
        f.box(m,u,1.49,.543,.063,.24,.068,dark)
        f.box(finish,u,1.624,.645,.474,.319,.091,dark)
        f.box(bright,u,1.624,.694,.414,.248,.008,'#9ac1bd')
        f.box(little,u,1.624,.703,.367,.138,.012,'#507c7c')
        f.panel(signs,u,1.626,.718,.338,.092,'欢迎光临',{color:cream,width:192})
      }
      for(let j=-1;j<=1&&i!==opening-1;j++){
        const [qx,,qz]=f.at(u+j*.188,0,.633)
        little.pole(qx,1.32,qz,.049,.062,.178,j?'#c9975d':'#adab7d',8)
        little.pole(qx,1.49,qz,.071,.072,.026,cream,8)
        little.pole(qx,1.511,qz,.009,.009,.069,dark,6)
      }
      f.box(finish,u,2.206,.399,span-.028,.415,.123,'#766553')
      f.box(bright,u,2.202,.466,span-.18,.28,.02,'#efdfc6')
    }else{
      f.box(m,u-span/2,1.514,.489,.069,2.862,.091,frame)
      f.box(finish,u,2.504,.504,span,.067,.089,frame)
      if(!open){
        f.face(clear,u,1.528,.527,span-.045,2.657,'#88afc3')
        f.box(finish,u,1.224,.54,span,.083,.028,kind==='medical'?'#4aab8a':'#af4f44')
        if(entrance)f.box(m,u+span*.25,1.246,.595,.043,.741,.061,cream)
      }
    }
  }
  for(const u of [a+.123,b-.123]){
    f.box(g,u,1.513,.262,.201,2.979,.563,frame)
    f.box(finish,u,1.525,.552,.119,2.874,.034,'#beb6a6')
  }
  f.box(g,x,.087,.42,w-.106,.142,.935,'#8b8272')
  if(tea){
    f.panel(signs,x,2.207,.498,Math.min(2.321,w-.739),.298,'点  单        取  茶',{color:'#512d1f',width:384})
    f.panel(signs,x,.733,.819,Math.min(1.379,w-.72),.435,name,{color:'#58311d',width:256,emissive:.29})
  }
}
export function fruitStand(f:Front,k:Zone,u:number){
  const r=rng(Math.floor(u*471))
  f.box(k.finish,u,.33,.58,2.293,.566,.842,'#684f3b')
  for(const layer of [0,1])for(const sign of [-1,1]){
    const d=.805-.44*layer,y=.66+layer*.224,a=u+sign*.573
    f.box(k.finish,a,y,d,1.098,.203,.472,'#297052')
    const tint=sample(r,['#e3b349','#be5245','#d8bf41','#b4b554','#91b338'])
    for(let i=0;i<18;i++){
      const [x,h,z]=f.at(a+((i%6)-2.5)*.167,y+.142+r()*.041,d+(Math.floor(i/6)-1)*.139)
      k.little.ellipsoid(x,h,z,.096,.094,.094,tint,6,4)
    }
    f.box(k.little,a+.338,y+.103,d-.144,.203,.184,.036,'#f8e4ae')
  }
}
