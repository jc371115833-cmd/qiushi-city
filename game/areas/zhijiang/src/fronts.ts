import * as T from 'three'
import {Art,painted,pi} from './art'
import {serviceFloors,zengWings,type Building} from './campus'
import {cream,facade,roof,sand,slate,wood} from './facade'

// The 2002 photograph shows two storeys round a court. Cut an actual
// arched edge under each lintel. In the wings the parapet below also curves.
export function teachingCourt(a:Art,b:Building,y:number){
  for(const [i,wing] of zengWings(b).entries()){
    const {x,z,w,d}=wing,link=i===1,front=z+d/2,h=link?8.42:9.13
    const red='#ffdfd4'
    a.box(x,y-1.94,z,w,3.96,d,'#ccbda7',a.stone)
    a.box(x,y+h*.5,z-.22,w-.01,h,d-.44,red,a.brick)
    if(link)a.box(x,y+h,z,w,.22,d,sand)
    else roof(a,wing,y+h,1.94,'#914530')
    for(let face=0;face<4;face++){
      if(face===1&&i!==2||face===3&&i!==0)continue
      const span=face%2?d:w,depth=face%2?w:d,t=face*pi/2
      const f=facade(a,x+Math.sin(t)*depth/2,y,z+Math.cos(t)*depth/2,t)
      const bays=face%2?3:2
      const step=span/bays,r=(step-.6)/2,spring=h-1.65
      f.box(0,.28,-.176,span,.56,.355,cream)
      f.box(0,h-.04,.025,span+.1,.28,.613,cream)
      f.box(0,4.432,-.09,span,1.32,.424,'#e4e0d3')
      f.box(0,5.12,.076,span,.103,.177,slate)
      for(let k=0;k<=bays;k++){
        const u=(k-bays*.5)*step
        f.box(u,h*.5,-.067,.61,h,.612,red,a.brick)
        if(link)f.box(u,4.39,.11,.17,1.03,.185,wood)
      }
      for(let k=0;k<bays;k++){
        const u=(k+.5-bays*.5)*step
        for(const [v,m] of [[2.07,3.49],[(h+4.86)/2,h-5.11]]){
          f.box(u,v,-.014,r*2,m,.146,'#263d43',a.glass)
          for(const j of [-1,0,1])f.box(u+j*r/2,v,.076,.061,m,.11,'#774c39')
          f.box(u,v+.53,.073,r*2,.054,.112,'#906756')
        }
        for(let j=0;j<30;j++){
          const t=(j+.5)/15-1,curve=1.163*Math.sqrt(1-t*t),base=spring+curve
          f.box(u+t*r,(base+h)/2,.147,r/15+.006,h-base,.155,red,a.brick)
          if(!link)f.box(u+t*r,1.044-curve/2,.127,r/15+.007,1.893-curve,.169,red,a.brick)
        }
        f.arch(u,spring,r,1.163,'#d0ad91',.101)
        if(link)for(const s of [-1,1])f.box(u+s*.173,1.417,.166,.061,.62,.135,'#d2a162')
      }
    }
    if(link){
      a.box(x,y+4.39,front+.246,6.96,1.094,.245,wood)
      a.label(x,y+4.39,front+.374,6.79,.989,'曾宪梓教学楼',0,true)
      for(const side of [-1,1]){
        const edge=facade(a,x+side*w*.5,y,front+1.8,-side*pi/2)
        edge.window(0,2.192,2.38,2.441,true)
        edge.window(0,6.56,2.38,2.441,true)
      }
    }
  }
}

// An in-world wayfinding directory, placed on a wall panel rather than on
// the glazing. Let the same strings drive the interior and exterior labels.
function directory(a:Art,x:number,y:number,z:number,floor:string,name:string,kiosk:boolean){
  a.panel(x,y,z,1.81,2.223,painted(384,472,c=>{
    c.fillStyle=kiosk?'#632f24':'#18423d';c.fillRect(0,0,384,472)
    c.lineWidth=6;c.strokeStyle='#c59b60';c.strokeRect(9,9,366,454)
    c.textAlign='center'
    c.fillStyle='#ebc380';c.font='bold 133px Georgia';c.fillText(floor,192,157)
    c.fillRect(39,199,306,5);c.fillStyle='#fff2cf'
    c.font='bold 78px STKaiti,KaiTi,serif'
    const cut=name.length>=5?2:0
    if(cut)c.fillText(name.slice(0,cut),192,302)
    c.fillText(name.slice(cut),192,cut?409:345,326)
  }))
}

export function serviceEntrance(a:Art,b:Building,y:number){
  const {x,z,d,w}=b,front=z+d/2,visitor=b.room==='visitor'
  const f=facade(a,x,y,front,0),mullion=visitor?wood:'#204336'
  const labels=serviceFloors[b.room!]
  f.box(0,1.981,.21,w-.53,3.961,.32,visitor?'#9a5b3b':'#dac8a5')
  f.box(0,3.78,1.068,10.321,.234,2.15,slate)
  f.box(0,4.19,2.036,9.652,.841,.215,mullion)
  f.box(0,4.695,2.069,10.166,.153,.418,sand)
  a.label(x,y+4.212,front+2.17,9.182,.942,visitor?'之江校区访客中心':'李作权学生活动中心',0,true)
  for(const s of [-1,1]){
    const count=visitor?2:5,width=(w*.5-4.66)/count
    for(let i=0;i<count;i++){
      const u=s*(4.31+(i+.5)*width)
      f.box(u,1.981,.416,width,3.353,.129,mullion)
      f.box(u,1.985,.516,width-.146,3.02,.081,'#345159',a.lit)
      f.box(u,2.74,.595,width,.093,.115,mullion)
      if(!visitor)f.box(u,1.138,.594,width,.094,.107,'#dfbc6e')
    }
    f.box(3.137*s,1.836,.475,2.396,3.686,.407,visitor?'#a0654d':'#cfbea7')
    directory(a,x+3.137*s,y+1.948,front+.696,s<0?'1F':'B1',labels[s<0?0:1],visitor)
    f.box(4.285*s,1.873,.352,.259,3.747,.654,mullion)
    f.box(s*3.137,3.466,.87,1.824,.121,.827,wood)
    f.box(s*3.137,3.381,1.04,1.433,.06,.177,'#ffe7b5',a.lantern)
    f.box(s*.995,1.843,.521,1.961,3.681,.155,mullion)
    f.box(s*.991,2.08,.609,1.762,2.764,.071,'#2a444b',a.lit)
    f.box(s*.991,2.814,.669,1.841,.132,.086,mullion)
    f.box(s*.167,1.396,.728,.084,.731,.192,'#d9af62')
    for(let k=0;k<=4;k++)f.box(s*(.52+k),3.571,1.09,.064,.213,1.966,mullion)
  }
}

// High windows and a covered entry distinguish the fitness stop. The
// weights pictogram and sign placement are game wayfinding.
export function gymFront(a:Art,b:Building,y:number){
  const {x,z,w,d}=b,front=z+d/2,f=facade(a,x,y,front,0)
  f.box(0,.46,.082,w,.909,.253,'#cbbca9',a.stone)
  for(const s of [-1,1]){
    for(let i=0;i<3;i++){
      const u=s*(5.067+i*3.435)
      f.box(u,4.03,.116,2.633,5.307,.161,'#542e24')
      f.box(u,4.04,.211,2.45,5.091,.093,'#335464',a.lit)
      f.box(u,1.253,.241,2.912,.19,.413,sand)
      for(const delta of [-1,1])f.box(u+delta*.426,4.03,.281,.071,5.245,.077,wood)
      for(let j=0;j<4;j++)f.box(u,2.486+j*1.026,.28,2.51,.091,.11,wood)
      f.arch(u,6.613,1.433,.634,'#c1a682',.213)
    }
    f.box(s*3.03,4.122,.281,.691,8.26,.625,'#fff0d5',a.brick)
    f.box(s*1.216,1.75,.24,2.39,3.523,.36,'#243e3b')
    f.box(s*1.216,1.768,.441,2.127,3.07,.108,'#425b62',a.lit)
    f.box(s*.198,1.417,.576,.087,.622,.161,cream)
    for(const t of [.42,3.29,7.82])f.box(s*3.03,t,.28,.851,.179,.88,sand)
  }
  f.box(0,3.508,.862,6.86,.27,1.823,slate)
  f.box(0,3.359,1.461,5.531,.085,.238,'#ffe7a8',a.lantern)
  a.label(x,y+4.32,front+.297,4.5,.947,'健身房',0,true)
  a.part('post',x,y+6.27,front+.141,2.312,.284,2.312,cream,undefined,
    new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),pi/2))
  f.box(0,6.27,.308,1.842,.159,.116,'#244b47')
  for(const s of [-1,1])for(let i=0;i<2;i++)
    f.box(s*(.514+i*.196),6.27,.366,.141,1.05-.357*i,.131,'#25534a')
}
