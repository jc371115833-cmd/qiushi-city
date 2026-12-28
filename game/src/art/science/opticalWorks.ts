import {factoryWindow} from './worksWindows'
import {type Front,fronts} from '../core/front'
import {aircon,type ShopKit,type Zone} from '../retail/shopfront'
import {labGlass} from '../teaching/labGlass'
import {levelWork} from '../teaching/labEntry'
import {gallery as g,worksBase,worksBlocks,worksTop} from '../../world/buildings/instrumentWorks'
import {worksDeck} from '../../world/buildings/worksStair'
import {worksGallery} from './worksGallery'
import {worksYard} from './worksYard'

const sides=fronts(worksBlocks[0].p),front=sides[0]
const oxide='#9b5244',clay='#b46454',trim='#c1bcae',bronze='#534e46'

function workshopDoor(k:Zone,x:number,y:number,level:number){
  const f=front
  f.box(k.g,x,y+1.391,.045,2.425,2.792,.133,'#423f3b')
  for(const s of [-1,1]){
    const u=x+s*.545
    f.box(k.finish,u,y+1.173,.133,1.071,2.346,.049,'#908a7a')
    f.face(k.finish,u,y+.511,.166,.949,.852,'#a39985')
    labGlass(f,k,u,y+1.65,.173,.93,1.289,true,'#b4c1b5')
    labGlass(f,k,u,y+2.556,.128,1.034,.325,true)
    f.box(k.metal,x+s*.103,y+1.192,.255,.041,.424,.064,trim)
    for(const h of [1.01,1.381])f.box(k.metal,x+s*.107,y+h,.213,.038,.038,.12,bronze)
  }
  const plaque=x+1.524
  f.box(k.g,plaque,y+1.592,.094,.478,.281,.056,'#2d4355')
  f.panel(k.signs,plaque,y+1.593,.127,.431,.211,['103','2F','302'][level],{width:136,color:'#f7f5e0'})
  if(!level){
    f.box(k.steel,x-1.564,y+1.417,.074,.402,2.014,.099,'#bfa467')
    f.panel(k.signs,x-1.564,y+1.429,.13,.277,1.376,'科工楼',{width:111,vertical:true,color:'#393226'})
    f.box(k.finish,x+1.524,y+1.311,.077,.152,.214,.099,bronze)
    f.box(k.bright,x+1.523,y+1.371,.13,.072,.022,.012,'#84ff8b')
  }
}

// Long aluminium covers run continuously around the corner of the red
// building. Leave the white upright grille proud of both horizontal runs.
function grille(k:Zone,f:Front,a:number,b:number,low:number,h:number,vertical=false){
  const d=vertical?.579:.448,x=(a+b)*.5,mid=low+h/2,n=Math.round(h/(vertical?.176:.12))
  f.box(k.g,x,mid,d*.493,b-a,h,d-.017,vertical?'#484b46':'#554944')
  for(const s of [-1,1])f.box(k.steel,x,mid+s*h/2,d*.496,b-a+.051,.065,d+.041,'#bdbbac')
  for(let j=0;j<n;j++){
    const y=low+(j+.5)*h/n
    f.box(k.metal,x,y,d+.011,b-a,.061,.067,vertical?'#eae6d9':'#9e9d94')
    f.face(k.finish,x,y+.026,d+.048,b-a,.019,'#d7d7c6')
  }
  const count=Math.ceil((b-a)/1.147)
  for(let j=0;j<=count;j++)f.box(k.steel,a+(b-a)*j/count,mid,d+.033,.043,h+.026,.057,vertical?'#e7dec8':'#a9a7a0')
}
function roadSide(k:Zone){
  const rear=sides[2],side=sides[3]
  for(const level of [0,1,2]){
    const y=worksDeck(level)
    for(let j=0;j<6;j++){
      const x=rear.len*(j+.5)/6
      factoryWindow(k,rear,x,y+1.991,2.365,1.583,3,level*3+j)
      if(level>0&&(j+level)%2===0&&j!==4)aircon(rear,k,x-.279,y+.798,.318,1.086)
    }
    for(const [j,u] of [1.722,6.232,9.373].entries())factoryWindow(k,side,u,y+1.96,j?1.747:2.432,1.531,2,level+j)
    for(const x of [3.412,11.119])rear.box(k.stucco,x,y+1.986,.087,.32,3.745,.219,oxide,1.849)
    if(level<2){
      grille(k,rear,16.811,rear.len+.423,y-.18,1.231)
      grille(k,side,.411,3.84,y-.18,1.231)
    }else aircon(side,k,2.783,y+.621,.281,1.072)
  }
  for(const x of [5.63,13.969]){
    rear.line(k.steel,[x,-.271,.239],[x,worksTop-.293,.239],.064,'#c1bcac')
    for(let i=0;i<4;i++)rear.box(k.metal,x,1.119+3.25*i,.177,.172,.073,.261,bronze)
  }
  grille(k,rear,15.511,16.816,-.155,worksTop+.161,true)
  for(const x of [2.788,8.465])rear.wire(k.metal,x,x+3.879,7.913,.641,.331,.019,bronze)
}
function shell(k:Zone){
  const h=worksTop
  k.stone.floor(worksBlocks[0].p,h-.06,'#676660',3.766)
  sides.forEach((s,i)=>{
    const x=s.len/2
    s.face(k.stucco,x,(h-1.09)*.5,0,s.len,h+1.09,i?clay:oxide,3.94)
    s.box(k.stone,x,-.221,.024,s.len,1.515,.083,'#82776a',1.848)
    s.box(k.stucco,x,h-.173,.032,s.len+.041,.303,.196,oxide,1.89)
    s.box(k.stone,x,h-.012,.046,s.len+.177,.079,.301,trim,1.576)
    for(let j=0;j<g.levels;j++)s.face(k.finish,x,worksDeck(j)+.568,.067,s.len,.022,'#82473d')
  })
  for(let j=0;j<g.bays;j++)for(let level=0;level<3;level++){
    const x=front.len*(j+.5)/g.bays,y=worksDeck(level)
    if(j===2)workshopDoor(k,x,y,level)
    else factoryWindow(k,front,x,y+1.865,2.458,1.759,3,j+level)
  }
  for(let j=0;j<4;j++)factoryWindow(k,sides[1],(j+.5)*sides[1].len/4,9.688,2.365,1.607,3,j+5)
  roadSide(k)
  worksGallery(k)
}
export function opticalWorks(kit:ShopKit){
  kit.zone(front,k=>levelWork(k,worksBase,()=>shell(k)),77)
  worksYard(kit)
}
