import {stoneSign,bay,maths,foyer,mathDatum,wings,gateAxis,porch,stepRise,cornices,porticoPosts,mathHeight} from '../../world/buildings/mathCentre'
import {Front} from '../core/front'
import {type ShopKit,type Zone,letters,ledStrip} from '../retail/shopfront'
import {labRibbon,labGlass} from '../teaching/labGlass'
import {levelWork} from '../teaching/labEntry'
import {mathTerraces} from './mathTerraces'
import {mathHall,mathDoors} from './mathHall'
import {pendulums} from './pendulums'
import type {Visitor} from '../core/doorStrips'

const lintel='#faf9f1',granite='#eee1c7',edge='#b6b5ac',jamb='#a8aaa2',frame=new Front(maths.a,maths.b)
const face=(u:number,d:number,v:number,e:number)=>new Front(maths.pt(u,d),maths.pt(v,e))
function mainWall(k:Zone){
  const f=frame
  for(const [a,b,c,d,y,h] of wings){
    f.box(k.stucco,(a+b)/2,(y+h)/2,(c+d)/2,b-a,h-y,d-c,'#d6caba',3.1)
  }
  // Recessed loggias. The bright frame is continuous around several
  // floors, with much thinner, shaded spandrels within each bay.
  for(const [a,b,n] of cornices){
    const h=foyer+n*bay
    f.box(k.g,(a+b)/2,h-.373,-.59,b-a+.031,.746,1.324,lintel)
    f.box(k.g,(a+b)/2,h-.02,-.62,b-a+.121,.085,1.486,edge)
    f.box(k.g,(a+b)/2,h-.74,-.628,b-a,.087,1.17,'#cecac2')
    const tones=['#7c7970','#958a75','#b8aaa0','#88857a']
    for(let level=0;level<n;level++){
      const y=foyer+bay*level
      if(level>0){
        f.box(k.wall,(a+b)/2,y-.101,-.833,b-a,.842,.838,tones[(a+level|0)%4],2.42)
        f.box(k.g,(a+b)/2,y+.331,-.807,b-a,.075,.897,'#d2c9b9')
      }
    }
    if(n!==6)continue
    f.box(k.wall,(a+b)/2,h+.278,-.24,b-a,.556,.439,lintel,2.811)
    f.box(k.g,(a+b)/2,mathHeight-.043,-.24,b-a+.104,.086,.562,edge)
    f.box(k.stucco,57.554,h+.025,-8.82,20.11,.036,15.961,'#adafa8',1.74)
    for(let i=0;i<3;i++){
      const u=52.91+i*2.578
      f.box(k.steel,u,h+.404,-12.84,1.636,.742,1.713,'#a09e97')
      f.box(k.g,u,h+.785,-12.84,1.71,.086,1.824,'#d1cec1')
      f.box(k.finish,u,h+.845,-12.84,1.019,.031,1.246,'#505756')
    }
  }
  for(let i=0;i<porticoPosts.length;i++){
    const u=porticoPosts[i],v=porticoPosts[i+1]
    const n=[2,2,4,5,6,6,6,6,6][i],h=foyer+n*bay
    f.box(k.wall,u,h/2-.314,-.654,.771,h+.627,1.319,i<4?granite:lintel,2.407)
    f.box(k.g,u,.171,-.625,.803,.819,1.445,'#b09f8d')
    f.box(k.g,u,h-.386,-.601,.814,.774,1.436,lintel)
    if(!v)break
    const w=v-u-.824,m=(u+v)/2
    for(let j=0;j<Math.min(n,[2,2,4,5,6,6,6,6][i]);j++){
      if(j===0&&i>=2&&i<=4)continue
      const y=foyer+j*bay,d=-1.241
      if(j===0)f.box(k.stucco,m,y-.191,d+.023,w+.084,.673,.12,'#b6a996',2.318)
      if(i===4&&j<3){
        f.box(k.g,m,y+1.851,d+.024,w,3.388,.124,'#444341')
        for(let t=0;t<12;t++){
          const x=m-w/2+w*(t+.5)/12
          labGlass(f,k,x,y+1.928,d+.112,w/12-.063,2.674,true,'#b2bfc3')
          f.box(k.steel,x-w/24,y+1.925,d+.171,.083,3.087,.19,jamb)
        }
        continue
      }
      const width=w*.887,center=y+1.836
      labRibbon(f,k,m-width/2,m+width/2,center,d,1.76,Math.round(width/1.246),'#b8c5c8',jamb)
      f.box(k.wall,m,y+.59,-.831,w+.032,.561,.839,'#c5b8a4',2.113)
      f.box(k.g,m,y+.89,-.804,w+.029,.077,.928,'#dbd4c5')
      for(let t=0;t<2;t++)f.box(k.steel,m,y+.971+t*.176,-.398,w,.041,.057,'#676961')
      for(let t=0;t<5;t++)f.box(k.metal,m+w*(t/5-.4),y+1.043,-.398,.031,.238,.051,'#92948c')
    }
  }
  f.box(k.stucco,8.199,1.32,-1.382,16.39,4.797,.29,'#bfafa0',3)
}
function sideWall(k:Zone,f:Front,start:number,n:number,skin=false){
  const l=f.len,m=l*.5
  const count=Math.max(1,Math.round(l/4.344)),w=(l-.881)/count
  for(let j=start;j<n;j++){
    const h=foyer+bay*j,y=h+1.81
    if(skin)f.box(k.wall,m,h+1.763,.049,l,bay,.159,'#dbccb5',2.436)
    for(let i=0;i<count;i++){
      const c=.44+w*(i+.5)
      const lo=c-w*.5+.286,hi=c+w*.5-.286
      labRibbon(f,k,lo,hi,y,skin?.145:.013,skin?1.218:1.71,w>4.275?3:2,'#b0b9bb',jamb)
    }
    if(skin||j===n-1)f.box(k.g,m,h+bay-.245,.073,l+.116,.493,.419,lintel)
  }
}
function returns(k:Zone){
  // South risers over the stepped roof gardens and the two west wings.
  for(const [u,start,n] of [[16.41,2,4],[24.61,4,5],[32.49,5,6]]){
    const end=foyer+n*bay,low=foyer+start*bay
    sideWall(k,face(u,-24.82,u,-1.264),start,n,true)
    frame.box(k.wall,u+.298,(low+end)/2,-.656,.611,end-low,1.314,lintel,3.272)
    frame.box(k.g,u+.179,end-.398,-12.547,.674,.818,24.977,lintel)
  }
  sideWall(k,face(0,-5.612,0,-1.249),0,2)
  sideWall(k,face(4.51,-25.032,4.51,-5.671),0,2)
  sideWall(k,face(4.51,-5.671,.02,-5.671),0,2)
  sideWall(k,face(67.96,-1.253,67.96,-17.514),0,6)
  sideWall(k,face(41.41,-17.514,41.41,-25.032),0,6)
  sideWall(k,face(67.96,-17.514,41.41,-17.514),0,6)
  for(const [a,b,n] of cornices)sideWall(k,face(Math.min(b,41.41),-25.032,Math.max(a,4.51),-25.032),0,n)
  for(const [u,d] of [[0,-.606],[67.96,-.606]])frame.box(k.wall,u,1.342,d,.246,3.986,1.242,granite,2.9)
}
function entry(k:Zone){
  const f=frame,m=gateAxis
  for(let i=0;i<porch.n;i++){
    const y=foyer-i*stepRise,w=porch.right-porch.left
    const d=porch.depth-(porch.n-1-i)*porch.tread,back=i?d-porch.tread:-1.27
    f.box(k.stone,m,y-.567,(d+back)/2,w,1.134,d-back,'#c7b6a6',2.067)
    f.box(k.g,m,y-.028,d+.006,w,.057,.091,'#e1d5c6')
    for(let s=-4;s<=4;s++)f.box(k.little,m+s*1.167,y+.003,(d+back)/2,.014,.006,d-back-.109,'#988373')
  }
  f.box(k.stucco,m,4.063,1.628,12.664,.548,5.774,'#e8dfd5',3.014)
  f.box(k.steel,m,4.32,1.67,12.711,.118,5.768,'#b9b5a9')
  f.box(k.g,m,3.812,1.68,12.717,.086,5.809,'#918879')
  f.box(k.steel,m,4.07,4.53,7.113,.541,.118,'#615444')
  letters(f,k,m,4.069,4.603,4.15,.449,'永谦数学大楼','#fbe5b1','#6d4d2b')
  for(const a of [-4,-2,0,2,4])ledStrip(f,k,m+a,3.684,3.797,.81,.167)
  for(const s of [-1,1]){
    const u=m+s*4.81
    f.box(k.wall,u,2.005,-1.008,1.276,3.683,.494,granite,2.181)
    f.box(k.metal,u,2.07,-.718,.564,1.832,.115,'#927347')
    f.panel(k.signs,u,2.079,-.652,.46,1.757,s===1?'数学科学研究中心':'浙江大学',
      {vertical:true,width:114,bg:'#e0c58c',color:'#483826'})
  }
}
function roadSign(k:Zone){
  const {u,d}=stoneSign
  const f=face(u-.351,d-.249,u+.351,d+.249)
  f.box(k.g,.432,1.031,0,.903,2.52,.262,'#203677')
  f.box(k.steel,.432,.148,0,1.077,.373,.428,'#5d625e')
  f.box(k.g,.449,1.161,.116,.811,2.289,.085,'#3354a3')
  f.box(k.finish,.447,2.12,.18,.68,.034,.04,'#d6cc99')
  f.panel(k.signs,.424,1.716,.177,.727,.572,'数学中心',{sub:'MATHEMATICS',width:192})
  f.panel(k.signs,.432,1.192,.178,.482,.243,'↗',{color:'#ddd6b6',width:94})
}
export function mathBuilding(shops:ShopKit){
  const exposure={time:undefined as number|undefined}
  shops.zone(frame,roadSign,49)
  shops.zone(frame,k=>levelWork(k,mathDatum,()=>{
    mainWall(k);returns(k);entry(k)
    mathTerraces(frame,k)
    mathHall(frame,k)
  }),89)
  const door=mathDoors(shops,frame)
  const wave=pendulums(shops,frame)
  return {exposure,update(x:number,z:number,dt:number,p?:Visitor){
    door(x,z,dt,p)
    wave(x,z,dt,exposure.time)
  }}
}
