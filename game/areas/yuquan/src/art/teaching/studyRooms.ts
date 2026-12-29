import {PI} from '../../math'
import {Geo,canvasMap} from '../core/mesh'
import {MeshBasicMaterial} from 'three'
import {RoomKit,loc,pale,ink,brass,teak} from '../library/libraryKit'
import {labBenches,wingDesks,studyWings,type WingRoom} from '../../world/buildings/studyWings'
import type {HallNumber} from '../../world/buildings/studyDesks'
import {smartStudy} from './studyFurniture'

const forest='#215049',steel='#53636c',white='#fafaf6',blue='#276292'
const roomColor={lab:'#205980',seminar:'#275b50',study:'#935027'}

// A shared atlas of wall exhibits, one row per building. Diagrams are drawn
// at run time, so no reference photograph is bundled with the game.
let prints:MeshBasicMaterial|undefined
function sciencePrints(){
  return prints??=new MeshBasicMaterial({map:canvasMap(1536,1536,c=>{
    const fields=[
      ['数字信号','脉冲序列','载波调制'],['电机与控制','相位与周期','系统响应'],
      ['光的干涉','偏振与传播','光谱分析'],['晶格结构','晶面取向','晶体缺陷']
    ]
    for(const [row,titles] of fields.entries())for(const [col,text] of titles.entries()){
      const color=['#844626','#1a4c6c','#146365','#7c4232'][row]
      c.save();c.translate(512*col,row*384)
      c.fillStyle='#eeeae2';c.fillRect(0,0,512,384)
      c.fillStyle=color;c.fillRect(0,0,512,81)
      c.font='bold 38px "Microsoft YaHei"';c.fillStyle='white';c.fillText(text,29,56)
      c.font='26px Arial';c.fillText('0'+(col+1),438,54)
      c.strokeStyle='#c8cdcd';c.lineWidth=1
      for(let x=36;x<482;x+=22){c.beginPath();c.moveTo(x,112);c.lineTo(x,345);c.stroke()}
      for(let y=118;y<349;y+=22){c.beginPath();c.moveTo(34,y);c.lineTo(478,y);c.stroke()}
      if(row===3){
        for(let i=0;i<9;i++)for(let j=0;j<5;j++){
          if(col===2&&i===4&&j===2)continue
          const x=68+i*45+(col===1?j%2*21:0),y=139+j*45
          c.beginPath();c.arc(x,y,13,0,2*PI);c.fillStyle=(i+j)%2?'#c58351':color;c.fill()
        }
      }else for(let j=0;j<2;j++){
        c.beginPath();c.lineWidth=5;c.strokeStyle=j?'#d2803b':color
        for(let x=0;x<=432;x++){
          const t=x/432,phase=2*PI*(2+col)*t,carrier=Math.sin(phase*4)
          const wave=row===0?(col===2?carrier*Math.sin(phase):Math.sign(Math.sin(phase*(j+1)+.015))):
            row===1?Math.sin(phase+j*2.09)*(col===2?Math.exp(-3*t):1):Math.sin(phase*(1+j*.25)+col*.8)
          c.lineTo(39+x,228+(row===0?(j-.5)*118:0)-wave*(row===0?34:87))
        }
        c.stroke()
      }
      c.restore()
    }
  })})
}

function exhibits(k:RoomKit,pictures:Geo,no:HallNumber,r:WingRoom){
  const x=r.u-r.w/2+.149
  for(let i=0;i<3;i++){
    const d=6.38+i*2.636
    k.box(x,1.898,d,.078,1.395,1.829,teak)
    k.box(x+.047,1.898,d,.018,1.334,1.767,pale)
    const p=x+.061
    pictures.quad(loc(p,1.28,d-.826),loc(p,1.28,d+.826),loc(p,2.516,d+.826),loc(p,2.516,d-.826),
      '#ffffff',[(i+.005)/3,1-(no-.004)/4,(i+.995)/3,1-(no-.996)/4])
    const z=2*r.u-x
    k.box(z,2.565,d,.089,.899,2.195,forest)
    for(const s of [-1,1])k.light(z-.052,2.565,d+s*.531,.018,.787,1.017,'#c1d2cf')
    for(let a=0;a<5;a++)k.box(z-.072,2.926-a*.095,d,.078,.041,2.06,'#e3e5df')
    k.box(z-.072,2.094,d,.178,.085,2.272,'#b29573')
  }
}

// Three broad, dark green window bays with timber radiator grilles. Use the
// same six slices of the frosted scene for each set of windows.
function glazing(k:RoomKit,panes:Geo,x:number,d:number,width:number,n:number,dir:number,smart:boolean){
  const pitch=width/n,frame=smart?forest:'#5f5646'
  for(let i=0;i<n;i++){
    const u=x+pitch*(i-(n-1)/2),span=pitch-.34
    k.box(u,1.94,d,span,2.22,.12,frame)
    for(let j=0;j<4;j++){
      const a=u+(j-1.5)*(span-.08)/4,b=(span-.08)/8-.023,z=d+dir*.079
      const uv=(i+j/4)/n
      panes.quad(loc(a-b,.912,z),loc(a+b,.912,z),loc(a+b,2.97,z),loc(a-b,2.97,z),'#ffffff',[uv,0,uv+.25/n,1])
    }
    k.box(u,2.447,d+dir*.096,span,.061,.076,frame)
    k.box(u,.818,d+dir*.037,span+.129,.095,.29,'#dfd4be')
    k.box(u,.389,d,span-.18,.686,.168,smart?'#b1916a':'#a8a9a5')
    for(let row=0;row<8;row++)k.box(u,.106+row*.077,d+dir*.096,span-.227,.043,.051,smart?'#ecc795':'#cdcfc6')
    k.glowPatch(u,.017,d+dir*.94,span,2.5,'#fff8cf')
  }
}

export function acousticCeiling(k:RoomKit,u:number,d:number,w:number,l:number,h:number){
  k.box(u,h-.041,d,w,.062,l,'#f9faf6')
  for(let x=-w/2;x<w/2;x+=.647)k.box(u+x,h-.077,d,.018,.018,l,'#b8b8b2')
  for(let z=-l/2;z<l/2;z+=.647)k.box(u,h-.077,d+z,w,.018,.018,'#b8b8b2')
}

export function rearStudy(k:RoomKit,panes:Geo,level:number,h:number,no:HallNumber){
  k.box(0,.002,23.775,14.72,.009,18.31,'#8199aa')
  acousticCeiling(k,0,23.775,14.72,18.28,h)
  for(const s of [-1,1]){
    k.box(s*1.58,1.24,14.55,.089,2.48,.283,forest)
    for(const u of [1.84,5.19])for(const d of [16.98,21.46,25.94,30.42]){
      k.box(u*s,h-.11,d,.156,.073,3.41,steel)
      k.light(u*s,h-.153,d,.112,.023,3.31,'#f5ffff')
      k.glowPatch(u*s,.016,d,.89,3.67,'#e7fbff')
    }
  }
  k.box(0,2.495,14.55,3.25,.1,.28,forest)
  k.print(0,2.887,14.431,2.978,.498,'智慧自习室   '+level+'F',white,forest)
  k.print(0,2.887,14.672,2.978,.498,'中央楼梯   ·   出口',white,forest,PI)
  glazing(k,panes,0,32.819,13.51,3,-1,true)
  smartStudy(k,level,no)
}

// Electronics benches include oscilloscope traces, a monitor, a patchboard
// and a storage pedestal. All protrusions stay within the solid workbench.
function lab(k:RoomKit,room:WingRoom,optics:boolean){
  const motor=room.code==='115'||room.code==='116'
  for(const [i,{u,d,w,l}] of labBenches(room).entries()){
    k.contact(u,0,d,w,l)
    k.box(u,.782,d,w,.087,l,'#e8edef')
    k.box(u,.707,d,w-.04,.071,l-.063,blue)
    k.box(u-.735,.353,d,.571,.682,l-.108,'#d0dadb')
    for(let j=0;j<3;j++){
      k.box(u-.735,.157+j*.207,d-.429,.528,.19,.051,blue)
      k.box(u-.735,.201+j*.207,d-.461,.249,.032,.017,'#a7c6da')
    }
    for(const s of [-1,1])k.box(u+.935,.346,d+s*.345,.084,.683,.092,steel)
    k.box(u,1.02,d+.372,w-.065,.457,.111,blue)
    k.box(u-.536,1.025,d+.179,.057,.4,.059,steel)
    k.box(u-.536,1.235,d+.17,.795,.47,.078,ink)
    k.box(u-.536,1.236,d+.122,.742,.411,.019,'#102339')
    for(let j=0;j<8;j++){
      const width=.117+.354*((j*3+i)%7)/7
      k.light(u-.836+width/2,1.397-j*.043,d+.108,width,.013,.007,['#d39b54','#7dcac6','#768ebc'][j%3])
    }
    k.box(u-.528,.851,d-.221,.667,.047,.207,steel)
    if(optics){
      k.box(u+.417,.859,d,1.133,.072,.764,steel)
      for(const x of [.141,.549,.843]){
        k.pole(u+x,.88,d,.038,.292,ink)
        k.bar(loc(u+x-.032,1.195,d),loc(u+x+.032,1.195,d),.195,ink)
        k.bar(loc(u+x-.039,1.195,d),loc(u+x+.039,1.195,d),.153,'#7cb4bb')
      }
      k.light(u+.466,1.195,d,1.048,.013,.013,i%2?'#ff7a61':'#53ffa5')
      continue
    }
    k.box(u+.415,1.052,d+.167,.854,.46,.298,'#e8e9e5')
    k.box(u+.291,1.069,d+.014,.547,.324,.024,'#0d3042')
    for(let j=0;j<24;j++)k.light(u+.041+.021*j,1.067+.087*Math.sin((i+1)*.43*j),d-.005,.021,.015,.008,'#7ceda4')
    for(let j=0;j<3;j++)k.box(u+.687,.944+j*.115,d-.016,.092,.079,.08,j===0?'#de7c35':steel)
    if(motor){
      k.box(u+.422,.863,d-.237,.593,.066,.304,steel)
      k.bar(loc(u+.218,1.005,d-.234),loc(u+.551,1.005,d-.234),.133,blue)
      k.bar(loc(u+.551,1.005,d-.234),loc(u+.712,1.005,d-.234),.026,'#b9c2c6')
    }else{
      k.box(u+.38,.854,d-.24,.531,.046,.254,forest)
      for(let j=0;j<5;j++)k.box(u+.197+j*.092,.888,d-.231,.062,.031,.115,j===3?brass:ink)
    }
  }
}

function seminar(k:RoomKit,r:WingRoom,modern:boolean){
  const tint=modern?white:'#d6ad7f'
  for(const [i,{u,d}] of wingDesks(r).entries()){
    k.contact(u,0,d-.216,1.19,1.033)
    k.box(u,.757,d,1.189,.067,.556,tint)
    for(const s of [-1,1]){
      k.box(u+s*.512,.356,d,.054,.713,.091,steel)
      k.box(u+s*.512,.039,d,.074,.067,.51,steel)
      k.box(u+s*.231,.236,d-.47,.038,.456,.323,steel)
    }
    k.box(u,.457,d-.47,.507,.055,.424,tint)
    k.box(u,.685,d-.676,.499,.476,.059,modern?'#d7e3e3':teak)
    if(i%3!==1){
      k.box(u+.231,.804,d,.31,.021,.234,['#7c493f',forest,'#255586'][i%3])
      k.box(u+.231,.823,d,.286,.019,.209,pale)
    }
  }
}

export function sideRooms(k:RoomKit,panes:Geo,no:HallNumber,level:number,h:number){
  const pictures=new Geo()
  for(const r of studyWings(no,level)){
    const {u,w,kind,code,title}=r,color=roomColor[kind],modern=no===4||no===1
    // Long, daylit corridor. Recessed doorways open onto a clear central aisle.
    glazing(k,panes,u,.676,w-1.257,2,1,modern)
    for(const s of [-1,1]){
      k.box(u+s*.93,1.24,3.8,.083,2.48,.261,forest)
      k.box(u+s*1.06,1.24,3.661,.064,2.48,.047,brass)
      k.box(u+s*w*.237,h-.068,2.037,1.695,.114,.343,steel)
      k.light(u+s*w*.237,h-.129,2.037,1.612,.028,.272)
      const x=u+s*(w/4+.521)
      k.box(x,1.95,3.693,w/2-1.696,1.275,.083,forest)
      k.box(x,1.95,3.642,w/2-1.816,1.166,.028,'#829997')
      k.box(x,2.236,3.611,w/2-1.757,.049,.06,forest)
      k.box(x,1.95,3.606,.056,1.23,.066,forest)
      k.box(x,1.294,3.595,w/2-1.592,.087,.211,teak)
      for(const d of [5.94,9.053,12.166]){
        k.box(u+s*1.985,h-.136,d,.244,.068,1.83,steel)
        k.light(u+s*1.985,h-.177,d,.185,.019,1.741,'#f9fffb')
        k.glowPatch(u+s*1.985,.01,d,1.015,2.287,'#eefaff')
      }
    }
    k.box(u,2.494,3.8,1.952,.106,.271,forest)
    k.print(u,2.88,3.652,3.124,.497,code+'  '+title,white,color)
    k.print(u,2.88,3.927,2.52,.415,u<0?'←  主楼梯':'主楼梯  →',pale,ink,PI)
    k.box(u,.005,1.937,w,.01,.069,color)
    k.box(u,.005,2.062,w,.01,.036,brass)
    k.box(u,1.811,14.402,w-.934,1.689,.122,'#afb6ad')
    k.box(u,1.811,14.326,w-1.065,1.591,.039,forest)
    k.print(u,1.951,14.295,3.281,.589,title,pale,forest)
    k.box(u,1.007,14.261,w-.927,.063,.182,'#bdb9aa')
    exhibits(k,pictures,no,r)
    if(kind==='lab')lab(k,r,no===3)
    else seminar(k,r,modern)
  }
  k.group.add(pictures.mesh(sciencePrints(),false,false))
}
