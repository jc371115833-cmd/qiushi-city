import * as T from 'three'
import {hillsideHalls} from './teaching/hillsideHalls'
import {hallHeights} from '../world/buildings/hillHalls'
import {internationalHall} from './residence/international'
import {clinicStreet} from './residence/clinicStreet'
import {INTERNATIONAL,intl} from '../world/buildings/international'
import {retailShells} from '../world/streets/highStreet'
import {zhiquanRow} from './retail/zhiquan'
import {bridgeStores} from './retail/shuren'
import {dormById} from '../world/buildings/dormRoutes'
import {studentRows} from './residence/dormRows'
import {westHeights} from '../world/buildings/westCourts'
import {westDormitories} from './residence/westDorms'
import {classicHeights} from '../world/buildings/studentCourts'
import {classicCourts} from './residence/studentCourts'
import {type Surfaces} from './core/surfaces'
import {Geo,type P3,canvasMap,flatMat,textPlate} from './core/mesh'
import {type Building,buildingParts,buildings} from '../world/campus'
import {officeBlocks} from '../world/buildings/administration'
import {administration} from './teaching/administration'
import {redHouse} from '../world/buildings/zhiquan'
import {court,zhiAnnex} from '../world/buildings/zhiCourt'
import {worksIds} from '../world/buildings/instrumentWorks'
import {opticalWorks} from './science/opticalWorks'
import {civilTech} from '../world/buildings/civilTech'
import {civilTechBuilding} from './science/civilTech'
import {zhiCourt} from './science/zhiCourt'
import {redBuilding} from './science/redHouse'
import {gateHallById} from '../world/buildings/gateHalls'
import {gateBuildings} from './teaching/gateHalls'
import {labHeights} from '../world/buildings/researchCourt'
import {researchCourt} from './teaching/researchCourt'
import {MATH_CENTRE} from '../world/buildings/mathCentre'
import {mathBuilding} from './science/mathCentre'
import {BIO} from '../world/buildings/bme'
import {bmeBuilding} from './teaching/bme'
import {SCIENCE} from '../world/buildings/scienceHall'
import {scienceHall} from './science/scienceHall'
import {readingRoom} from './library/readingRoom'
import {gym} from './sports/gym'
import {FOURTH} from '../world/dining/fourth'
import {fourthHall} from './dining/fourth'
import {ETHNIC} from '../world/dining/ethnic'
import {ethnicHall} from './dining/ethnic'
import {YISHAN} from '../world/dining/yishan'
import {PING} from '../world/sports/pingHall'
import {HALLS,LIBRARY,GYM} from '../world/places'
import {TAU,boxOf,eachEdge,distance,rng,sin,max,min,lerp,sample} from '../math'
import {campusCenter} from './teaching/center'
import {createHall} from './teaching/halls'
import {DORM,largeU} from './residence/dorm'
import {canteen} from './dining/canteen'
import {estateFront,estateLong} from '../world/buildings/residence'
import {residences} from './landscape/terraces'
import {clinicDoors} from './residence/clinicDoors'
import {inpatientDoor,wardFront} from './residence/inpatientDoor'
import {outpatient,hospitalFront} from './residence/outpatient'
import {HOSPITAL} from '../world/buildings/clinic'
import {ShopKit,kiosk,depot,grocer} from './retail/shopfront'
import {qiyuan,secondDorm} from './retail/qiyuan'
import {yuguDistrict} from './retail/yuguShops'
import {facades} from '../world/streets/yuguShops'
import {xixiDistrict} from './streets/xixi'
import {streetHeights} from '../world/streets/xixi'
import {westAnnex} from './streets/westEntry'
import {westIndex} from '../world/buildings/westLabs'
import {westScience} from './teaching/westScience'
import {researchBuildings} from './teaching/caoBuilding'
import {caoHeights} from '../world/buildings/cao'
import {shawBusiness} from './teaching/management'
import {laneHouses} from './streets/qingzhiwu'
import {MANAGEMENT,innIDs} from '../world/streets/south'
import {northBlocks} from './streets/northBlocks'
import {northHeights} from '../world/streets/north'
import {northMarket} from './retail/market'
import {postOffice} from './residence/postOffice'
import {Front} from './core/front'
import {department,dormTwo} from '../world/streets/service'
import {yishan} from './dining/yishan'
import {precinct,customShops} from './residence/precinct'
import {buildingDoor,clockwise} from '../world/buildingEntry'
import {firstHall} from './dining/firstHall'
import {FIRST} from '../world/dining/refectory'
import {DINER} from '../world/dining/dining'

function exteriorSheet(){
  const random=rng(589)
  const lamps: [number,number,number,number,string][]=[]
  const atlas=canvasMap(2048,2048,c=>{
    function box(x:number,y:number,w:number,h:number,color:string|CanvasGradient){
      c.fillStyle=color;c.fillRect(x,y,w,h)
    }
    for(let k=0;k<8;k++)for(let j=0;j<8;j++){
      const col=j*256,row=k*256
      const brick=k===0||k===7,glass=k===3,old=k<3,shop=k===5
      const facade=['#af6c54','#e4d8c5','#e9dec9','#879eaa','#d4c6b0','#c9906a','#cbc9c2','#b6785e'][k]
      c.save();c.translate(col,row);c.beginPath();c.rect(0,0,256,256);c.clip()
      box(0,0,256,256,facade)
      if(brick)for(let u=0;u<32;u++)for(let i=-1;i<12;i++){
        box(i*24+(u%2)*12,u*8,23,7,random()>.48?'rgba(56,32,17,.138)':'rgba(245,231,198,.164)')
      }
      if(!old&&!brick)for(let i=0;i<5;i++){
        box(i*64,0,1,256,'#3c41534c');box(0,i*64,256,1,'#37313f36')
      }
      if(k===6||k===4||k===1)box(0,54,256,129,k===6?'#8c9c9c':k===4?'#b8b6af':'#d3cab6')
      for(let n=0;n<52;n++)box(random()*256,random()*256,random()*4,random()*66,'rgba(39,41,43,.026)')
      box(0,0,256,11,old?'#c7b196':'#a3a09a')
      box(0,9,256,3,'#645e55')
      const over=c.createLinearGradient(0,11,0,42)
      over.addColorStop(0,'rgba(27,27,35,.38)');over.addColorStop(1,'rgba(46,35,24,0)')
      box(0,11,256,31,over)
      const w=glass?248:k===2?152:old?166:k===4?219:k===7?239:218
      const h=glass?222:k===2?159:shop?189:k===7?122:k===6?155:144
      const x=(256-w)/2,y=glass?17:shop?48:k===7?32:47
      box(x-5,y-4,w+10,h+9,'#565656')
      box(x-3,y-2,w+6,h+6,old?'#c9c6b9':'#bfc5c3')
      const panels=glass?3:old?3:4
      for(let i=0;i<panels;i++){
        const px=x+i*w/panels,pw=w/panels-3
        const sky=c.createLinearGradient(0,y,0,y+h)
        sky.addColorStop(0,glass?'#52708b':'#384548')
        sky.addColorStop(.38,glass?'#8eb4c3':j%3?'#708995':'#8499a4')
        sky.addColorStop(.9,glass?'#55788c':'#465858')
        sky.addColorStop(1,'#364546')
        box(px,y,pw,h,sky)
        if(random()<.38&&!glass){
          const curtain=random()>.48?'#aca9949e':'#cadaea54'
          const n=random()*pw*.9
          box(px,y,n,h,curtain)
          for(let f=0;f<n;f+=6)box(px+f,y,2,h,'#31302526')
        }
        if(random()<.35)box(px,y,pw,h,'rgba(15,25,35,.28)')
        box(px,y,pw,8,'#16222b6d')
        box(px,y,3,h,'#313738')
        if(j%3!==0)lamps.push([col+px+3,row+y+5,pw-4,h-7,random()<.3?'#a9946b':j%2?'#edba79':'#d0cdb0'])
      }
      box(x,y+h*.26,w,4,old?'#c9c8bd':'#bbbfbd')
      box(x,y+h*.26+4,w,2,'#314046')
      box(x-7,y+h+4,w+14,6,'#f4eddd')
      box(x-7,y+h+10,w+14,4,'#918c82')
      if(k===2||shop){
        for(let i=0;i<23;i++)box(i*12,174,2,73,'#504f50')
        box(0,169,256,6,'#5a656b')
        box(0,241,256,12,'#d8cebd')
        if(j%4>0&&k===2){
          c.strokeStyle='#423c39';c.lineWidth=2
          c.beginPath();c.moveTo(0,91);c.quadraticCurveTo(112,124,256,89);c.stroke()
          for(let i=0;i<4;i++){
            const tx=19+i*55,ty=96+sin(i*.9)*6
            const fill=sample(random,['#c7decf','#f7eee0','#405061','#cb6953','#7a99b2'])
            box(tx,ty,33,55+random()*20,fill);box(tx-6,ty+3,44,16,fill)
          }
        }
      }
      if((old||k===4)&&j%3===0){
        box(3,179,67,49,'#554d41aa');box(0,169,67,43,'#d1cfc3')
        c.fillStyle='#686d69';c.beginPath();c.arc(25,190,18,0,TAU);c.fill()
        for(let i=0;i<8;i++)box(8,174+i*4,34,1,'#bfbfae')
        box(46,176,15,5,'#37779e')
      }
      c.restore()
    }
    const data=c.getImageData(0,0,c.canvas.width,c.canvas.height)
    for(let i=0;i<data.data.length;i+=4){
      const k=(random()-.5)*16
      data.data[i]+=k;data.data[i+1]+=k;data.data[i+2]+=k
    }
    c.putImageData(data,0,0)
  })
  const night=canvasMap(1024,1024,c=>{
    c.fillStyle='black';c.fillRect(0,0,1024,1024)
    c.scale(.5,.5)
    for(const [x,y,w,h,col] of lamps){
      c.fillStyle=col;c.fillRect(x,y,w,h)
      c.fillStyle='#111';c.fillRect(x,y+h*.26,w,5)
      c.fillStyle='#442f275f';c.fillRect(x,y+h*.73,w,h*.27)
    }
  })
  return flatMat({map:atlas,emissiveMap:night,emissive:0xffffff,emissiveIntensity:0})
}
function surface(b:Building){
  if(estateLong.has(b.id))return 2
  if(b.id===28728155)return 3
  if(b.name.includes('食堂')||b.name==='靓园')return 5
  if(b.name.includes('舍'))return b.id===28537705?0:2
  if(b.h>24)return b.id%3?3:6
  if(!b.campus)return b.id%2?6:2
  return [1,4,4,0,1,6][b.id%6]
}
function windowModule(g:Geo,a:P3,b:P3,h:number,k:number,n:number,col:string){
  const u=(n%8)*.125,v=1-k*.125
  g.quad(a,b,[b[0],b[1]+h,b[2]],[a[0],a[1]+h,a[2]],col,[u+.0006,v-.1244,u+.1244,v-.0006])
}
function shell(b:Building,g:Geo,detail:Geo,entrances:T.Group){
  const style=surface(b),poly=clockwise(b.p)
  const rand=rng(b.id),floorCount=max(1,Math.round(b.h/(style===2?3.34:3.91))),story=(b.h-.55)/floorCount
  const color=sample(rand,['#fffbf7','#eee9e5','#f6f7f5','#e3e3e7','#f9ece0'])
  const historic=style===0||style===1
  const roof=historic?'#484947':style===2?'#895140':'#a7a7a2'
  const door=buildingDoor(b)
  eachEdge(poly,(a,bb)=>{
    const len=distance(a,bb)
    if(len<.01)return
    const tx=(bb[0]-a[0])/len,tz=(bb[1]-a[1])/len,nx=-tz,nz=tx
    const coord=(d:number,y:number,offset=0):P3=>[a[0]+tx*d+offset*nx,y,a[1]+tz*d+offset*nz]
    const n=max(1,Math.round(len/(style===3?4.5:3.68)))
    for(let i=0;i<n;i++){
      const u=i*len/n,v=(i+1)*len/n
      if(len>=2.54)for(let j=0;j<floorCount;j++){
        windowModule(g,coord(u,.23+j*story),coord(v,.23+j*story),story,style,Math.floor(rand()*8),color)
      }else detail.quad(coord(u,.18),coord(v,.18),coord(v,b.h),coord(u,b.h),'#cdc6b7')
    }
    detail.quad(coord(0,0),coord(len,0),coord(len,.24),coord(0,.24),'#746c61')
    detail.quad(coord(0,b.h-.34),coord(len,b.h-.34),coord(len,b.h+.22),coord(0,b.h+.22),'#aea899')
    if(len>=2.65){
      detail.wall(a,bb,.78,b.h+.18,.25,roof)
      if(style!==3){
        for(let j=1;j<floorCount;j++){
          if(j>1&&style!==2&&style!==0&&style!==5&&j!==floorCount-1)continue
          const offset=style===2?.42:.16
          const q=.23+story*j
          detail.quad(coord(0,q-.15,offset),coord(len,q-.15,offset),coord(len,q,offset),coord(0,q,offset),'#bdb9af')
          detail.quad(coord(0,q,offset),coord(len,q,offset),coord(len,q),coord(0,q),'#ebe6d5')
          detail.quad(coord(0,q-.15),coord(len,q-.15),coord(len,q-.15,offset),coord(0,q-.15,offset),'#8f918e')
        }
      }
      if(len>12&&b.campus){
        for(let j=0;j<=n;j+=style===3?2:style===6?3:5){
          const d=j*len/n
          detail.quad(coord(d-.15,.2,.115),coord(d+.15,.2,.115),coord(d+.15,b.h,.115),coord(d-.15,b.h,.115),style===3?'#a5acb2':'#ccc3b0')
        }
      }
    }
  },true)
  detail.floor(poly,b.h+.18,roof)
  const bounds=boxOf(poly)
  if(bounds.w>18&&bounds.d>18){
    const [x,z]=poly[0]
    const ax=lerp(x,bounds.x,.47),az=lerp(z,bounds.z,.47)
    detail.box(ax,b.h+.91,az,6,1.71,5,'#bfb8a7')
    detail.box(ax,b.h+1.85,az,6.4,.21,5.32,roof)
    if(style===3)detail.pole(ax,b.h+1.85,az,.047,.023,4,'#666b6d',5)
  }
  if(door&&b.name){
    const {x,z,nx,nz}=door
    const rot=Math.atan2(nx,nz)
    const shop=style===5,face=shop?'#39715d':'#634c37'
    const width=min(shop?10.5:7.4,door.w-.31)
    const frame=(u:number,y:number,off:number,w:number,h:number,d:number,c:string)=>
      detail.box(x+nz*u+nx*off,y,z-nx*u+nz*off,w,h,d,c,rot)
    frame(0,1.89,.26,width,3.8,.58,'#d1caba')
    frame(0,1.65,.58,width-1.2,3.3,.21,'#465960')
    frame(0,3.69,1.04,width+.9,.31,2.25,face)
    frame(0,.13,1,width+.61,.21,2.04,'#bab4a9')
    frame(0,3.24,.81,width-.1,.82,.17,face)
    for(let i=-2;i<=2;i++)frame(i*(width-1.2)/4,1.53,.695,.09,2.72,.081,'#c8c2b2')
    const plate=textPlate(b.name.replace('教学大楼','教学楼'),width-.5,.75,{color:'#fff2d4',bg:face,width:384})
    plate.position.set(x+nx*.936,3.24,z+nz*.936);plate.rotation.y=rot
    entrances.add(plate)
  }
}
export function architecture(s:Surfaces){
  const root=new T.Group(),facade=exteriorSheet()
  const groups=new Map<string,{g:Geo,d:Geo}>(),names=new T.Group()
  for(const b of buildings){
    if(worksIds.has(b.id)||b.id===civilTech.id||b.id===court.id||b.id===zhiAnnex||b.id===redHouse.id||b.id===FOURTH||b.id===ETHNIC||b.id===YISHAN||b.id===PING||b.id===MATH_CENTRE||gateHallById.has(b.id)||officeBlocks.has(b.id)||labHeights[b.id]||hallHeights[b.id]||b.id===INTERNATIONAL||retailShells.has(b.id)||dormById.has(b.id)||westHeights[b.id]||classicHeights[b.id]||facades[b.id]||westIndex.has(b.id)||caoHeights[b.id]||innIDs.has(b.id)||b.id===MANAGEMENT||streetHeights[b.id]||northHeights[b.id]||estateFront.has(b.id)||b.id===HOSPITAL||department.has(b.id)||customShops.has(b.id)||b.id===FIRST||HALLS.includes(b.id)||b.id===LIBRARY||b.id===BIO||b.id===SCIENCE||b.id===GYM||b.id===DORM||b.id===DINER||b.id===28728155)continue
    const {x,z}=boxOf(b.p)
    const tag=Math.floor(x/129)+','+Math.floor(z/129)
    let tile=groups.get(tag)
    if(!tile){tile={g:new Geo(),d:new Geo()};groups.set(tag,tile)}
    for(const [i,poly] of buildingParts(b).entries()){
      const wing=b.courtyard?{...b,p:poly,name:i===0?b.name:''}:b
      shell(wing,tile.g,tile.d,names)
    }
  }
  for(const tile of groups.values()){
    if(tile.g.idx.length)root.add(tile.g.mesh(facade))
    root.add(tile.d.mesh(s.plain))
  }
  const center=campusCenter(s),dorm=largeU(s),diner=canteen(s)
  const lib=readingRoom(s),shaw=scienceHall(s),first=firstHall(s),quarters=precinct(s),third=yishan(s),ethnic=ethnicHall(s),fourth=fourthHall(s)
  const shops=new ShopKit(s)
  shops.zone(new Front(intl.a,intl.b),internationalHall,112)
  shops.zone(new Front([580,-393],[740,-397]),clinicStreet,146)
  shops.zone(hospitalFront,outpatient,88)
  shops.zone(wardFront,inpatientDoor,54)
  const hospital=clinicDoors(shops)
  shops.zone(kiosk,qiyuan)
  shops.zone(depot,postOffice)
  shops.zone(grocer,northMarket,81)
  shops.zone(new Front(dormTwo.a,dormTwo.b),secondDorm)
  residences(shops)
  laneHouses(shops)
  westAnnex(shops)
  westScience(shops)
  researchBuildings(shops)
  shawBusiness(shops)
  northBlocks(shops)
  xixiDistrict(shops)
  yuguDistrict(shops)
  classicCourts(shops)
  westDormitories(shops)
  studentRows(shops)
  bridgeStores(shops)
  zhiquanRow(shops)
  hillsideHalls(shops)
  const math=mathBuilding(shops)
  const helix=bmeBuilding(shops),clock=researchCourt(shops)
  administration(shops)
  const gateFoyer=gateBuildings(shops)
  const gateArms=redBuilding(shops)
  zhiCourt(shops)
  civilTechBuilding(shops)
  opticalWorks(shops)
  const stores=shops.finish()
  root.add(stores.root,names,gym(s),lib.root,shaw.root,center.root,dorm.root,diner.root,first.root,quarters.root,third.root,ethnic.root,fourth.root)
  for(let i=1;i<=6;i++)root.add(createHall(i,s.facing))
  return {root,library:lib.root,gateFoyer:gateFoyer.root,shaw,exposure:math.exposure,update(x:number,z:number,night:number,dt:number,visitor?:import('./core/doorStrips').Visitor,cameraY=0,hour=9.3,closed=false){
    clock(hour,night)
    hospital(x,z,dt,visitor)
    math.update(x,z,dt,visitor)
    gateFoyer.update(x,z,dt,visitor)
    gateArms(x,z,dt,visitor)
    helix(x,z,night,dt)
    third.update(x,cameraY,z,night,dt,visitor)
    ethnic.update(x,z,night)
    fourth.update(x,cameraY,z,night)
    shaw.update(x,cameraY,z,night,closed)
    lib.update(x,cameraY,z,night,dt,visitor,hour);center.update(night);dorm.update(x,z);diner.update(x,z,night,dt,visitor);first.update(x,z);quarters.update(x,z,night)
    stores.update(x,z,night,dt,visitor)
    facade.emissiveIntensity=night*.68
    for(const n of names.children)n.visible=(n.position.x-x)**2+(n.position.z-z)**2<130*130
  }}
}
