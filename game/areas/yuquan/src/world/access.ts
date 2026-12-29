import {PI,type V2,type V3} from '../math'
import {oldFoyer} from './buildings/gateHalls'
import {byWorksStair} from './buildings/worksStair'
import {inFlights} from './buildings/hillHalls'
import {libPoint} from './buildings/library'
import {insideStudy,inStudyApproach} from './buildings/studyHalls'
import {studyName,studyPlace} from './buildings/studyDesks'
import {onMathTerrace} from './buildings/mathCentre'
import {atTerrace} from './buildings/scienceHall'
import {ethnicVisit} from './dining/ethnic'
import {fourthVisit} from './dining/fourth'
import {yVisit} from './dining/yishan'
import {PLACES} from './places'
import {indoorSpace} from './shelter'
import {pingVisit} from './sports/pingHall'

type Notice=[string,string?]
type Access={walk:Notice,exit?:V2&{yaw:number,label:string}}
const doorway=(point:V2&{yaw:number},label:string)=>({x:point.x,z:point.z,yaw:point.yaw,label})
const canteen:Notice=['食堂里请步行','到门外再换车']
const buildings:Record<NonNullable<ReturnType<typeof indoorSpace>>,Access>={
  first:{walk:canteen,exit:doorway(PLACES[19],'一食堂门前')},
  second:{walk:canteen,exit:doorway(PLACES[12],'二食堂门前')},
  fourth:{walk:canteen,exit:doorway(fourthVisit,'四食堂西门')},
  ethnic:{walk:canteen,exit:doorway(ethnicVisit,'民族餐厅门前')},
  yishan:{walk:canteen,exit:doorway(yVisit,'怡膳堂门前')},
  ping:{walk:['球房里请步行','到门外再换车'],exit:doorway(pingVisit,'乒乓球房门前')},
  theatre:{walk:['剧场里请步行','到广场再换车'],exit:doorway(PLACES[9],'永谦广场')},
  science:{walk:['邵科馆内请步行','到楼梯下方再取车'],exit:doorway(PLACES[24],'邵科馆门前')},
  eleven:{walk:['教十一内请步行','下台阶后再取车'],exit:doorway(oldFoyer.exit,'教十一侧门')},
  math:{walk:['数学楼内和露台请步行'],exit:doorway(PLACES[142],'永谦数学大楼门前')},
  bme:{walk:['生仪楼内请步行','走出门厅再取车'],exit:doorway(PLACES[139],'生仪楼门前')},
  library:{walk:['图书馆内请步行','到门外再取车'],exit:doorway({...libPoint(0,-7.2),yaw:PI},'图书馆门前')},
  study:{walk:['教学楼内请步行','下台阶后再取车']},
  shop:{walk:['到门外再取车']}
}

// Open terraces stay exposed to rain but share the building's pedestrian exit.
// Shops and outdoor steps fall back to the nearest accessible road.
export function pedestrianArea(p:V3):Access|null{
  if(byWorksStair(p))return {walk:['外廊上请步行','到院里再取车'],exit:doorway(PLACES[149],'科工楼院内')}
  if(inFlights(p.x,p.z))return {walk:['楼梯上无法取车','回到空地再换车']}
  if(onMathTerrace(p))return buildings.math
  if(atTerrace(p))return buildings.science
  const room=indoorSpace(p)
  if(room==='study'){
    const {no}=insideStudy(p)!
    return {walk:buildings.study.walk,exit:doorway(PLACES[studyPlace[no]],studyName(no)+'门前')}
  }
  if(inStudyApproach(p.x,p.z))return buildings.study
  return room?buildings[room]:null
}
