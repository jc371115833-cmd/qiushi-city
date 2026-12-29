import * as T from 'three'
import {Art,painted,pi} from './art'
import {facade,roof,cream,sand,wood,slate} from './facade'
import type {Building} from './campus'
import {readingRoom} from './reading-rooms'

type Wall=ReturnType<typeof facade>
const red='#773829',pine='#27594b',ash='#aea38c'

// A quoin is toothed into the courses of the brickwork. Alternate the
// lengths instead of painting a continuous stripe over the corner.
function blocks(f:Wall,u:number,h:number,color:string){
  const rows=Math.round(h/.435)
  f.box(u,h/2,.079,.89,h,.15,'#685348')
  for(let j=0;j<rows;j++)
    f.box(u,(j+.5)*h/rows,.126,j%2?1.11:.92,h/rows-.025,.29,color)
}

function sash(a:Art,f:Wall,u:number,v:number,w:number,h:number,tint:string,bays=2){
  f.box(u,v,.037,w+.18,h+.19,.1,'#42291f')
  f.box(u,v,.097,w,h,.078,tint)
  f.box(u,v,.144,w-.21,h-.2,.04,'#3c4e55',Math.cos(u*42+v*97)>.1?a.lit:a.glass)
  for(let j=1;j<bays;j++)f.box(u+w*(j/bays-.5),v,.178,.096,h,.054,tint)
  for(const level of [.237,-.22])f.box(u,v+level*h,.18,w,level>0?.124:.059,.077,tint)
  f.box(u,v-h/2-.138,.122,w+.28,.12,.32,ash)
}

function dormitoryPortal(a:Art,b:Building,y:number,h:number){
  const facing=b.name==='东斋'?-1:1,angle=facing*pi/2
  const x=b.x+facing*(b.w/2+.94),z=b.z
  a.box(x-facing*.5,y+h/2,z,1,h,13.6,'#ffebe1',a.brick)
  a.box(x-facing*.84,y+h+.06,z,3.38,.26,14.85,wood)
  a.box(x-facing*1.13,y+h+.19,z,4.12,.16,14.86,'#8c3724')
  const f=facade(a,x,y,z,angle)
  const trim='#dec7a0'
  f.box(0,.43,.04,13.63,.87,.17,ash)
  f.box(0,4.92,.11,13.62,.27,.27,trim)
  for(const s of [-1,1]){
    for(const u of [2.5,6.37])blocks(f,s*u,h,trim)
    for(let row=0;row<3;row++){
      const v=[2.86,6.92,10.51][row]
      sash(a,f,s*4.43,v,1.48,2.16,red)
      f.box(s*4.43,v+1.38,.11,.185,.41,.18,trim)
    }
  }
  // The upper windows continue behind the arch. The lower panel is sunk
  // into the stone surround, with a narrow transom above the timber door.
  f.box(0,8.59,.097,4.42,7.28,.13,'#ba9978')
  const inner=facade(a,x+facing*.154,y,z,angle)
  for(const v of [6.94,10.52])sash(a,inner,0,v,3.76,2.36,wood,4)
  for(const u of [-1.24,0,1.24]){
    inner.box(u,8.74,.082,1.16,1.03,.136,'#91775e')
    inner.box(u,8.74,.161,1.03,.9,.109,trim)
  }
  f.box(0,2.43,.21,3.48,3.98,.37,wood)
  for(const s of [-1,1]){
    f.box(s*.78,2.08,.422,1.52,3.02,.125,red)
    for(const col of [.431,1.135])for(let j=0;j<3;j++){
      f.box(s*col,1.1+j*.97,.495,.59,.77,.04,'#48221b')
      f.box(s*col,1.1+j*.97,.523,.46,.64,.055,'#843e2c')
    }
    f.box(s*.136,1.9,.56,.064,.48,.137,'#d89b54')
    for(let n=0;n<4;n++)f.box(s*(.19+.38*n),3.94,.417,.322,.54,.072,'#31403c',a.glass)
    f.box(s*1.91,2.37,.556,.57,3.98,.82,cream)
    for(const t of [.63,4.12,4.34])f.box(s*1.91,t,.58,.84,.18,.94,sand)
  }
  f.box(0,4.77,.54,4.72,.78,1.11,cream)
  for(const v of [4.47,5.18,5.32])f.box(0,v,.635,4.98,.133,1.22,sand)
  for(let i=0;i<36;i++){
    const t=(i+.5)/18-1,rise=.928*Math.sqrt(1-t*t)
    f.box(2.36*t,5.33+rise*.5,.685,.135,rise,.965,'#b09879')
  }
  facade(a,x+facing*1.019,y,z,angle).arch(0,5.33,2.364,.952,trim,.208)
  a.part('orb',x+facing*.739,y+4.199,z,.265,.268,.268,cream,a.lantern)
  for(let j=0;j<3;j++)f.box(0,(j+1)*.101,.73-j*.18,4.85,(j+1)*.2,.97-j*.09,'#d3c4a7',a.stone)
}

function clinic(a:Art,b:Building,y:number,h:number){
  const {x,z,w,d}=b,front=z+d/2,f=facade(a,x,y,front,0)
  for(const side of [-1,1]){
    const u=side*2.31
    a.part('post',x+u,y+2.03,front+1.74,.54,4.1,.54,cream)
    for(const v of [.3,3.95])f.box(u,v,1.74,.81,.28,.82,cream)
    f.box(u,4.78,1.74,.69,1.13,.69,ash)
  }
  f.box(0,4.2,.97,5.93,.33,2.61,cream)
  f.box(0,5.35,1.76,5.49,.23,.45,ash)
  for(let i=-6;i<=6;i++)a.part('stem',x+.312*i,y+4.84,front+1.76,.22,1.01,.22,ash)
  f.box(0,2.03,.18,3.12,4,.31,'#835538')
  for(const s of [-1,1])f.box(.72*s,2.01,.359,1.3,2.25,.088,'#343f44',a.lit)
  a.label(x,y+3.55,front+.41,2.74,.62,'校医院',0,true)
  for(let j=0;j<3;j++)f.box(0,(j+1)*.12,1.06-j*.11,5.98,.24*(j+1),2.34-j*.281,'#cbbea3',a.stone)
  for(let i=-1;i<=1;i++){
    const u=i*w*.31
    f.box(u,h+1.44,-2.763,2.25,2.99,3.96,'#b2afab',a.greyBrick)
    facade(a,x+u,y,front-.74,0).window(0,h+1.82,1.36,1.43,true,pine)
    for(const s of [-1,1]){
      const tilt=new T.Quaternion().setFromEuler(new T.Euler(0,0,-s*.432))
      a.box(x+u+s*.676,y+h+3.13,front-2.52,1.63,.16,4.46,slate,undefined,tilt)
    }
  }
}

function numberPlate(a:Art,x:number,y:number,z:number,n:number){
  a.panel(x,y,z,.85,.85,painted(128,128,c=>{
    c.fillStyle='#ecd399';c.beginPath();c.arc(64,64,60,0,2*pi);c.fill()
    c.fillStyle='#573926';c.font='bold 90px Georgia,serif';c.textAlign='center'
    c.textBaseline='middle';c.fillText(String(n),64,69)
  }))
}

function materialsLab(a:Art,b:Building,y:number,h:number){
  const {x,z,d,w}=b,front=z+d/2,f=facade(a,x,y,front,0)
  for(let i=-6;i<=6;i++){
    const u=i*(w-1.76)/13
    for(const v of [2.43,6.98]){
      if(i===0&&v<4)continue
      sash(a,f,u,v,1.33,3.2,red,3)
    }
  }
  for(let i=0;i<14;i++)f.box((i-6.5)*(w-1.76)/13,h/2,.21,.46,h,.54,'#ffddd1',a.brick)
  f.box(0,2.11,.17,1.69,3.96,.32,wood)
  f.box(0,2.62,.346,1.45,2.12,.04,'#3a5058',a.lit)
  f.box(0,2.19,.376,.09,3.77,.077,red)
  a.label(x,y+3.784,front+.535,3.368,.526,'学术共享空间',0,true)
  numberPlate(a,x+1.29,y+2.61,front+.487,5)
  for(let i=0;i<4;i++){
    const h=(i+1)*.178,p=1.468-i*.318
    f.box(0,h*.5,p,4.78,h,.326,'#aba18c')
    f.box(0,h*.5+.013,p,1.98,h+.023,.341,'#a93820')
  }
}

export function earlyHall(a:Art,b:Building,y:number){
  const {x,z,w,d,name}=b
  const pair=name==='东斋'||name==='西斋',clinicBlock=name==='校医院'
  const science=name==='科学馆',lab=name==='五号楼',north=name==='北斋'
  if(!pair&&!clinicBlock&&!science&&!lab&&!north)return false
  const h=lab?9.3:12.6
  const color=clinicBlock?'#c1bfbd':pair?'#fff1db':science?'#ffdfcd':'#ffded3'
  const trim=clinicBlock?pine:red
  a.box(x,y-1.96,z,w+.1,4.06,d+.1,'#c6baaa',a.stone)
  if(science||lab)readingRoom(a,b,y,h)
  else a.box(x,y+h*.5,z,w,h,d,color,clinicBlock?a.greyBrick:a.brick)
  roof(a,b,y+h,clinicBlock?4.5:2.83,clinicBlock?slate:pair?'#953c27':'#78352a')
  for(let side=0;side<4;side++){
    const t=side*pi/2,span=side%2?d:w,depth=side%2?w:d
    const f=facade(a,x+Math.sin(t)*depth/2,y,z+Math.cos(t)*depth/2,t)
    const wing=name==='东斋'&&side===3||name==='西斋'&&side===1
    const shortFace=science&&(side===0||side===2)
    if(side===0&&lab){materialsLab(a,b,y,h);continue}
    f.box(0,.384,.06,span,.76,.19,ash)
    f.box(0,.81,.08,span,.097,.27,sand)
    f.box(0,h-.09,.21,span+1.08,.154,.92,wood)
    for(let j=0;j<span-1;j++)f.box(j+.94-span/2,h-.214,.342,.103,.178,.711,wood)
    for(const s of [-1,1]){
      if(!lab&&!clinicBlock)blocks(f,s*(span/2-.42),h,science?'#adac9e':'#d4b995')
      f.box(s*(span/2-1.27),h*.5,.19,.116,h,.152,'#7a4933')
    }
    const count=shortFace?4:wing?11:Math.round(span/3.4)|1
    const step=(span-2.53)/count
    for(let row=0;row<b.levels;row++){
      const rise=h/b.levels,v=rise*(row+(row===0?.622:.523))
      if(row>0&&(row===1||!pair))
        f.box(0,row*rise+(pair?.74:0),.155,span+.53,.218,.38,science?ash:sand)
      for(let j=0;j<count;j++){
        const u=step*(j-(count-1)/2)
        if(wing&&Math.abs(u)<6.96)continue
        if(!row&&Math.abs(u)<1&&((clinicBlock||north)&&side===0||science&&side===3))continue
        const width=shortFace?row===0?2.3:3.21:pair?1.53:clinicBlock?1.99:1.75
        sash(a,f,u,v,width,shortFace?2.49:pair?2.16:2.41,trim,shortFace||clinicBlock?3:2)
        if(row===0&&!science&&!lab)f.box(u,.398,.157,.69,.313,.147,'#423e38')
        if(!clinicBlock&&!lab)f.box(u,v+1.394,.107,.166,.394,.19,science?'#b8ad95':'#dbb593')
      }
    }
    if(north&&side===0||science&&side===3){
      f.box(0,1.78,.153,3.35,3.55,.331,wood)
      for(const s of [-1,1]){
        f.box(s*.79,2.12,.364,1.33,2.31,.095,'#455052',a.lit)
        f.box(s*1.892,2.05,.232,.38,4.1,.51,sand)
        f.box(s*.144,1.42,.44,.088,.521,.142,'#cc955e')
      }
      f.box(0,4.06,.484,4.593,.23,1.1,cream)
      f.arch(0,4.26,2.08,.764,sand,.207)
      a.label(x+Math.sin(t)*(depth/2+.538),y+3.57,z+Math.cos(t)*(depth/2+.538),
        science?3.68:2.86,.65,science?'科学馆 · 外文馆':name,t,true)
    }
  }
  if(pair)dormitoryPortal(a,b,y,h)
  if(clinicBlock)clinic(a,b,y,h)
  if(science)numberPlate(a,x,y+4.94,z+d/2+.213,4)
  return true
}
