import * as T from 'three'
import {Batch,type Geo} from '../core/mesh'
import {kitchen,kitchenSigns,westRoom,westPanels} from './yishanKitchen'
import {furniture} from './mealSeats'
import {blackCeiling,folded} from './yishanLights'
import {yDeck,yColumn,half,inner,floor,rearEast,rearWest,rearWall,cornerPost,depth} from '../../world/dining/yishan'
import {type Finish} from './yishanFinish'
import {yStairsModel} from './yishanStairs'

const pale='#ede4d5',ivory='#fff8ee'
function shell(b:Batch,f:Finish){
  const g=b.get(f.mat),tile=b.get(f.floor)
  tile.box(0,floor-.167,-15.192,55.975,.334,30.431,'#c5bdae',0,3.411)
  tile.box(0,yDeck+floor-.186,-inner.start/2,55.973,.372,inner.start+.011,'#d0c6b6',0,3.704)
  tile.box(0,yDeck+floor-.186,-26.337,inner.edge*2,.372,6.791,'#c9beab',0,3.704)
  tile.box(0,yDeck+floor-.186,-(depth+29.727)/2,55.973,.372,depth-29.727,'#cfc5b7',0,3.704)
  tile.box(-23.95,floor-.167,-(depth+30.406)/2,8.012,.334,depth-30.406,'#c5bdae',0,3.411)
  g.box((rearEast-inner.edge)/2,6.72,-27.121,inner.edge+rearEast,3.811,1.547,pale)
  g.box((rearWest+inner.edge)/2,2.324,-27.116,inner.edge-rearWest,4.784,1.478,'#f5f3eb')
  // Keep the preparation room behind the south window reveals. Its
  // partition still backs the menu boards inside the public dining room.
  g.box(-21.792,2.307,-4.617,11.92,4.542,.426,'#e5e0d5')
  g.box(-15.967,2.307,-2.35,.269,4.542,4.25,'#e5e0d5')
  g.box(-21.792,2.71,-4.376,11.921,3.311,.045,'#6d7d80')
  for(const x of [-25.697,-21.697,-17.697]){
    g.box(x,.565,-1.179,3.762,1.029,.893,'#758789')
    g.box(x,1.102,-1.179,3.804,.054,.924,'#c1c6c3')
    for(const side of [-1,1]){
      g.box(x+side*1.36,1.942,-1.476,.046,1.668,.044,'#829798')
      g.box(x+side*.71,1.37,-1.326,.619,.489,.407,'#a3aeaa')
      g.box(x+side*.71,1.577,-1.326,.632,.036,.451,'#c9d4d0')
    }
    for(const y of [1.844,2.68])g.box(x,y,-1.376,2.817,.068,.416,'#85989b')
  }
  g.box(-15.74,2.307,-11.614,.311,4.55,9.344,'#e1dfd6')
  g.box(-23.137,2.307,-16.31,9.273,4.546,.373,'#dfdad0')
  g.box(25.505,2.308,-18.301,4.526,4.56,4.13,'#d5d5cb')
  for(const u of yColumn)g.box(u,4.996,-23.085,.621,10.018,.625,ivory)
  yStairsModel(g,g,false)
}
function windowBay(b:Batch,f:Finish,up:boolean,art:Geo){
  const g=b.get(f.mat),bright=b.get(f.lamp),oak=b.get(f.oak)
  const h=up?3.752:4.034,y=up?yDeck:0,s=up?1:-1
  const edge=up?rearEast:rearWest,end=s*half,c=(edge+end)/2
  const span=Math.abs(end-edge),long=rearWall-24.495,mid=24.495+long/2
  const tone=up?'#efe8d7':'#efefed',dark=up?'#d5b590':'#32343c'
  const side=(z:number,k:number,t:number,w:number,col:string)=>
    g.box(edge-s*.086,y+k,-z,.173,t,w,col)
  // Finish the kitchen spine and wrap the end of the stair shaft.
  side(mid,h/2,h,long,tone)
  side(mid,.128,.138,long,'#828784')
  for(let j=0;j<5;j++){
    const z=25.139+j*3.465
    g.box(edge+s*.012,y+h/2,-z,.043,h,.022,'#a19b90')
  }
  if(up){
    g.box(23.197,y+h/2,-27.134,1.823,h,5.248,'#e5ddd1')
    for(const u of [19.989,23.986]){
      g.box(u,y+h/2,-cornerPost,.546,h,.553,ivory)
      oak.box(u,y+.419,-cornerPost,.586,.692,.582,'#c9a579')
      g.box(u,y+.82,-cornerPost,.59,.05,.591,'#ab976c')
    }
  }
  g.box(c,y+h,-mid,span,.14,long,dark)
  for(let j=0;j<5;j++){
    const z=25.756+j*3.627
    if(up){
      g.box(c,y+h-.127,-z,span,.223,.467,tone)
      bright.box(c,y+h-.248,-z,span,.021,.089,'#fff9d5')
    }else{
      g.box(c,y+h-.153,-z,span,.287,.188,'#404247')
      for(let i=0;i<3;i++){
        const x=c+(i-1)*2.436
        g.pole(x,y+h-.446,-z,.101,.113,.283,'#141618',9)
        bright.pole(x,y+h-.457,-z,.087,.088,.021,'#fff2dc',9)
      }
    }
  }
  for(let i=0;i<3;i++){
    const z=32.41+i*3.731,w=1.776
    oak.box(edge+s*.015,y+1.818,-z,.065,1.305,w,'#ad8b6c')
    g.box(edge+s*.056,y+1.818,-z,.04,1.225,w-.085,'#fefff1')
    // Share a single printed landscape atlas with the western snack room.
    const j=(i+(up?2:0))%5,x=edge+s*.081
    art.quad([x,y+1.297,-z+s*.728],[x,y+1.297,-z-s*.728],[x,y+2.339,-z-s*.728],[x,y+2.339,-z+s*.728],
      '#ede3cf',[.2*j+.003,.193,.2*j+.197,.638])
  }
}
export function diningRooms(root:T.Group,f:Finish){
  const room=new T.Group(),b=new Batch()
  room.name='怡膳堂 · 两层餐厅'
  root.add(room);shell(b,f);b.finish(room,false,false)
  const low=new T.Group(),high=new T.Group()
  room.add(low,high)
  const signs=kitchenSigns(),panels=westPanels()
  blackCeiling(b,f);windowBay(b,f,false,b.get(panels));westRoom(b,f,b.get(panels));kitchen(b,f,signs,false);b.finish(low,false,false)
  folded(b,f);windowBay(b,f,true,b.get(panels));kitchen(b,f,signs,true);b.finish(high,false,false)
  const show=furniture(room,f)
  return (d2:number,inside:boolean,height:number,d:number)=>{
    room.visible=d2<139**2
    if(!room.visible)return
    const both=!inside||d<.329||d>20.248||height>4.49&&height<5.297
    low.visible=both||height<yDeck
    high.visible=both||height>=yDeck
    show(d2,inside,height,d)
  }
}
