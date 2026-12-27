import * as T from 'three'
import {Batch,flatMat} from '../core/mesh'
import {Front} from '../core/front'
import type {Surfaces} from '../core/surfaces'
import {lectureFinish,brass,linen,mahogany,wood,wine as red} from './lectureFinish'
import {cycad} from './scienceCourt'
import {terrace as floor,firstDoor,hallDoor} from '../../world/buildings/scienceHall'

export function foyer(s:Surfaces){
  const root=new T.Group(),b=new Batch(),mat=lectureFinish()
  const g=b.get(mat.plain),steel=b.get(s.metal),stone=b.get(mat.stone),lamp=b.get(s.lit)
  const finish=flatMat({transparent:true,opacity:.3,depthWrite:false,side:T.DoubleSide})
  finish.forceSinglePass=true
  const pane=b.get(finish),dark='#302d29'
  const entry=new Front([-10.331,-firstDoor],[10.331,-firstDoor])
  const frame=(f:Front,x:number,width:number,h0:number,h1:number,open=false)=>{
    const m=(h0+h1)/2,h=h1-h0
    f.face(pane,x,m,0,width,h,'#487077')
    for(const u of [-1,1]){
      f.box(steel,x+u*width/2,m,0,.058,h,.081,dark)
      f.box(steel,x,m+u*h/2,0,width,.066,.081,'#45423e')
      if(h>2){
        f.box(steel,x,h0+.061,.037*u,width,.126,.015,'#857665')
        f.box(g,x,h0+.943,.004*u,width,.09,.004,red)
        const hand=x+width*(open?.27:.376)
        f.line(steel,[hand,h0+.719,.094*u],[hand,h0+1.623,.094*u],.023,'#e6c68c')
        for(const y of [.81,1.491])f.line(steel,[hand,h0+y,.094*u],[hand,h0+y,0],.019,'#d9c591')
      }
    }
  }
  const w=entry.len/2
  for(let j=0;j<16;j++)frame(entry,(j+.5)*w/8,w/8,floor+2.425,5.664)
  for(const sign of [-1,1]){
    for(let j=0;j<7;j++)frame(entry,w+sign*(1.919+(w-1.919)*(j+.5)/7),(w-1.919)/7,floor,floor+2.427)
    const a=sign*1.932
    frame(new Front([a,-firstDoor],[a,-firstDoor+1.033]),.512,1.024,floor,floor+2.391,true)
  }
  stone.box(0,floor-.08,-5.422,20.68,.16,6.438,'#d6cec0',0,3.125)
  g.box(0,6.277,-5.434,20.813,.202,6.579,'#e2dacf')
  for(const side of [-1,1]){
    g.box(side*10.437,4.279,-5.432,.214,4.089,6.657,linen)
    g.box(side*10.297,floor+.196,-5.432,.106,.392,6.436,wood)
    g.box(side*10.292,floor+2.856,-5.432,.119,.121,6.479,brass)
    g.box(side*6.049,4.476,-hallDoor,9.348,4.377,.242,linen)
    g.box(side*6.049,floor+.299,-hallDoor+.14,9.349,.598,.121,wood)
    const col=side*4.103
    stone.box(col,4.269,-5.412,.493,3.919,.493,'#c7b096',0,3.67)
    for(const y of [floor+.18,6.027])g.box(col,y,-5.412,.557,.306,.559,wood)
    g.box(col,floor+.351,-5.412,.557,.021,.559,brass)
    const bx=side*8.71
    g.box(bx,floor+.445,-5.76,.942,.886,2.501,mahogany)
    g.box(bx,floor+.933,-5.76,1.096,.104,2.607,'#9b5d43')
    g.box(bx,floor+.871,-5.76,1.069,.023,2.573,brass)
    for(let j=0;j<8;j++){
      g.box(bx-side*.483,floor+.471,-4.742-j*.281,.033,.744,.239,'#874139')
      const count=side>0?1+(j*7)%5:1
      for(let k=0;k<count;k++){
        const x=bx-side*.11,z=-4.838-j*.265,h=floor+.991+k*.019
        g.box(x,h,z,.376,.017,.236,k%2?'#bc8b78':'#ebd7be')
        g.box(x,h+.009,z,.249,.003,.104,side>0?'#154358':'#868684')
      }
    }
    cycad(g,b.get(s.trim),9.613*side,floor,-7.873,1.269,245+side)
    const jamb=side*1.426,door=side*1.34
    g.box(jamb,floor+1.262,-hallDoor,.203,2.524,.392,mahogany)
    g.box(door,floor+1.202,-9.27,.083,2.38,1.038,'#744137')
    for(const dz of [-8.858,-9.671])g.box(door,floor+1.205,dz,.126,2.388,.069,mahogany)
    for(const y of [floor+.125,floor+1.1,floor+2.271])g.box(door,y,-9.27,.126,.127,1.037,mahogany)
    steel.pole(door-side*.089,floor+.812,-9.636,.023,.023,.522,brass)
    g.flat(side*3.51,floor+.003,-5.417,.063,6.278,'#725648')
    g.flat(side*3.615,floor+.003,-5.417,.021,6.278,brass)
    const notice=new Front([side*2.14,-hallDoor+.152],[side*2.14+1,-hallDoor+.152])
    notice.panel(root,.03,3.833,.03,.792,.433,side<0?'报 告 厅':'117',{bg:mahogany,color:linen,border:brass,width:256})
  }
  g.box(0,5.544,-hallDoor,2.768,1.56,.242,linen)
  g.box(0,4.824,-hallDoor,3.178,.173,.387,mahogany)
  const sign=new Front([-1,-hallDoor+.22],[1,-hallDoor+.22])
  sign.panel(root,1,5.384,0,3.851,.666,'117  ·  学 术 报 告 厅',{bg:'#532725',color:'#f5d7a2',border:brass,sub:'AUDITORIUM',emissive:.72,width:768})
  const exit=new Front([1,-firstDoor-.088],[-1,-firstDoor-.088])
  exit.panel(root,1,5.14,0,.933,.274,'↓  出口 EXIT',{bg:'#037657',emissive:.811,width:256})
  for(const j of [0,1,2])for(let i=-3;i<4;i++){
    const x=i*3.058,d=2.975+j*2.041
    g.pole(x,6.141,-d,.148,.152,.043,'#806445',18)
    lamp.pole(x,6.122,-d,.127,.127,.025,'#fff6d8',18)
  }
  b.finish(root,false)
  return {root,update(night:number){finish.opacity=.29-.12*night}}
}
