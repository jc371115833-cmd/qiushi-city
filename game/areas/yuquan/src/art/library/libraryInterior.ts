import * as T from 'three'
import {clamp,PI,max,abs,ease} from '../../math'
import {slabs,flights,levels,furnishings,localLibrary,type Floor,type Flight} from '../../world/buildings/library'
import {padY} from '../../world/grades'
import {RoomKit as Kit,loc,ink,ash,pale,teak,jade,clockFace,daylight} from './libraryKit'
import {fitting} from './libraryFixtures'
import type {Visitor} from '../core/doorStrips'

function rail(k:Kit,s:Flight){
  const {u,w,count}=s,y=levels[s.bottom],target=levels[s.top]
  const rise=(target-y)/count,len=abs(s.to-s.from)-.214,run=len/count,sign=Math.sign(s.to-s.from)
  const finish=(n:number)=>s.from+n*run*sign
  const tone=s.bottom===0?'#e6d1ac':'#e1d8c5'
  for(let i=0;i<count;i++){
    const at=finish(i),d=at+(run*.5+(i===count-1?.144:0))*sign
    const h=y+rise*(i+1),depth=run+.011+(i===count-1?.289:0)
    k.tiles.box(u,h-.129,-d,w,.256,depth,tone,0,3.16)
    k.box(u,h-.024,at-sign*.013,w+.008,.044,.037,'#b09a70')
    k.box(u,h-.106,at-sign*.005,w,.085,.03,'#b3a287')
    for(const q of [.051,.093])k.box(u,h+.0001,at+q*sign,w,.011,.018,'#908574')
    if(s.bottom>0){
      for(const side of [-1,1]){
        const x=u+side*(w*.5+.077)
        k.box(x,y+(h-y)*.5+.091,d,.139,h-y+.53,depth,'#dfd6cc')
        if(i%3===0)k.pole(x,h+.146,d,.029,.824,ink)
      }
    }
  }
  if(!s.bottom)return
  for(const side of [-1,1]){
    const x=u+side*(w*.5+.077)
    for(const h of [.349,.606,.803,1.019]){
      k.bar(loc(x,y+h+.08,s.from-.065*sign),loc(x,target+h,s.to-.085*sign),h>1?.048:.023,h>1?teak:ash)
    }
    k.pole(x,y+.035,s.from,.051,1.136,ash)
    k.pole(x,target,s.to-.09*sign,.053,1.037,ash)
  }
}
function walls(k:Kit,f:Floor){
  const h=levels[f],next=levels[f+1]
  for(const floor of slabs.filter(v=>v.level===f)){
    const {u,d,h:y,w,l}=floor
    k.box(u,y-.104,d,w,.18,l,'#eae2d4')
    const parquet=f===3&&d>28||f===4&&d>23||f===2&&u>26
    const mat=parquet?k.oak:k.tiles
    mat.box(u,y-.012,-d,w,.022,l,f===1?'#e3c9a6':f===2?'#e3ddd1':'#eee4d6',0,parquet?3.02:4.08)
  }
  for(const s of flights)if(s.top===f)rail(k,s)
  if(f===1){
    k.box(0,5.083,6.27,42.83,.179,13.414,'#eee6d8')
    k.box(0,4.771,.062,42.813,.679,.211,'#ebded1')
    k.box(0,3.957,0,5.972,.743,.244,'#e3dcd1')
    for(const sign of [-1,1]){
      k.box(sign*9.911,.391,0,13.847,.791,.092,'#807466')
      k.box(sign*9.911,4.594,0,13.847,1.252,.099,'#f0e4d2')
      for(let i=1;i<=5;i++){
        const x=sign*(1.5+i*3)
        k.glass.box(x,2.382,.075,2.936,3.218,.025,'#8caeb7')
        k.box(x+sign*1.483,2.382,0,.068,3.221,.101,'#cdbba5')
      }
      k.box(sign*3.014,2.191,0,.144,3.341,.234,'#796b5e')
      k.box(sign*10.326,2.519,13.34,13.1,5.036,.221,'#d0b89e')
      for(let i=0;i<4;i++){
        const d=5.647+i*.35
        k.box(sign*12.28,1.614,d,4.451,.025,.029,'#c9b698')
      }
    }
    k.box(0,3.696,0,6.203,.212,.35,ash)
    k.print(0,3.708,-.182,2.909,.213,'浙江大学图书馆  ·  玉泉分馆',pale,ink)
    k.print(0,3.708,.182,1.78,.213,'出  口   ↓',pale,jade,PI)
    for(let i=-4;i<=4;i++)k.box(i*4.06,4.862,5.941,.223,.246,12.121,'#fcf5e8')
    for(let i=0;i<=5;i++)k.box(0,4.857,.347+i*2.37,33.67,.226,.221,'#fcf5e8')
    k.box(0,2.908,20.33,7.891,2.695,.251,'#d8c4ad')
    for(const side of [-1,1]){
      k.box(side*3.99,3.079,15.554,.193,4.587,4.351,'#d7c7b4')
      k.box(side*8.13,1.604,9.671,16.257,.02,.102,'#ad9271')
    }
    k.box(0,4.474,11.393,4.729,.424,.064,ink)
    k.print(0,4.474,11.337,4.73,.424,'↑  200　流 通 借 阅 大 厅',pale,jade)
    for(const a of [-1.89,1.89])k.pole(a,4.599,11.355,.014,.472,ink)
    k.print(-7.16,4.328,11.676,2.223,.326,'楼 层 电 梯',ink,pale)
    k.print(13.72,3.577,12.86,2.412,.353,'读 者 服 务',pale,jade)
    k.print(-13.72,3.577,12.86,2.412,.353,'信 息 咨 询',pale,jade)
  }else{
    for(const side of [-1,1])k.box(side*32.13,h+1.55,32.27,.413,3.246,38.685,'#eae5da')
    if(f===2||f===3){
      k.box(0,next-.263,13.426,7.82,.215,.271,'#eae5da')
      if(f===2)k.box(0,next-1.048,13.426,7.82,1.991,.213,'#d5d2c8')
    }
    if(f===2){
      k.oak.box(29.32,4.244,-20.456,5.272,.014,13.611,'#e5c39e',0,2.588)
      k.box(29.351,5.893,13.697,4.22,2.031,.065,ink)
      k.box(29.351,5.893,13.646,4.13,1.963,.063,pale)
      k.print(29.351,5.886,13.738,2.853,.392,'小组研讨  ·  玉泉分馆',jade,pale,PI)
      k.box(29.596,6.979,19.92,.092,.402,.092,ash)
      k.box(29.596,6.796,19.92,.381,.157,.472,pale)
      k.light(29.623,6.785,19.68,.156,.087,.042,'#deffff')
      for(const s of [-1,1])k.box(29.363+s*2.048,6.968,20.529,.181,.326,13.55,teak)
      k.print(0,6.661,27.301,4.242,.57,'200  流通借阅大厅',ink,pale)
      for(const sign of [-1,1]){
        const u=sign*8.42
        k.box(u,6.839,27.453,3.898,.682,.243,'#d2ccbb')
        k.print(u,6.684,27.319,3.146,.468,sign<0?'A – F　开架书库':'G – M　开架书库',pale,jade)
        k.print(u,6.684,27.586,3.146,.468,'借还书　↑',pale,ink,PI)
      }
      k.print(0,6.479,13.551,3.62,.47,'↓　出 馆 · 一 层',pale,jade,PI)
      k.print(0,6.719,30.721,3.647,.467,'N – Z  下层书库  ↓',pale,'#954432')
      for(const x of [-1.46,1.46])k.pole(x,6.731,30.721,.018,.526,ash)
      k.box(19.021,6.797,18.612,3.458,.414,.053,ink)
      for(const a of [17.57,20.47])k.pole(a,6.946,18.641,.014,.247,ink)
      k.print(19.021,6.764,18.575,3.434,.364,'↑  3F　自修室',pale,ink)
    }
  }
}

function luminaires(k:Kit,f:Floor){
  const h=levels[f],top=levels[f+1]-.202
  if(f===5)k.box(0,top+.093,30.102,64.52,.18,33.902,'#e1ded6')
  if(f>=3)k.box(0,top+.11,48.987,48.2,.24,4.193,'#e4ded6')
  if(f===1){
    for(const x of [-14.25,-9.981,-6,-2,2,6,9.981,14.25])for(const d of [1.58,4.12,6.26,8.55,10.91]){
      k.pole(x,4.944,d,.134,.039,'#81776c')
      k.light(x,4.941,d,.167,.015,.167)
      k.glowPatch(x,d<3.2?.773:h+.02,d,2.444,2.41)
    }
    for(const x of [-15,-12,-7.33,-2,2,7.33,12,15]){
      k.glowPatch(x,.78,1.44,2.344,5.415,'#ffe4b0')
      k.glowPatch(x,h+.019,6.66,2.336,5.173,'#ffdcaa')
    }
  }
  const corridor=f===1?30:15.112,end=f<=2?50.167:46.33
  for(let d=corridor;d<end;d+=4.746)for(let u=-29.556;u<31;u+=4.221){
    if(f===3&&abs(u)<11&&d>30.4&&d<40.8||f<3&&abs(u)>23&&d>27||f===1&&abs(u)<3&&d<39.38||
      f<=4&&u>=16.82&&u<=25&&d>=17.11&&d<=26.91)continue
    k.box(u,top-.036,d,1.77,.066,.413,'#bdb4a6')
    k.light(u,top-.071,d,1.653,.017,.354,'#fffcde')
    for(let i=-2;i<=2;i++)k.box(u+i*.324,top-.084,d,.023,.012,.377,'#acaa9d')
    if(f>=3&&u< -13.1&&d<26||f===2&&d<27)k.glowPatch(u,h+.024,d,1.987,3.411,'#fff7cd')
  }
  if(f>=3){
    for(let i=0;i<17;i++)k.box(-22.311,top-.003,13.521+.81*i,19.49,.013,.012,'#b0a99b')
    for(let i=0;i<24;i++)k.box(-31.9+i*.827,top-.003,20.19,.012,.014,13.321,'#beb6a9')
    for(const x of [-28.252,-19.084]){
      k.box(x,top-.029,18.987,1.477,.06,1.421,'#cdc3ab')
      k.box(x,top-.061,18.987,1.338,.044,1.284,'#867c71')
      k.box(x,top-.083,18.987,1.218,.043,1.143,'#e2decf')
      for(let n=-4;n<=4;n++)k.box(x,top-.11,18.98+n*.093,.749,.024,.035,'#88867b')
    }
  }
}
function wing(k:Kit,f:Floor){
  const h=levels[f],is3=f===3
  const subject=f===3?'301 自修室':f===4?'401 理工科参考书':'501 报刊阅览室'
  k.print(-12.312,h+2.395,18.797,2.987,.417,subject,pale,jade,PI/2)
  k.box(-12.579,h+2.681,18.797,.293,.843,2.909,'#ebe2cf')
  k.print(-12.848,h+2.395,18.797,2.147,.347,'阅览室出口',pale,ink,-PI/2)
  k.print(-10.044,h+1.694,13.431,1.827,.39,subject+'  →',pale,jade,PI)
  k.print(1,h+2.063,13.651,3.541,.573,f+'F   玉 泉 分 馆',ink,pale,PI)
  k.print(f===3?-4.813:4.813,h+2.398,26.871,3.548,.442,f===3?'300  教师研究生阅览室':f===4?'阅览阁楼':'期刊自修区',pale,ink)
  k.box(f===3?-4.813:4.813,h+2.713,27.082,3.271,.936,.193,'#e3daca')
  k.print(0,h+1.644,26.856,3.611,.458,'楼梯　→',ink,pale)
  if(f===4)k.print(10.22,h+1.611,13.626,2.648,.395,'411  查收查引',pale,ink,PI)
  const wall=13.311
  k.box(-27.011,h+.378,wall,10.725,.777,.227,'#dcd3c5')
  k.box(-27.011,h+2.687,wall,10.725,.749,.227,'#e9dfce')
  k.box(-27.011,h+.793,wall,10.745,.078,.496,ash)
  if(is3)k.box(-27.011,h+1.551,wall-.26,10.667,1.72,.118,'#a5b7bf')
  for(let i=0;i<3;i++){
    const x=-30.316+i*3.467
    k.glass.box(x,h+1.591,-wall,3.413,1.549,.034,'#ccebee')
    for(const a of [-1,0,1])k.box(x+a*1.745,h+1.591,wall,.064,1.58,.075,'#3b4343')
    k.box(x,h+1.876,wall,3.516,.057,.08,'#44504d')
    k.box(x,h+2.243,13.562,3.44,.339,.084,'#d1bea4')
    for(let n=0;n<6;n++)k.box(x+1.41+n*.054,h+1.582,13.737+.051*(n%2),.086,2.63,.092,n%2?'#ad8656':'#73573f')
    if(!is3)k.glowPatch(x,h+.018,16.83,3.627,10.525,'#ffb451')
  }
  k.box(-19.741,h+1.473,13.659,1.24,1.739,.043,teak)
  k.print(-19.741,h+1.793,13.735,1.192,.341,'求 是',pale,jade,PI)
  k.box(-31.83,h+1.093,18.431,.113,2.191,1.43,teak)
  k.print(-31.711,h+1.624,18.431,.792,.218,'安静阅读',ink,pale,PI*.5)
  k.print(21.62,h+1.689,f===4?13.642:29.78,3.121,.46,f===3?'↑  四楼    二楼  ↓':f===4?'↑  五楼    三楼  ↓':'↓  四楼　借阅大厅',pale,jade,f===4?PI:0)
}

function doors(){
  const k=new Kit()
  k.glass.box(0,2.131,0,2.983,2.81,.035,'#abcace')
  for(const side of [-1,1]){
    k.box(1.468*side,2.162,0,.074,2.75,.097,'#817e78')
    k.box(0,2.162+side*1.311,0,2.967,.106,.112,'#c0bfb7')
  }
  k.box(0,1.889,0,2.901,.084,.057,'#917455')
  k.print(0,1.911,-.047,.969,.139,'玉 泉 分 馆',pale,jade)
  return k.finish()
}
function buildFloor(f:Floor){
  const k=new Kit()
  walls(k,f)
  for(const v of furnishings)if(v.level===f)fitting(k,v)
  if(f>=3)wing(k,f)
  const clock=f===2?clockFace(k,0,6.023,27.241):null
  luminaires(k,f)
  return {root:k.finish(),clock}
}
export function libraryInterior(){
  const root=new T.Group()
  root.position.set(2,0,-504)
  const built=new Map<number,ReturnType<typeof buildFloor>>()
  const parts=[doors()]
  parts.push(parts[0].clone())
  root.add(...parts)
  let door=0
  function update(x:number,y:number,z:number,night:number,dt:number,visitor?:Visitor,hour=9.3){
    const height=y-padY(2,-504),d=-504-z,u=x-2
    root.visible=d> -92&&d<59&&abs(u)<62&&height<24.5
    if(!root.visible)return
    const pos=visitor?localLibrary(visitor):{u,d}
    const near=max(abs(pos.u)-3,abs(pos.d)-1.55)
    const want=(visitor?visitor.y-padY(2,-504):height)<4.12?clamp(1-near/2.44):0
    door=ease(door,want,want>door?16.42:5.74,dt)
    for(const [i,obj] of parts.entries())obj.position.set((i?1:-1)*(1.499+door*2.921),0,.128)
    daylight(1-night,hour)
    for(const f of [1,2,3,4,5] as const){
      let floor=built.get(f)
      const exterior=d<0,seen=f<=2?(f===1||d> -20):d>10||u< -9&&f>=4
      const visible=seen&&(exterior||Math.abs(height-levels[f]-1.48)<6.936||f===3&&height<13.69&&height>5.38)
      if(visible&&!floor){
        floor=buildFloor(f);built.set(f,floor);root.add(floor.root)
      }
      if(floor){floor.root.visible=visible;if(visible)floor.clock?.(hour)}
    }
  }
  return {root,update}
}
