import * as T from 'three'
import {Batch} from './mesh'
import {Front,fronts} from './front'
import {glazing,porcelain} from './readingRoom'
import {buildings,buildingParts} from '../campus'
import {rng,type Point} from '../math'
import type {Surfaces} from './surfaces'
const YISHAN=196957135,FOUR=196956259,LIANG=196957598
export const customShops=new Set([YISHAN,FOUR,LIANG])
const ivory='#eee9dc',white='#fcf9f3',silver='#b7c0be',eaves='#616668',olive='#57645d'
export function precinct(s:Surfaces){
  const root=new T.Group(),far=new Batch(),close=new Batch(),signs=new T.Group()
  const ceramic=porcelain(),windowMat=glazing(),r=rng(5472)
  const g=far.get(s.plain),wall=far.get(ceramic),iron=far.get(s.metal),pane=far.get(windowMat)
  const trim=close.get(s.trim),finish=close.get(s.plain),board=close.get(s.metal),lit=close.get(s.windowLight)
  const window=(f:Front,u:number,y:number,d:number,w:number,h:number,blue=false)=>{
    const j=Math.floor(r()*8),v=blue?.5:0
    pane.quad(f.at(u-w/2,y-h/2,d),f.at(u+w/2,y-h/2,d),
      f.at(u+w/2,y+h/2,d),f.at(u-w/2,y+h/2,d),blue?'#e7f6f9':'#f7f2e8',[j/8+.001,v+.001,(j+1)/8-.001,v+.499])
  }
  const doubleDoor=(f:Front,u:number,w:number)=>{
    f.box(g,u,1.662,.131,w+.423,3.314,.334,'#504c45')
    const n=Math.max(2,Math.round(w/2.3))
    for(let i=0;i<n;i++)window(f,u-w/2+(i+.5)*w/n,1.663,.381,w/n,2.989,true)
    for(let i=0;i<=n*2;i++){
      const x=u+w*(i/(n*2)-.5)
      f.box(board,x,1.667,.398,.069,3.08,.074,silver)
      if(i%2)for(const sgn of [-1,1])f.box(board,x+sgn*.169,1.286,.515,.045,.775,.061,'#c0b299')
    }
    f.box(iron,u,2.46,.476,w,.095,.073,silver)
    for(let i=0;i<3;i++)f.box(g,u,.085+i*.063,.65-.183*i,w+.63,.071,1.313-i*.36,'#b5b6ac')
    f.box(lit,u,3.127,.41,w,.067,.052,'#fff6ca')
  }
  function canteenDoor(f:Front,u:number){
    // The plaza faces the clinic. The canopy and two flanking kiosks leave
    // a centre opening for the main stair and double doors.
    const stone='#b8b4aa',gray='#656b6c',glass='#445658'
    f.box(g,u,2.71,.284,17.13,5.37,.612,'#514f49')
    f.box(g,u,1.78,.61,5.86,3.565,.13,glass)
    for(let j=-1;j<=1;j++)window(f,u+j*1.878,1.788,.693,1.854,3.417,true)
    f.box(g,u,1.585,.699,5.68,.11,.04,'#263953')
    for(let i=0;i<3;i++)f.box(g,u,.075+i*.135,1.821-i*.18,17.32,.145,4.124-i*.361,'#b5aea1')
    for(const sign of [-1,1]){
      f.box(wall,u+sign*8.421,2.57,1.32,.558,5.188,.62,stone,2.5)
      const x=u+sign*5.658,w=sign<0?4.66:3.32
      f.box(g,x,.84,1.541,w,.87,1.55,'#d4d6c9')
      f.box(g,x,1.975,1.49,w-.11,1.47,1.386,'#364444')
      for(let j=-2;j<=2;j++)f.box(board,x+w*j/4,1.598,2.337,.067,2.446,.081,silver)
      f.box(board,x,1.238,2.35,w,.08,.373,white)
      f.box(board,x,2.798,1.491,w+.18,.151,1.857,stone)
      f.box(g,x,.842,2.342,w-.17,.655,.022,sign<0?'#994931':'#246280')
      for(let j=-2;j<=2;j++)f.box(finish,x+.535*j,1.492,2.068,.16,.36,.145,j%2?'#c46a3b':'#e3c660')
      const hue=sign<0?'#c66533':'#39748c'
      const y=2.757
      trim.quad(f.at(x-w/2-.12,y,2.32),f.at(x+w/2+.12,y,2.32),f.at(x+w/2+.12,y+.52,1.13),f.at(x-w/2-.12,y+.52,1.13),hue)
      f.box(finish,x,y-.097,2.34,w+.24,.246,.078,hue)
      for(let j=-5;j<=5;j++)f.box(finish,x+j*w/11,2.517,2.34,w/11-.005,.075,.055,hue)
    }
    f.box(iron,u,5.038,1.194,17.95,.472,3.874,'#878e8f')
    f.box(g,u,7.17,2.943,17.848,4.391,.274,stone)
    for(let j=-3;j<=3;j++){
      const x=u+j*2.5
      window(f,x,7.191,3.098,2.49,3.921,true)
      f.box(board,x-1.23,7.186,3.138,.116,3.921,.081,gray)
    }
    f.box(board,u,9.247,3.114,17.911,.31,.214,'#c4c5bf')
    f.box(board,u,4.982,3.129,17.911,.318,.223,'#b4b4b0')
    f.box(g,u,3.572,2.862,4.7,.628,.111,'#595650')
    f.panel(signs,u,7.198,3.262,7.76,1.285,'食 天 一 隅',{color:'#fff3d8',width:608,emissive:.28})
    f.panel(signs,u,3.55,2.934,4.26,.65,'第 四 食 堂',{color:'#f6dbb2',width:448,emissive:.44})
    for(let j=-2;j<=2;j++){
      const x=u+j*1.159,[a,,b]=f.at(x,0,2.395)
      f.box(lit,x,4.765,1.589,.061,.054,1.437,'#fff0bf')
      f.box(board,x,4.517,2.395,.031,.671,.031,gray)
      finish.ellipsoid(a,3.976,b,.428,.354,.428,'#c32e12',12,7)
      finish.pole(a,3.62,b,.207,.192,.081,'#cea236',9)
      finish.pole(a,3.417,b,.033,.027,.22,'#e4c55d',5)
    }
  }
  function shopfront(f:Front,u:number){
    const gray='#94a09e'
    f.box(g,u,2.29,.073,17.23,4.57,.17,white)
    doubleDoor(f,u,8.011)
    // Pierced concrete screens and the cantilever over the entrance.
    for(const sign of [-1,1]){
      const screen=u+sign*6.41
      f.box(iron,screen,2.028,.28,4.14,4.03,.10,'#4c595a')
      for(let j=0;j<=12;j++)f.box(finish,screen-2.03+4.06*j/12,2.041,.424,.082,4,.278,ivory)
      for(let j=0;j<=12;j++)f.box(finish,screen,.024+j*.33,.417,4.16,.094,.271,ivory)
      const end=u+sign*14.86,inner=screen+sign*.32
      f.box(board,end,2.26,4.281,.113,4.53,.19,gray)
      f.box(board,inner,2.3,4.28,.227,4.61,.39,white)
      trim.tri(f.at(inner,1.372,4.06),f.at(end,4.38,4.06),f.at(inner,4.38,4.06),gray)
      f.line(finish,[inner,1.37,4.09],[end,4.38,4.09],.104,white)
    }
    f.box(iron,u,4.33,2.24,30.72,.268,4.77,gray)
    f.box(board,u,4.952,4.57,30.72,1.4,.203,gray)
    for(let j=0;j<=10;j++)f.box(board,u-15.31+j*3.062,4.925,4.75,.117,1.42,.24,silver)
    for(const y of [4.28,5.649])f.box(board,u,y,4.781,30.76,.126,.277,'#c0c9c7')
    f.panel(signs,u,4.939,4.974,6.11,1.215,'怡 膳 堂',{width:544,emissive:.52,color:'#fff7ce',font:'KaiTi, STKaiti,serif'})
    for(let j=-5;j<=5;j++)f.box(lit,u+j*2.63,4.18,2.58,.138,.04,3.223,'#fff7ed')
    f.box(g,u,7.433,.146,23.55,2.981,.24,'#e3e9e5')
    for(let j=-2;j<=2;j++)f.box(iron,u,7.38+j*.594,.374,23.83,.098,.259,'#a9b1af')
    for(let j=-4;j<=4;j++)f.box(g,u+j*2.85,7.433,.562,.084,2.995,.168,white)
    f.panel(signs,u,7.52,.687,9.55,.782,'Y I S H A N   H A L L',{color:'#747f78',width:640})
  }
  for(const b of buildings.filter(v=>customShops.has(v.id))){
    const yishan=b.id===YISHAN,liang=b.id===LIANG
    const levels=liang?1:2,H=b.h,step=H/levels
    const all=fronts(b.p)
    const front=yishan?all.find(f=>f.nx<-.95)!:liang?all.find(f=>f.nz>.95)!:all.find(f=>f.nz<-.95)!
    const color=liang?'#d4cab2':yishan?'#f8faf7':'#d5c6b2'
    for(const a of buildingParts(b))g.floor(a,H+.06,'#868581')
    const inner=b.courtyard as Point[]|undefined
    if(inner)for(const side of fronts(inner))all.push(new Front(side.end,side.start))
    for(const f of all){
      const u=f.len/2,n=Math.max(1,Math.round(f.len/(liang?5.51:yishan?4.98:3.823)))
      const w=f.len/n
      f.face(wall,u,H/2,0,f.len,H,color,3.478)
      f.box(g,u,.338,.04,f.len,.675,.097,liang?'#9f523e':'#8d8a81')
      f.box(g,u,H,.14,f.len+.31,.36,.834,ivory)
      f.box(iron,u,H+.156,.156,f.len+.36,.152,.81,liang?olive:eaves)
      if(f.len<2.72)continue
      for(let k=0;k<levels;k++){
        const h=liang?2.73:step*.67
        const y=k*step+(liang?1.867:step*.51)
        if(k){
          f.box(g,u,k*step,.092,f.len,.256,.283,white)
          f.box(g,u,k*step+.198,.06,f.len,.16,.164,'#9c7a67')
        }
        for(let i=0;i<n;i++){
          const x=(i+.5)*w,ww=w*(liang?.854:yishan?.838:.738)
          window(f,x,y,.061,ww,h,true)
          f.box(finish,x,y-h/2,.141,ww+.124,.104,.247,white)
          if(r()<.137&&k&&f!==front){
            f.box(finish,x+ww*.339,y-h*.43,.378,.89,.617,.413,'#d2cfc4')
            for(let j=-2;j<=2;j++)f.box(board,x+ww*.339,y-h*.43+j*.096,.595,.749,.051,.031,'#746f68')
          }
          if(!k&&i){
            if(liang){
              f.box(g,x-w*.5,1.741,.148,.789,3.48,.267,'#a4533f')
              for(let j=0;j<10;j++){
                const a=j*.356
                f.line(finish,[x-w*.5-.39,a,.284],[x-w*.5+.39,a+.291,.284],.026,'#ce8965')
              }
            }else f.box(wall,x-w*.5,H*.489,.113,yishan?.481:.31,H*.943,.231,white,2.7)
          }
        }
      }
      if(f!==front)continue
      if(liang){
        f.box(wall,u,4.48,.31,f.len+.11,2.12,.81,'#e0d5ba',3.9)
        f.box(iron,u,5.63,.52,f.len+.79,.103,1.496,olive)
        f.box(g,u,5.77,.6,f.len+1.08,.104,1.696,ivory)
        for(let i=0;i<=9;i++)f.box(finish,i*f.len/9,4.537,.765,.088,2.088,.09,'#bbb096')
        const x=29.59
        f.panel(signs,x,4.524,.903,8.82,1.788,'靓　 园',{color:'#343238',font:'KaiTi, STKaiti,serif',width:622})
        f.panel(signs,13.3,4.551,.913,11.54,1.41,'风 味 小 吃',{color:'#813741',width:512})
        doubleDoor(f,x,4.019)
      }else if(yishan)shopfront(f,u)
      else canteenDoor(f,u)
    }
  }
  far.split(root,94)
  const detail=new T.Group()
  close.split(detail,76)
  root.add(signs,detail)
  return {root,update(x:number,z:number,night:number){
    windowMat.emissiveIntensity=night*.734
    detail.visible=x>290&&x<769&&z>-481&&z<29
    for(const sign of signs.children)sign.visible=(x-sign.position.x)**2+(z-sign.position.z)**2<125**2
  }}
}
