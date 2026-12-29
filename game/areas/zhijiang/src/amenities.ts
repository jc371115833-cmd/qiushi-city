import * as T from 'three'
import {Art,painted,pi} from './art'
import {lowerStorey,serviceFloors,type Building} from './campus'
import {furniture,parcelPosts} from './game'
import {vignette} from './folio'
import {subjects} from './photography'
import {racks,parcelNumber} from './screening'

const ivory='#eee6d3',oak='#84462a',metal='#9ba8ab',jade='#225346',pane='#263e46'
const colors=['#b94331','#f3bd55','#679249','#edede8','#4894b3','#c78970']
const gold='#e9c971'

// Text is drawn here, never cropped from the photos. Use the photo of the
// entrance as a reference for the wide lintel, glazing and first-floor deck.
export function diningFront(a:Art,b:Building,y:number){
  const {x}=b,z=b.z+b.d/2
  const box=(u:number,v:number,p:number,w:number,h:number,d:number,tint:string,m?:T.Material)=>
    a.box(x+u,y+v,z+p,w,h,d,tint,m)
  box(0,4.1,.16,b.w,8.2,.31,'#bc9a8d')
  for(let i=1;i<28;i++)box(0,i*.294,.323,b.w,.014,.012,'#846d68')
  for(let i=-22;i<=22;i++)box(i*.67,4.1,.322,.012,8.1,.011,'#846d68')
  for(const s of [-1,1]){
    for(const v of [2,6.25])for(const u of [9.8,13]){
      box(s*u,v,.38,2.64,2.51,.09,metal)
      box(s*u,v,.45,2.45,2.32,.08,pane,a.lit)
      box(s*u,v,.52,.061,2.4,.08,metal)
      box(s*u,v+.62,.52,2.5,.064,.08,metal)
    }
    box(s*5,6.11,.45,.34,4.15,.5,ivory)
    box(s*5.8,5.1,1.36,.068,1.14,.073,metal)
    for(const i of [0,1,2]){
      const u=s*(4.41+i*.55)
      a.part('post',x+u,y+.36,z+1.04,.41,.48,.41,ivory)
      a.part('post',x+u,y+.45,z+1.04,.412,.12,.412,'#3c719e')
      for(let j=0;j<7;j++){
        const t=j*pi*2/7
        a.part('orb',x+u+.16*Math.cos(t),y+.69+.074*(j%4),z+1.04+.18*Math.sin(t),.27,.41,.29,
          j%2?'#5a9343':'#396e40')
      }
    }
  }
  for(let i=0;i<3;i++)box(0,.019+i*.039,1.38-i*.26,12.6-i*.46,.039,2.76-i*.52,'#c1beb5')
  for(let j=-3;j<3;j++){
    const u=(j+.5)*1.18
    box(u,1.91,.46,1.18,3.58,.27,metal)
    box(u,1.43,.6,1.1,2.49,.05,'#253940',a.glass)
    box(u,3.18,.6,1.1,.88,.05,pane,a.lit)
    for(const v of [1.37,1.45])box(u,v,.65,1.18,.025,.043,ivory)
  }
  for(const s of [-1,1])box(s*.123,1.4,.69,.054,.57,.12,metal)
  for(let j=-2;j<=2;j++){
    box(j*1.92,6.23,.47,1.92,3.76,.34,metal)
    box(j*1.92,6.23,.65,1.85,3.57,.07,'#456571',a.lit)
    box(j*1.92,6.7,.69,1.9,.061,.08,metal)
  }
  box(.25,4.19,1.23,11.95,.93,2.8,ivory)
  for(let i=-6;i<=6;i++)box(i*.91+.15,4.99,2.53,.043,.89,.046,metal)
  for(const h of [4.92,5.38])box(.25,h,2.53,11.34,.056,.072,metal)
  for(const i of [-1,0,1])a.part('post',x+i*3,y+3.7,z+1.9,.19,.086,.19,ivory,a.lantern)
  const letters=painted(1024,128,c=>{
    c.textAlign='center';c.textBaseline='middle'
    c.font='bold 102px STKaiti,KaiTi,serif'
    c.shadowColor='#402615';c.shadowOffsetY=3;c.shadowBlur=3;c.fillStyle=gold
    for(let i=0;i<4;i++)c.fillText('之江食堂'[i],128+256*i,65)
  })
  a.panel(x+.25,y+4.18,z+2.654,7.1,.92,letters)
  a.panel(x-6.42,y+5.26,z+.37,.61,3.3,painted(112,512,c=>{
    c.textAlign='center';c.textBaseline='middle';c.font='bold 110px STKaiti,KaiTi,serif'
    c.shadowColor='#402615';c.shadowOffsetY=4;c.shadowBlur=3;c.fillStyle=gold
    for(let i=0;i<3;i++)c.fillText('求是堂'[i],56,99+i*155)
  }))
  box(0,8.07,.82,b.w+.4,.26,1.66,ivory)
}

// Both basements sit under the actual building. The same shelf bounds
// drive the geometry and player collision on each floor.
export function services(a:Art,b:Building,datum:number){
  const {x,z,w,d}=b,visitor=b.room==='visitor'
  const names=serviceFloors[b.room!]
  function print(u:number,v:number,p:number,which:number,width:number){
    const texture=new T.CanvasTexture(vignette(subjects[which]))
    texture.colorSpace=T.SRGBColorSpace
    a.panel(x+u,datum+v,z+p,width,width*.625,texture)
  }
  for(const lower of [false,true]){
    const y=datum-(lower?lowerStorey:0),back=-d/2+.44,front=d/2-.42
    const box=(u:number,v:number,p:number,width:number,h:number,depth:number,color:string,m?:T.Material)=>
      a.box(x+u,y+v,z+p,width,h,depth,color,m)
    const sign=(u:number,v:number,p:number,width:number,h:number,text:string,dark=false)=>
      a.label(x+u,y+v,z+p,width,h,text,0,dark)
    const wall=visitor?'#dbc4a1':'#cbd5cf'
    box(0,.06,0,w,.12,d,visitor?'#ae764a':'#ded9c9')
    box(0,3.99,0,w,.21,d,ivory)
    for(const s of [-1,1]){
      box(s*(w/2-.28),1.98,0,.22,3.91,d-.4,wall)
      box(0,1.98,s*(d/2-.28),w-.38,3.91,.21,wall)
      box(0,.31,s*front,w-.68,.46,.13,oak)
      box(s*1.07,1.63,front,2.08,3,.12,jade)
      box(s*.17,1.46,front-.14,.08,.54,.15,gold)
    }
    a.label(x,y+2.57,z+front-.12,2.5,.56,lower?'一楼  ↑':'出口',pi,true)
    for(let i=-1;i<=1;i++)for(const v of [-1,1]){
      box(i*w*.33,3.76,v*d*.26,2.12,.25,.92,'#89765f')
      box(i*w*.33,3.61,v*d*.26,1.96,.08,.8,ivory,a.lantern)
    }
    const shelves=furniture(b,lower)
    for(const t of shelves){
      const u=t.x-x
      if(visitor){
        box(u,.64,-.12,t.w,1.04,t.d,oak)
        box(u,1.21,-.12,t.w+.1,.12,t.d+.08,ivory)
        for(let j=0;j<5;j++){
          const dx=u-.93+j*.46
          for(let k=0;k<(lower?3+j%3:1);k++)
            box(dx,1.33+k*.09,.17,.41,.08,.49,colors[(j+k)%colors.length])
          box(dx,1.48,-.57,.28,.41,.06,jade)
        }
      }else{
        box(u,.22,0,t.w,.21,t.d,metal)
        const levels=lower?4:3
        for(let j=0;j<=levels;j++)box(u,.34+j*.44,0,t.w,.05,t.d,ivory)
        for(const s of [-1,1]){
          box(u,1.16,s*(t.d/2-.05),t.w,1.84,.072,lower?'#a9b6bd':jade)
          for(let j=0;j<levels;j++)for(let k=0;k<10;k++){
            const size=(k*3+j*5+Math.round(Math.abs(u)))%6
            const v=(k-4.5)*(t.d-.2)/10,h=.22+size*.03
            box(u+s*.38,.37+j*.44+h/2,v,.69,h,(t.d-.6)/10,
              lower?['#a86c46','#bb946d','#ceaa7b'][size%3]:colors[size])
            if(lower)box(u+s*.38,.37+j*.44+h,v,.69,.012,.061,ivory)
          }
        }
        const i=shelves.indexOf(t)
        if(lower){
          const blue=painted(384,128,c=>{
            c.fillStyle='#155195';c.fillRect(0,0,384,128)
            c.strokeStyle=c.fillStyle='white';c.lineWidth=3;c.strokeRect(6,6,372,116)
            c.font='bold 74px Arial,sans-serif';c.textAlign='center';c.textBaseline='middle'
            c.fillText(racks[i],192,66)
          })
          a.panel(x+u,y+2.21,z+t.d/2+.07,1.66,.55,blue)
          for(const s of [-1,1])a.panel(x+u+s*(t.w/2+.03),y+2.19,z+1.3,1.88,.63,blue,s*pi/2)
        }else sign(u,2.14,t.d/2+.04,1.58,.46,['食品','百货','文具','杭州特产'][i],true)
      }
    }
    if(!visitor){
      sign(0,lower?3.12:2.92,back+.07,6.46,lower?.83:.94,names[lower?1:0],true)
      for(const s of [-1,1]){
        box(s*2.32,.68,back+.78,2.78,1.12,1.31,oak)
        box(s*2.32,1.27,back+.78,2.93,.09,1.38,ivory)
        box(s*2.42,1.55,back+.85,.11,.41,.16,pane)
        box(s*2.42,1.81,back+.85,.76,.47,.12,pane)
        if(lower){
          box(s*3.61,2.84,1,3.94,.17,.25,pane)
        }else{
          for(let i=0;i<4;i++){
            const u=s*(6.1+1.77*i)
            box(u,1.42,back+.44,1.7,2.63,.76,'#aa332b')
            box(u,1.29,back+.85,1.53,2.04,.09,pane,a.lit)
            for(let j=0;j<4;j++)box(u,.68+j*.46,back+.94,1.4,.035,.079,ivory)
          }
        }
      }
      if(lower){
        for(const post of parcelPosts(b))
          box(post.x-x,.12+post.h/2,post.z-z,post.w,post.h,post.d,pane)
        sign(0,1.89,back+.13,2.45,.61,'取件号　0'+parcelNumber)
        // Mount the lintel on the visitor side of the two front uprights.
        box(0,2.88,3.08,3.51,.69,.08,pane)
        sign(0,2.89,3.135,3.44,.59,'邮递中心之江服务站',true)
        sign(0,2.43,back+.11,4.5,.37,'Zhijiang Service Station')
      }
    }else if(!lower){
      sign(0,3.26,back+.1,5.69,.58,'之江校区 · 访客中心',true)
      for(let i=-2;i<=2;i++){
        box(i*2.44,2,back+.15,2.29,1.51,.11,oak)
        print(i*2.44,2,back+.238,i+2,2.18)
      }
      box(0,.68,back+.93,5.9,1.12,1.3,jade)
      box(0,1.26,back+.93,6.13,.11,1.35,ivory)
      sign(0,.82,back+1.62,3.33,.61,'之江文创　↓ B1')
    }else{
      // A compact shop set into the far wall of the lower lobby.
      box(0,1.97,back+.14,7.6,3.79,.28,'#d17b60',a.brick)
      sign(0,3.33,back+.3,3.31,.62,names[1],true)
      for(const s of [-1,1]){
        box(s*2.66,1.76,back+.34,1.6,2.31,.15,oak)
        box(s*2.66,1.76,back+.44,1.43,2.14,.06,pane,a.glass)
        for(const v of [.91,1.66,2.41])box(s*2.66,v,back+.5,1.56,.061,.069,oak)
        box(s*1.5,1.58,back+.66,.12,3,.79,oak)
      }
      for(let i=0;i<4;i++)box(0,.34+i*.65,back+.66,2.9,.084,.76,oak)
      for(let i=-2;i<=2;i++){
        box(i*.53,.65,back+.74,.4,.51,.19,colors[i+2])
        print(i*.53,1.99-lowerStorey,back+.92,i+3,.45)
      }
      sign(1.36,1.57,back+1.11,.56,2.12,'之江文创')
    }
  }
}
