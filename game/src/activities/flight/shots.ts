import {heading,dist,type V2} from '../../math'
import {padY} from '../../world/grades'
import {eighteenth,dronePad} from '../../world/buildings/researchCourt'
import type {Weather} from '../../environment'

export const labStop=65
export const launch=dronePad
export function atLaunch(p:V2){
  if(dist(p,launch)>15.5)return false
  const {u,d}=eighteenth.f.toLocal(p.x,p.z)
  return d>.25&&d<16.69&&Math.abs(u-eighteenth.m)<6.83
}

export const exposures:{name:string,hour:number,weather:Weather}[]=[
  {name:'春樱',hour:9.523,weather:'spring'},
  {name:'金秋',hour:16.378,weather:'fall'},
  {name:'落日',hour:17.683,weather:'sun'},
  {name:'晴空',hour:14.671,weather:'sun'},
  {name:'午后',hour:12.8,weather:'sun'},
  {name:'夜雨',hour:18.521,weather:'rain'},
  {name:'灯火',hour:19.178,weather:'sun'},
  {name:'山雾',hour:7.21,weather:'mist'}
]

// Eye and subject heights are measured from the same offline grade grid
// used for the buildings. The sky presets belong to this virtual camera.
function shot(label:string,subject:string,exposure:number,radius:number,
    x:number,h:number,z:number,tx:number,th:number,tz:number,fov:number){
  const y=padY(x,z)+h
  const aim={x:tx,z:tz,y:padY(tx,tz)+th}
  const eye={x,y,z}
  return {label,subject,exposure,radius,...eye,aim,fov,yaw:heading(eye,aim),pitch:Math.atan2(y-aim.y,dist(eye,aim))}
}

export const frames=[
  shot('邵科馆','樱花夹道',0,8.2,launch.x,18.47,launch.z,-201.853,4.35,-412.374,57),
  shot('图书馆','秋染书窗',1,19,-48.06,41.36,-424.81,1.15,9.51,-513,50),
  shot('老和山','玉泉日落',2,39,-6,116,-653,-1,3.15,-179,56),
  shot('田径场','红色跑道',3,23,101.5123,66.833,-257.572,200.3662,1.664,-177.6875,54),
  shot('七舍泳池','一池晴蓝',4,10,219.6,62.516,-9.92,221.113,1.262,-16.35,45),
  shot('正大门','雨夜归来',5,12,-17.45,27.45,46.77,5.21,.78,-37.477,45)
]

export type AirFrame=typeof frames[number]
export const flightCount=frames.length
