import {jade,jadeSolids,lawnTreeScale,pondLampClear,turfPine} from './scenery/jadePond'
import {cherryLane,cherryBend,inCherryGarden,bankSolids} from './scenery/cherryBank'
import {chongdeTrees,vergeTrees} from './scenery/verges'
import groveSeeds from '../data/groveSeeds.json'
import {copse,flow,hydride,hydridePolys,wingPolys,westAccess,westCourt,westIndex,instituteSolids,westSteps} from './buildings/westLabs'
import {FOURTH,fourthSolids,fourthSteps,fourthCourt,ridge as fourthHeight,forecourts,westWalk,eastWalk,fourthTrees} from './dining/fourth'
import {ETHNIC,ethnicWalls,apron as ethnicApron,ethnicPath,hallTop as ethnicTop} from './dining/ethnic'
import {DINER,HEIGHT as dinerPeak,dinerRoof,diningCollision,inDiner,interior,dxy,westTrees,southPines,dinerCourt,dinerGrove,dinerLane,westApron} from './dining/dining'
import {YISHAN,yWalls,yApron,yApproach,yStairs,yTrees,yGrove,axis as yAxis} from './dining/yishan'
import {PING,pingFootprint,roofY as pingHeight,pingFloor,pingSolids,apron as pingApron,pingWalk} from './sports/pingHall'
import {TANG,hallPt,theatreFloor,theatreSolids,entryPath,theatreClear} from './buildings/theatre'
import {fieldObjects,fieldTrees} from './sports/fieldBoundary'
import {stadiumSolids,inStands,standFloor} from './sports/stadium'
import {MATH_CENTRE,mathHeight,mathApproach,mathGrove,mathSteps,mathCourt,mathSolids} from './buildings/mathCentre'
import {officeBlocks,officeSolids,officeTrees} from './buildings/administration'
import {worksBlocks,worksDrive,worksPaving,worksTrees,worksYardSolids} from './buildings/instrumentWorks'
import {worksFloor,worksStairSolids} from './buildings/worksStair'
import {civilTech,civilPaving,civilTechOutline,civilFloors,civilRoof,civilTechSolids} from './buildings/civilTech'
import {court,annexFootprint,courtFootprint,zhiAnnex,courtGrass,courtPaving,courtSolids,courtTrees,inCourt,roof as courtRoof,topD} from './buildings/zhiCourt'
import {driveway,lawnBeds,redHeight,redHouse,redHouseSolids,redPaving,redTrees,zhiSteps} from './buildings/zhiquan'
import {gateHallById,gateHallSolids,gateGroves,gatePaving,gateSteps,inGateCourt} from './buildings/gateHalls'
import {labAccess,labHeights,labPaving,labSteps,labSolids} from './buildings/researchCourt'
import {BIO,bmeHeight,bioPaving,bioSolids} from './buildings/bme'
import {SCIENCE,scienceCourt,scienceFloor,scienceSolids,towerHeight} from './buildings/scienceHall'
import {libraryStep,inLibrary} from './buildings/library'
import {studyHalls,studyStep,studyRoof,studySolids} from './buildings/studyHalls'
import {lawnWalls,flagPaving,lawnSidewalks} from './scenery/lawn'
import {hillCourts,chemistryDrive,hallHeights,hillsideBlocks,flightFloor,flightCeiling} from './buildings/hillHalls'
import {gardenWalls} from './buildings/libraryGarden'
import {libraryPools,libraryPoolSolids,poolSeats} from './buildings/libraryPools'
import {crown,copperRoof} from './buildings/libraryCrown'
import {guideposts,streetNames} from '../navigation/wayfinding'
import {redwoodRow,channels,pondWalks,zigzag,rearSeats,gardenSolids,parkTrees} from './scenery/hollow'
import {clockApron,clockWalls} from './scenery/anniversary'
import {squareWalls,eastGatePath,apron,gateBedTrees} from './streets/mainEntrance'
import {INTERNATIONAL,collegeHeight,northServiceRoad,northCourt,northCourtWalls,clearInternational,planeAvenue} from './buildings/international'
import {
  strip,sites,bankShapes,waters,lawns,familyIsland,
  westwardIsland,stoneSquare,bronzeSquare,pavilionPool,pavilionPath,terraceTop,terracePots,terraceLight,terraceWalls
} from './survey'
import {retailAccess,extraShops,serviceWalks,shopPlanes,streetWalls,serviceClear,newBridgeHeight} from './streets/highStreet'
import {eastTrees,lotDrive,bikeApron} from './buildings/eastDorms'
import {atDormPath,dormCollision,dormById,dormPaths,sevenAprons,sevenTrees} from './buildings/dormRoutes'
import {planted} from './scenery/tea'
import {bridges,westHeights,westPaving,westWalls,westClear} from './buildings/westCourts'
import {collegeWalks,oldPlanes,classicHeights,courtPlanting,classicShelter} from './buildings/studentCourts'
import {alongHouses,estateSolids,housingHeight,villageRoads} from './buildings/residence'
import {streetProps,alleyTrees} from './streets/yugu'
import {HOSPITAL,clinicApron,clinicPlants,clinicDrive,hospitalWalls,clinicSeats,clinicPaths,outpatientBlock} from './buildings/clinic'
import {HUANG,facades,arcadeAprons,arcadeWalls} from './streets/yuguShops'
import {QIYUAN,POST,shopWalks,inShop,shopHeights,serviceWalls} from './streets/service'
import {FIRST,firstWalls,firstPlaza,inFirst} from './dining/refectory'
import {optics,pine,pump,pumpBase,summer,summerPosts,inView} from './scenery/gardenLayout'
import {academyPaving,academyWalk,ancientCamphors,ancientKind,highPine,boundaryStone,entranceGarden,gateCamphors,tabletSolids} from './scenery/gardens'
import {qinPosts,tablet,trailSigns,vistaClear,hillSeats} from './scenery/ridge'
import {padY} from './grades'
import {groundY} from './relief'
import {HALF_COURTS} from '../activities/sports/hoops'
import {westGreen,westSolids,stonePath} from './streets/west'
import {caoHeights,caoSolids,caoCourt,clearCao} from './buildings/cao'
import {MANAGEMENT,guestHouses,southSolids,southernLanes,southApron,southTreeLine,tiledWall,laneAprons} from './streets/south'
import {northRoads,streetHeights,streetWalks,streetTrees,xixiSolids} from './streets/xixi'
import {northHeights,northSolids,northApron,northTrees} from './streets/north'
import {bridgeAprons,bridgeWalls,riversideTrees} from './streets/bridges'
import {liftGates} from './streets/entries'
import {gameLights,netSegments} from './sports/sportSites'
import {poolSolids,trainingPool,poolApron,poolTrees,poolWalk} from './sports/swimming'
import {panels,hillEntry,blocksLine} from './streets/perimeter'
import dataset from '../data/yuquan.json'
import {type V2,type Point,abs,max,min,rect,Grid,eachEdge,hypot,inPoly,segmentDistance,boxOf,lerp,sin,cos,nearestAlong,rng,chain,move,sample,PI,TAU} from '../math'
import {FENCES,PALMS,GATE,GYM,gymPos,HALLS,LIBRARY,LIMIT,PORTALS,RAMPS,SPORTS,STANDS,PLACES,SEALS,CATS,JUMP_PADS} from './places'

export type Building=Omit<typeof dataset.buildings[number],'p'> & {p:Point[],h:number,datum?:number}
export type Road={name:string,id:number,kind:string,p:Point[],w:number}
export type Tree={x:number,z:number,scale:number,kind:number,rot:number,r:number,height?:number,eastFork?:boolean}
export type Block={datum?:number,p:Point[],h:number,bottom:number,minRadius:number,tag:string,x1:number,x2:number,z1:number,z2:number}
export type Pillar={x:number,z:number,r:number,h:number,tag:string}
export type PathSegment={a:Point,b:Point,road:Road}
export type Hit={nx:number,nz:number,d:number,h:number,tag:string}
export const halls=PORTALS.map(([x,z],i)=>({x,z,side:i%2?1:-1}))
export const extraRoads:Road[]=[]
function lane(w:number,p:Point[],kind='path'){
  extraRoads.push({id:-extraRoads.length-1,p,w,kind,name:''})
}
lane(3.514,eastGatePath,'plaza')
lane(4.3,[[-19,-449],[-51,-449]])
lane(4.3,[[20,-449],[55,-449]])
lane(5.16,yApproach,'plaza')
lane(2.312,ethnicPath,'plaza')
lane(3.248,westWalk,'plaza');lane(3.146,eastWalk,'plaza')
lane(3.78,pingWalk,'plaza')
lane(4,[[301,-311],[307.25,-309.7],hallPt(-3,0),...entryPath],'plaza')
lane(4.8,[[461,-247],[496,-247]])
lane(3,[[194,-116],[194,-144]])
lane(4,[[92,-181],[110,-181]])
lane(3.4,[[431,-138],[431,-145]])
lane(3.4,[[427,-380],[426,-402]])
lane(4.5,[[219,-238],[225,-263],[223,-315]],'service')
lane(3.6,[[118,-117],[118,-134]])
lane(3,[[25,-245],[25,-276],[56,-276]])
lane(3.5,[[-25,-245],[-25,-272],[-56,-272]])
lane(4.8,[[289,-239],[287,-204],[286,-150],[284,-115]])
lane(3,[[-78,-564],[-78,-590],[-91,-590]])
lane(3.6,[[335,-382],[335,-441],[352,-446],[352,-450]])
lane(4,[[295,-287],[279,-288]])
for(const [i,p] of villageRoads.entries())lane(i===0?6.1:3.71,p,i===0?'residential':'path')
for(const p of northRoads)lane(2.73,p)
for(const [i,p] of southernLanes.entries())lane(i===4?5.467:2.812,p,i===4?'service':'path')
lane(5.8,northServiceRoad,'service')
for(const [w,p] of dormPaths)lane(w,p)
for(const p of pondWalks)lane(1.71,p,'garden')
lane(2.07,zigzag,'boardwalk')
lane(4.79,chemistryDrive,'service')
lane(4.788,lotDrive,'service')
lane(6.234,driveway,'service')
lane(4.593,worksDrive,'service')
const heights:Record<number,number>={
  [INTERNATIONAL]:collegeHeight,
  ...facades,...streetHeights,[MANAGEMENT]:12.025,
  ...westHeights,...classicHeights,...housingHeight,...northHeights,[SCIENCE]:towerHeight,[LIBRARY]:crown.peak,28537705:15.6,[GYM]:20.34,28728155:19,
  ...caoHeights,[BIO]:bmeHeight,[MATH_CENTRE]:mathHeight,
  526831007:34,...labHeights,...hallHeights,
  [FIRST]:8.61,196957135:11.6,196957598:5.66,541829403:newBridgeHeight,[DINER]:dinerPeak,28907122:18.76,...shopHeights,541825906:5.4
}
export const buildings:Building[] = dataset.buildings.filter(b=>b.id!==GATE&&b.id!==STANDS).map(b=>{
  if(b.id===civilTech.id)return {...b,p:civilTechOutline,levels:civilFloors,h:civilRoof,name:'土木科技楼'}
  if(b.id===court.id)return {...b,p:courtFootprint,levels:6,h:topD}
  if(b.id===redHouse.id)return {...b,p:redHouse.p,levels:2,h:redHeight,name:'智泉大楼红楼'}
  if(b.id===HOSPITAL)return {...b,p:b.p as Point[],levels:outpatientBlock.levels,h:outpatientBlock.h}
  if(b.id===FOURTH)return {...b,p:b.p as Point[],courtyard:fourthCourt,h:fourthHeight}
  if(b.id===ETHNIC)return {...b,p:b.p as Point[],levels:2,name:'民族餐厅',h:ethnicTop}
  if(b.id===YISHAN)return {...b,p:b.p as Point[],levels:2,h:13.34}
  if(b.id===PING)return {...b,p:pingFootprint,levels:1,h:pingHeight}
  const teaching=gateHallById.get(b.id)??officeBlocks.get(b.id)
  if(teaching)return {...b,p:b.p as Point[],levels:teaching.levels,h:teaching.h}
  const dorm=dormById.get(b.id)
  if(dorm)return {...b,p:b.p as Point[],levels:dorm.floors,h:dorm.h}
  const west=westIndex.get(b.id)
  if(west)return {...b,p:west.p,name:west.name,levels:west.levels,h:west.h}
  const h=heights[b.id]??(HALLS.includes(b.id)?[27.2,27.2,25.6,25.6,20.7,20.7][HALLS.indexOf(b.id)]:b.levels?b.levels*3.6+1.5:b.name.includes('舍')?16.7:b.campus?(4+b.id%3)*3.7:12+b.id%7*3.5)
  return {...b,h,p:b.p as Point[][][number]}
})
buildings.push(...guestHouses,...extraShops,...worksBlocks,
  {id:zhiAnnex,p:annexFootprint,levels:4,h:courtRoof,name:'',campus:true,kind:'yes'})
// Form four strips around the open centre of a quadrangular building.
// Each strip is shared by the roof, the walls and the collision tests.
export function buildingParts(b:Building):Point[][]{
  if(b.id===flow.id)return wingPolys
  if(b.id===hydride.id)return hydridePolys
  const hole=b.courtyard as Point[]|undefined
  if(!hole)return [b.p]
  return b.p.map((p,i)=>{
    const j=(i+1)%b.p.length
    return [p,b.p[j],hole[j],hole[i]]
  })
}
// The parking spur is surveyed to the far side of the new bridge
// checkpoint. Feed it into the campus side of the junction instead.
export const roads:Road[]=[...(dataset.roads as Road[]).map((r):Road=>r.id===cherryLane?
  {...r,p:[r.p[0],r.p[1],...cherryBend,r.p[2]]}:r.id===340656385?{...r,w:5.369}:r.id===529027109?
  {...r,w:3.55,p:[r.p[0],[451.28,5.77],[455.6,5.22],[459.18,5.16],[460.591,3.847],[460.3,1.58],[460.195,-1.713],[461.342,-3.27],[465.613,-4.37]]}:streetNames[r.id]?{...r,name:streetNames[r.id]}:r),...extraRoads]
export const water:Point[][]= [...waters.map(k=>sites[k].p),pavilionPool,trainingPool.outline,...channels]
export const boundary=dataset.boundary as Point[]
export const plazas:Point[][]=[
  ...hillCourts,yApron,ethnicApron,rect(0,-4.7,39,16.5),sites.gateSquare.p,apron,clockApron,flagPaving,...lawnSidewalks,rect(0,-15.5,43,8),rect(-1,-95,22,46),
  sites.libraryCourt.p,stoneSquare,bronzeSquare,sites.theatreCourt.p,sites.lanePark.p,sites.dormPark.p,bikeApron,...sevenAprons,poolApron,firstPlaza,
  stonePath,northApron,caoCourt,southApron,...laneAprons,...arcadeAprons,...bridgeAprons,...streetWalks,...shopWalks,...serviceWalks,...westPaving,...collegeWalks,...northCourt,pavilionPath,sites.fei.p,rect(255,-359,48,20),dinerCourt,dinerLane,westApron,
  ...forecourts,clinicApron,clinicDrive,...clinicPaths,
  rect(484,-9.55,24.9,10.82),pingApron,rect(460.06,-28.391,5.37,18.2),rect(534.7,-212.6,18.23,12.68),rect(605,-222.41,59,9.41),
  rect(373,-242,42,28),rect(195,-241,50,16),rect(1,-116,52,9),scienceCourt,bioPaving,...labPaving,...gatePaving,...academyPaving,...redPaving,...courtPaving,...civilPaving,...worksPaving,...mathCourt,...westCourt
]
export const greenIslands:Point[][]=[
  ...lawns.map(k=>sites[k].p),familyIsland,westwardIsland,entranceGarden,dinerGrove,...lawnBeds,...courtGrass.map(b=>court.box(...b))
]
export const lawnPath=(x:number,z:number)=>abs(x)<18&&z<-116&&z>-478
export const isReserved=(x:number,z:number)=>(
  (abs(x)<34&&z>-123&&z<38)||lawnPath(x,z)||greenIslands.some(poly=>inPoly(x,z,poly))||SPORTS.some(poly=>inPoly(x,z,poly))||
  (abs(x-2)<82&&z<-470&&z>-620)||plazas.some(poly=>inPoly(x,z,poly))||
  (z<-130&&z>-230&&x>98&&x<290)
)
export function rampGround(x:number,z:number){
  for(const ramp of RAMPS){
    const dx=x-ramp.x,dz=z-ramp.z
    if(abs(dx)>15||abs(dz)>15)continue
    const d=dx*sin(ramp.yaw)-dz*cos(ramp.yaw),u=dx*cos(ramp.yaw)+dz*sin(ramp.yaw)
    if(abs(d)<=ramp.len*.5&&abs(u)<=ramp.w*.5)return {y:groundY(x,z)+(.5+d/ramp.len)*ramp.h,ramp}
  }
  return null
}
export const benchSites=[
  [-14,-44,PI/2],[14,-52,-PI/2],[-16,-156,PI/2],[15,-176,-PI/2],[-15.197,-296.627,PI/2],
  [15,-307,-PI/2],[-12,-411,PI/2],[13,-422,-PI/2], [124,-127,PI],[155,-127,PI],
  [284,-282,-PI/2],[415,-183,0],poolSeats[0],[409,-365,PI],[289,-332,PI/2],
  [-64,-239,PI],[76,-125,PI],[120,-325,PI/2],poolSeats[1]
].map(([x,z,yaw])=>({x,z,yaw})).concat(hillSeats,rearSeats,clinicSeats)


export class Campus {
  blocks:Block[]=[]
  cylinders:Pillar[]=[]
  paths:PathSegment[]=[]
  trees:Tree[]=[]
  lamps:{x:number,z:number,angle:number}[]=[]
  walls=new Grid<Block>(16)
  circles=new Grid<Pillar>(13)
  strips=new Grid<PathSegment>(20)
  constructor(populate=true){
    for(const road of roads)eachEdge(road.p,(a,b)=>{
      const segment={road,a,b},w=road.w/2+9
      this.paths.push(segment)
      this.strips.put(min(a[0],b[0])-w,min(a[1],b[1])-w,max(a[0],b[0])+w,max(a[1],b[1])+w,segment)
    })
    hillsideBlocks(this)
    for(const b of buildings){
      const study=studyHalls.find(h=>h.id===b.id)
      if(study){studySolids(this,b,study);continue}
      if(b.id!==court.id&&!gateHallById.has(b.id)&&!westIndex.has(b.id)&&b.id!==FOURTH&&b.id!==ETHNIC&&b.id!==YISHAN&&b.id!==DINER&&b.id!==PING&&b.id!==TANG&&b.id!==MATH_CENTRE&&!hallHeights[b.id]&&b.id!==LIBRARY&&b.id!==BIO&&b.id!==SCIENCE&&b.id!==HOSPITAL&&b.id!==INTERNATIONAL&&b.id!==FIRST&&b.id!==QIYUAN&&b.id!==POST&&b.id!==HUANG&&!retailAccess.has(b.id))for(const poly of buildingParts(b))this.solid(poly,bridges[b.id]??b.h,'楼宇',b.datum===undefined?-1:-2.1,0,b.datum)
    }
    instituteSolids(this)
    mathSolids(this)
    labSolids(this)
    gateHallSolids(this)
    redHouseSolids(this)
    courtSolids(this)
    civilTechSolids(this)
    worksYardSolids(this)
    worksStairSolids(this)
    officeSolids(this)
    bioSolids(this)
    scienceSolids(this,buildings.find(b=>b.id===SCIENCE)!.p)
    firstWalls(this)
    serviceWalls(this)
    streetWalls(this)
    streetProps(this)
    estateSolids(this)
    yWalls(this)
    ethnicWalls(this)
    hospitalWalls(this)
    dormCollision(this)
    westWalls(this)
    northCourtWalls(this)
    fourthSolids(this)
    const gymTerrace=(u:number,v:number,d1:number,d2:number,h:number,tag:string,low=-1)=>
      this.solid([gymPos(u,d1),gymPos(v,d1),gymPos(v,d2),gymPos(u,d2)],h,tag,low)
    gymTerrace(-23.48,23.48,0,4.67,18.61,'体育馆檐口',7.65)
    for(const sign of [-1,1]){
      gymTerrace(15.58*sign,23.52*sign,0,4.08,3.9,'体育馆平台')
      gymTerrace(15.39*sign,15.79*sign,4,11.35,4.13,'楼梯扶手')
      for(let j=0;j<3;j++){
        const [x,z]=gymPos(sign*(15.99+j*2.69),2.19)
        this.post(x,z,.304,7.82,'体育馆外廊')
      }
    }
    stadiumSolids(this)
    poolSolids(this)
    fieldObjects(this)
    for(const [x,z,u,v,h] of FENCES){
      const d=hypot(u-x,v-z),a=(v-z)*.058/d,b=(x-u)*.058/d
      this.solid([[x+a,z+b],[u+a,v+b],[u-a,v-b],[x-a,z-b]],h,'围网')
    }
    for(const [x,z,h] of gameLights)this.post(x,z,.159,h,'球场照明')
    for(const [a,b] of netSegments)this.solid(strip(a,b,.083),.99,'网球网')
    for(const [x,z,h] of PALMS)this.post(x,z,.44,h,'棕榈树')
    this.solid([[315.9,-281.4],[317.5,-281.9],[319.35,-275.44],[318.12,-274.82]],2.2,'永谦题名石')
    theatreSolids(this)
    pingSolids(this)
    for(const s of trailSigns)this.post(s.x,s.z,.143,2.43,'路标')
    this.post(tablet.x,tablet.z,.772,2.64,'毅行碑')
    for(const [x,z] of qinPosts)this.post(x,z,.176,3.42,'亭柱')
    const level=groundY(sites.qin.x,sites.qin.z)-padY(sites.qin.x,sites.qin.z)
    this.solid(qinPosts,level+4.83,'秦亭屋檐',level+2.6)
    for(const [i,{x,z,side}] of halls.entries())if(!studyHalls.some(h=>h.no===i+1))this.solid(rect(x+1.1*side,z,2.9,z>-220?17:10),6,'门廊')
    squareWalls(this)
    clockWalls(this)
    lawnWalls(this)
    gardenWalls(this)
    const {monument:m,fei,westward,infinity,family,qiushi}=sites
    this.solid(m.p,18.95,m.name)
    this.solid(rect(m.x,m.z,11.842,10.384),terraceTop+.794,'台座花坛')
    for(const {x,z,w,d} of terraceWalls)this.solid(rect(x,z,w,d),terraceTop+.061,'平台挡墙')
    for(const {x,z,w,d} of terracePots)this.solid(rect(x,z,w,d),.663,'广场花箱')
    this.post(terraceLight.x,terraceLight.z,.12,6.78,'广场灯杆')
    this.solid(rect(m.x,m.z-6.966,24.813,1.073),terraceTop+.636,'平台后篱')
    this.solid(rect(fei.x,fei.z,1.32,1.26),2.45,'费巩亭碑座')
    this.solid(fei.p,4.84,'费巩亭顶',3.54)
    for(const i of [-1,1])for(const j of [-1,1])this.post(fei.x+2.94*i,fei.z+2.94*j,.39,3.86,'石柱')
    this.solid(rect(westward.x,westward.z,9.44,2.06),2.55,westward.name)
    for(const t of [qiushi,family,infinity])this.solid(rect(t.x,t.z,2.91,2.91),t===qiushi?5.2:4.4,t.name)
    for(const {a,b,lo,hi,style} of panels){
      if(style==='gate')continue // The granite wings belong to the main gate.
      this.solid(strip(a,b,.304),max(lo-padY(...a),hi-padY(...b))+(tiledWall(a,b)?2.597:2.17),'校园围墙')
    }
    for(const [x,z] of hillEntry.posts)this.post(x,z,.208,2.32,'山门')
    for(const [a,b] of hillEntry.wings)this.solid(strip(a,b,.117),groundY(...a)-padY(...a)+2.12,'老和山门')
    this.solid(strip(hillEntry.posts[0],hillEntry.posts[1],.181),groundY(hillEntry.center.x,hillEntry.center.z)-padY(hillEntry.center.x,hillEntry.center.z)+2.11,'登山步道',-1,.69)
    for(const poly of bankShapes)this.solid(poly,1,'护校河')
    for(const sign of [-1,1]){
      this.solid(rect(2+sign*14.239,-501.3,.13,5.088),1.66,'图书馆扶手')
      for(let i=0;i<3;i++){
        const u=sign*(14.66+3.48*i)
        this.solid(rect(1.95+u,-503.923-u*.009,.737,.935),4.4,'图书馆立柱')
      }
    }
    caoSolids(this)
    arcadeWalls(this)
    westSolids(this)
    southSolids(this)
    northSolids(this)
    xixiSolids(this)
    bridgeWalls(this);courtPlanting(this)
    for(const v of liftGates)this.post(v.x,v.z,.243,3.49,'道闸')
    gardenSolids(this)
    for(const p of water)if(p!==jade.p&&!libraryPools.includes(p))this.solid(p,0.55,'水池',channels.includes(p)?-2.6:-1)
    jadeSolids(this);libraryPoolSolids(this)
    for(const s of benchSites){
      if(rearSeats.includes(s)){
        const a=cos(s.yaw)*1.041,b=sin(s.yaw)*1.041
        this.solid(strip([s.x-a,s.z-b],[s.x+a,s.z+b],.59),groundY(s.x,s.z)-padY(s.x,s.z)+.917,'长椅',-2.78)
      }else if(s.z> -700)this.solid(rect(s.x,s.z,abs(sin(s.yaw))>.5?.72:2.1,abs(sin(s.yaw))>.5?2.1:.72),.85,'长椅')
      else{
        const a=cos(s.yaw)*1.063,b=sin(s.yaw)*1.063
        this.solid(strip([s.x-a,s.z-b],[s.x+a,s.z+b],.505),groundY(s.x,s.z)-padY(s.x,s.z)+.571,'石凳')
      }
    }
    this.solid(rect(sites.cedar.x,sites.cedar.z,4.71,3.44),.465,'树池')
    this.post(sites.cedar.x,sites.cedar.z,.189,7.31,'报告树')
    this.solid(pumpBase,1.04,pump.name)
    this.solid(rect(pump.x,pump.z,2.45,9.97),7.37,pump.name,1.01)
    this.post(optics.x,optics.z,1.39,3.7,optics.name)
    this.post(pine.x,pine.z,.302,5.5,'古松')
    this.solid(summerPosts,5.1,summer.name,3.04)
    for(const [x,z] of summerPosts)this.post(x,z,.154,3.5,'亭柱')
    for(let i=0;i<8;i++)if(i!==1&&i!==5)this.solid(strip(summerPosts[i],summerPosts[(i+1)%8],.196),1.05,'亭栏')
    const tabletY=padY(boundaryStone.x,boundaryStone.z)
    for(const {p,top} of tabletSolids)this.solid(p,top,boundaryStone.name,-1,0,tabletY)
    if(populate)this.plant()
    bankSolids(this,populate)
    for(const {x,z} of guideposts)this.post(x,z,.211,2.51,'校园导视牌')
    for(const {x,z,side} of HALF_COURTS)this.post(x,z+1.27*side,.289,3.2,'篮架')
    diningCollision(this)
  }
  solid(p:Point[],h:number,tag:string,bottom=-1,minRadius=0,datum?:number){
    const bounds=boxOf(p),s={...bounds,p,h,tag,bottom,minRadius,datum}
    this.walls.put(s.x1-5,s.z1-5,s.x2+5,s.z2+5,s)
    this.blocks.push(s)
  }
  post(x:number,z:number,r:number,h:number,tag:string){
    const s={x,z,r,h:h+groundY(x,z),tag}
    this.circles.put(x-r-5,z-r-5,x+r+5,z+r+5,s)
    this.cylinders.push(s)
  }
  // Walls use local architectural heights. Dynamic bodies, the camera and
  // returned impacts use world heights. Navigation omits y to test at grade.
  hit(x:number,z:number,r:number,y?:number,head=1.76,includePosts=true):Hit|null {
    const ground=padY(x,z)
    let deepest=0,best:Hit|null=null
    for(const block of this.walls.at(x,z)){
      const datum=block.datum??ground,local=(y??ground)-datum
      if(r<block.minRadius||local>=block.h-1e-6||local+head<=block.bottom||x<block.x1-r||x>block.x2+r||z<block.z1-r||z>block.z2+r)continue
      const p=block.p,inside=inPoly(x,z,p)
      let near=Infinity,dx=0,dz=0
      for(let i=0,j=p.length-1;i<p.length;j=i++){
        const a=p[j],b=p[i],t=nearestAlong(x,z,a,b)
        const vx=x-lerp(a[0],b[0],t),vz=z-lerp(a[1],b[1],t),d=vx*vx+vz*vz
        if(d<near){near=d;dx=vx;dz=vz}
      }
      const n=Math.sqrt(near),d=inside?r+n:r-n
      if(d>deepest){
        const s=(inside?-1:1)/(n||1)
        best={nx:n>1e-5?dx*s:1,nz:n>1e-5?dz*s:0,d,h:datum+block.h,tag:block.tag}
        deepest=d
      }
    }
    if(includePosts)for(const c of this.circles.at(x,z)){
      const dx=x-c.x,dz=z-c.z,k=r+c.r
      if((y??ground)>c.h||dx*dx+dz*dz>=k*k)continue
      const n=hypot(dx,dz),d=k-n
      if(d>deepest){best={nx:n?dx/n:1,nz:n?dz/n:0,d,h:c.h,tag:c.tag};deepest=d}
    }
    return best
  }
  ceiling(x:number,z:number,from:number,to:number){
    let y=Infinity
    const datum=padY(x,z)
    from-=datum;to-=datum
    const steps=min(flightCeiling(x,z,from),worksFloor(x,z,from,true),inLibrary(x,z)?libraryStep(x,z,from,true):Infinity,studyStep(x,z,from+datum,true)-datum)
    if(steps<=to)y=steps
    for(const s of this.walls.at(x,z)){
      const bottom=s.bottom+((s.datum??datum)-datum)
      if(!s.minRadius&&bottom>=from-.002&&bottom<=to&&bottom<y&&inPoly(x,z,s.p))y=bottom
    }
    return y+datum
  }
  roof(x:number,z:number,fromY:number){
    let high=0
    const datum=padY(x,z)
    fromY-=datum
    const hip=Math.max(copperRoof(x,z),dinerRoof(x,z),studyRoof(x,z)-datum)
    high=Math.max(poolWalk(x,z),standFloor(x,z,fromY),fourthSteps(x,z),yStairs(x,z,fromY+datum),pingFloor(x,z),theatreFloor(x,z,fromY),westSteps(x,z),mathSteps(x,z,fromY),labSteps(x,z),gateSteps(x,z),zhiSteps(x,z),scienceFloor(x,z,fromY),flightFloor(x,z,fromY),worksFloor(x,z,fromY),inLibrary(x,z)?libraryStep(x,z,fromY):0,hip<=fromY+.233?hip:0)
    high=Math.max(high,studyStep(x,z,fromY+datum)-datum)
    for(const s of this.walls.at(x,z)){
      const h=s.h+((s.datum??datum)-datum)
      if(!s.minRadius&&h<=fromY+.14&&h>high&&inPoly(x,z,s.p))high=h
    }
    return high?datum+high:0
  }
  surface(x:number,z:number,margin=0){
    for(const {a,b,road} of this.strips.at(x,z))if(road.kind!=='lawn'&&segmentDistance(x,z,a,b)<road.w/2+margin)return true
    return plazas.some(poly=>inPoly(x,z,poly))||SPORTS.some(poly=>inPoly(x,z,poly))
  }
  nearRoad(x:number,z:number,maxDist=7,drivableOnly=false){
    let d=maxDist,r:PathSegment|undefined
    for(const s of this.strips.at(x,z)){
      if(drivableOnly&&s.road.w<4.5)continue
      const dist=segmentDistance(x,z,s.a,s.b)-s.road.w/2
      if(dist<d){d=dist;r=s}
    }
    return r
  }
  clearSpot(x:number,z:number,r=.65,origin?:V2){
    const valid=(x:number,z:number)=>x>LIMIT.left+1&&x<LIMIT.right-1&&z>LIMIT.back+1&&z<LIMIT.front-1&&!this.hit(x,z,r)&&!rampGround(x,z)&&(!origin||!blocksLine(origin,{x,z}))
    if(valid(x,z))return {x,z}
    for(let ring=1;ring<50;ring++)for(let i=0;i<ring*6;i++){
      const a=i*TAU/(ring*6),u=x+ring*cos(a),v=z+ring*sin(a)
      if(valid(u,v))return {x:u,z:v}
    }
    return origin?{x:origin.x,z:origin.z}:{x:0,z:19}
  }
  private plant(){
    // Stable streams per planting area. These starting states preserve the
    // existing rows even when an extra tree blocks a sample in another area.
    let random=rng(1197)
    const add=(x:number,z:number,s:number,kind:number,force=false,angle?:number)=>{
      if(inDiner(x,z,1.02))return
      if(!force&&(classicShelter(x,z)||serviceClear(x,z)||clearInternational(x,z)))return
      if(theatreClear(x,z)||westAccess(x,z)||mathApproach(x,z)||labAccess(x,z)||atDormPath(x,z)||planted(x,z)||westClear(x,z)||clearCao(x,z)||inView(x,z)||(inShop(x,z,6.92)&&(!force||!serviceClear(x,z)))||inFirst(x,z,2.62))return
      if(abs(x)<21&&z<-247&&z> -266&&kind!==5)return
      if(x>287&&x<338&&z<-260&&z>-326)return
      if(z< -687){
        if(vistaClear(x,z))return
        if(hypot(x-sites.qin.x,z-sites.qin.z)<7.7||hypot(x-sites.yanqing.x,z-sites.yanqing.z)<9.9)return
        if(Math.abs(x-91)<6&&Math.abs(z+722)<9||hypot(x-117,z+996)<7)return
      }
      if(!force&&(inStands(x,z)||this.surface(x,z,1)||isReserved(x,z)||this.hit(x,z,2.6)))return
      if(this.hit(x,z,1.02))return
      if(RAMPS.some(p=>hypot(x-p.x,z-p.z)<10)||PLACES.some(p=>hypot(x-p.x,z-p.z)<3))return
      if([...SEALS,...JUMP_PADS].some(([u,v])=>hypot(x-u,z-v)<2)||CATS.some(c=>hypot(x-c.x,z-c.z)<1.6))return
      if(this.circles.at(x,z).some(t=>hypot(x-t.x,z-t.z)<(force?3.3:5.7)))return
      if(x> -200&&x< -194&&z> -396&&z< -386)s=Math.min(.598,s)
      // The pollarded row at the road edge is distinct from the tall
      // evergreen camphors behind the red brick wall.
      if(x>153&&x<242&&z> -395&&z< -391){kind=4;s=Math.min(s,.826)}
      s=lawnTreeScale(x,z,s)
      const r=.19*s+(kind===2?.05:.15)
      const rot=angle??random()*TAU
      if(inGateCourt(x,z)||inCourt(x,z)||inCherryGarden(x,z))return
      // The red house entrance flares out at the junction.
      if(x>213&&x<219&&z> -406&&z< -391)return
      if(x>484&&x<520&&z< -215&&z> -289){
        const {u,d}=interior(x,z)
        // Leave the axis of the west entrance, the side walk and the
        // narrow brow above the east terrace clear of random trunks.
        if(u<0&&u> -15&&d>1.2&&d<16.6||u>18&&u<54.5&&d> -4.73&&d<0)return
      }
      this.trees.push({x,z,kind,scale:s,rot,r})
      this.post(x,z,r,5*s,'行道树')
    }
    for(const [x,z] of gateBedTrees){
      this.trees.push({x,z,r:.298,kind:0,rot:2.149*x,scale:.867})
      this.post(x,z,.298,5.19,'樟树')
    }
    // A dark belt behind the steps frames the view of the library.
    for(const side of [-1,1]){
      for(const [x,z,s,kind] of [[16.618,-259.72,.934,5],[13.39,-289.428,.871,5],
        [8.771,-290.837,.683,5],[4.173,-289.423,.683,3],[4.514,-298.19,.756,5],
        [12.549,-301.89,.762,5],[11.97,-316.794,.837,3]])
        add(x*side,z,s,kind,true)
    }
    add(.417,-292.677,.818,2,true)
    for(const [x,z] of planeAvenue)add(x,z,1.12+.071*sin(x),4,true)
    for(const [x,z] of shopPlanes)add(x,z,.841+.094*cos(x+z),4,true)
    for(const [x,z] of oldPlanes)add(x,z,.96+.114*sin(x),4,true)
    for(const [x,z] of [[442.02,-455.303],[469.338,-455.823],[432.782,-452.269],[479.761,-454.412]])add(x,z,.864,4,true)
    for(const sign of [-1,1])for(let i=0;i<8;i++){
      if(i===4)continue
      add(456.224+i*.101+sign*(4.98+.43*sin(i*2.4)),-372.135+i*10.366,1.126+.069*sin(i),i%4===0?2:0,true)
    }
    for(const {u,d,height,scale,rot} of westTrees){
      const {x,z}=dxy(u,d),r=.267
      this.trees.push({x,z,r,scale,height,kind:3,rot})
      this.post(x,z,r,height*.54,'二食堂庭树')
    }
    for(const {u,d,scale,rot} of southPines){
      const {x,z}=dxy(u,d),r=.281*scale
      this.trees.push({x,z,r,scale,kind:highPine,rot})
      this.post(x,z,r,6.22*scale,'二食堂园松')
    }
    for(const tree of yTrees)this.trees.push({...tree,scale:1,kind:7,rot:-yAxis+random()*.01-.005})
    // Reserve the measured trunk radius before filling the verges.
    for(const [i,{x,z,rot,diameter,height,spread}] of ancientCamphors.entries()){
      const r=diameter*.5
      this.trees.push({x,z,kind:ancientKind+i,rot,scale:spread/18,r,height})
      this.post(x,z,r,height*.43,'古樟')
    }
    for(const t of gateCamphors){
      this.trees.push({...t,kind:ancientKind})
      this.post(t.x,t.z,t.r,6.148,'香樟')
    }
    for(const side of [-1,1]){
      for(const z of [6,-7,-23,-36,-50,-65])add(side*(z>=-7?19.4:15.6),z,1.01+random()*.26,z>=-7?0:5,true)
      // Trees rooted within the hedges at the two ends of the link road.
      for(const [u,z,s] of [[9.41,-82.874,1.151],[9.62,-92.081,1.039],[10.031,-102.85,1.232],[8.938,-110.57,1.108],[13.198,-123.744,1.143]]){
        const x=side*u,r=.354*s
        this.trees.push({x,z,r,kind:5,rot:random()*TAU,scale:s})
        this.post(x,z,r,5.61*s,'香樟')
      }
      for(const [i,z] of [-132.539,-142.397,-153.183,-164.84,-174.72,-188.337,-199.73,-211.671,-223.153,-233.464].entries()){
        add(side*(18.376+.117*sin(i*3.865)),z+side*.748,1.04+.19*random(),5,true)
        add(side*(32.446+.233*cos(i*2.576)),z+2.135,.985+.237*random(),i%5===3?0:5,true)
      }
      for(const z of [28,50,64,80,93,112])if(z!==50)add(side*(24+random()*3),z,.93+random()*.3,0,true)
      for(let z=-256;z>-470;z-=10+random()*3){
        if(abs(z+338)<7||abs(z+381)<19||abs(z+449)<6)continue
        const off=z<-390?13.14:17.4
        add(side*(off+random()*.6),z,.87+random()*.43,random()>.8?1:0,true)
        if(z<-260)add(side*(z<-390?27:33),z+2,.86+random()*.35,0,true)
      }
      // The north entrance verge up to the garden has hand-placed trunks.
      if(side>0)random=rng(0xf8938300)
      for(let z=side>0?-55:-22;z>-88;z-=11)add(side*(31+random()*4),z,1.3+random()*.3,0,true)
      for(let x=38;x<283;x+=11)add(x,side>0?7.3:25.6,.75+random()*.35,0)
      chongdeTrees(side,random,add)
      for(let z=-498;z>-568;z-=13)add(side*69,z,.94+random()*.34,2,true)
      for(let x=-72;x<82;x+=14)if(abs(x)>42)add(x,-485+side*3.3,.9,0)
    }
    for(const side of [-1,1])for(const z of [-128.882,-149.117,-169.815,-193.976,-216.33,-237.993]){
      const x=side*21.019
      this.lamps.push({x,z,angle:side*Math.PI/2})
      this.post(x,z,.115,5.6,'路灯')
    }
    for(const road of roads){
      if(road.w<5||road.kind==='plaza')continue
      for(const pos of chain(road.p,26,8)){
        if(road.p===driveway)continue
        for(const side of [-1,1]){
          const pt=move(pos,pos.angle,0,side*(road.w*.5+1.1))
          // Keep the entire approach to the academy tablet walkable.
          if(road.id===468226915&&inPoly(pt.x,pt.z,academyWalk))pt.x=28.264
          if(PLACES.some(q=>hypot(q.x-pt.x,q.z-pt.z)<2.08)||this.hit(pt.x,pt.z,1.3)||this.nearRoad(pt.x,pt.z,.82)||this.lamps.some(p=>hypot(p.x-pt.x,p.z-pt.z)<14))continue
          if(inCherryGarden(pt.x,pt.z)||inStands(pt.x,pt.z)||theatreClear(pt.x,pt.z)||westAccess(pt.x,pt.z)||mathApproach(pt.x,pt.z)||labAccess(pt.x,pt.z)||inGateCourt(pt.x,pt.z)||atDormPath(pt.x,pt.z,.361)||westClear(pt.x,pt.z)||inPoly(pt.x,pt.z,apron)||clearInternational(pt.x,pt.z)||serviceClear(pt.x,pt.z)||classicShelter(pt.x,pt.z)||clearCao(pt.x,pt.z)||inPoly(pt.x,pt.z,northApron))continue
          if(inShop(pt.x,pt.z,9.1)||inFirst(pt.x,pt.z,3.53)||Math.abs(pt.x-606.1)<14.36&&Math.abs(pt.z+290.3)<7.6)continue
          // Keep the median crossing clear at the path to the stadium.
          if(abs(pt.x-380.7)<8.64&&abs(pt.z+386.2)<2.84)continue
          if(abs(pt.x)<16&&pt.z<33&&pt.z>-122)continue
          if(abs(pt.x)<24&&pt.z<-122&&pt.z>-242)continue
          if(abs(pt.x)<18&&pt.z<=-242&&pt.z>-288)continue
          if(abs(pt.x)<36&&pt.z<-470&&pt.z>-510)continue
          if(pondLampClear(pt))continue
          if(abs(pt.x)<9&&pt.z<-395&&pt.z>-478)continue
          if(pt.x>303&&pt.x<336&&pt.z<-268&&pt.z>-323)continue
          this.lamps.push({...pt,angle:pos.angle-side*PI/2})
          this.post(pt.x,pt.z,.115,5.6,'路灯')
          break
        }
      }
      vergeTrees(road,add)
    }
    // In aerial photographs the old trees almost meet over the avenue. Keep their
    // roots off the lanes and preserve the views into the teaching-building doors.
    for(const side of [-1,1]){
      random=rng(side<0?0x6fd21c19:0xa4790964)
      const grove=(u:number,v:number,k=1.16)=>{
        const x=u*side
        if(u<38&&v<-123&&v>-242)return
        if(this.nearRoad(x,v,.83)||this.hit(x,v,1.94)||PORTALS.some(([u,d])=>hypot(x-u,v-d)<9))return
        add(x,v,k+random()*.24,random()<.24?3:0,true)
      }
      for(let i=0;i<13;i++)grove(13.9+random()*2.1,-24-i*6.67,1.05)
      if(side>0)random=rng(0x916ab5e3)
      for(let i=side>0?6:0;i<14;i++)grove(27.4+random()*5.1,-16-i*6.81,1.18)
      for(let i=0;i<42;i++)grove(34+random()*42,-8-random()*16,1.1)
      for(let i=0;i<22;i++)grove(32+random()*64,4+random()*6,1.19)
      for(let i=0;i<15;i++)grove(32+random()*51,22+random()*6,1.12)
      for(let i=0;i<35;i++)grove(34+random()*3,-133-i*9.38,.92)
      for(let i=0;i<17;i++)grove(17.28+random()*2.4,-131-i*14.35,1.03)
      for(let i=0;i<20;i++)grove(43+random()*31,-359+random()*9,1.09)
      for(let i=0;i<15;i++)grove(42+random()*34,-250-random()*11,1.06)
      for(let i=0;i<12;i++)grove(29+random()*5,-401-i*5.05,1.1)
      for(let i=0;i<10;i++)grove(13+random()*2,-402-i*6.7,.92)
    }
    // Stable addresses of the 1,106 scattered trees retained from the
    // 5,100 original candidate positions. Only the campus stream sampled
    // a density value. A blocked tree now leaves every later site intact.
    for(const [region,offsets] of Object.entries(groveSeeds))for(const offset of offsets){
      const roll=rng(0xe41b5aaa,offset)
      const x=-503+roll()*1410,z=-787+roll()*966
      if(region==='campus')roll()
      add(x,z,.55+roll()*.87,sample(roll,[0,0,1,2,2,3]),false,roll()*TAU)
    }
    // Forest belt. The individual plants are generated; sight lines, walking
    // paths and the summit clearing take precedence over the canopy.
    random=rng(0x9ac470c1)
    for(let z=-1134;z<-582;z+=7.8)for(let x=-510;x<912;x+=8.2){
      const u=x+random()*7.9,v=z+random()*7.6
      if(v> -788&&groundY(u,v)-padY(u,v)<3||u>774&&v< -886)continue
      if(v> -693&&u> -84&&u<80)continue
      if(this.nearRoad(u,v,1.41)||this.hit(u,v,3.01)||random()<.075)continue
      // Retain distant views from the two bends looking back towards the city.
      if((hypot(u-117,v+993)<31&&v>-997&&Math.abs(u-117)<(v+998)*.49)||
         (hypot(u-237,v+943)<34&&v>-947&&Math.abs(u-239)<(v+948)*.46))continue
      add(u,v,.59+random()*.54,sample(random,[0,0,0,0,2,2,3,3,1]),true)
    }
    random=rng(0xe0b54b5)
    for(const edge of this.paths){
      if(edge.road.id!==138576175&&edge.road.id!==587423837)continue
      for(const q of chain([edge.a,edge.b],5.2,1.79)){
        for(const side of [-1,1]){
          const v=move(q,q.angle,0,side*(2.93+random()*3.3))
          if(!this.nearRoad(v.x,v.z,1.39)&&!this.hit(v.x,v.z,2.9))add(v.x,v.z,.72+random()*.53,sample(random,[0,2,3,3,3]),true)
        }
      }
    }
    random=rng(0x429f97f)
    for(const row of redwoodRow){
      const r=.327*row.scale
      this.trees.push({...row,kind:6,r})
      this.post(row.x,row.z,r,15*row.scale,'水杉')
    }
    for(const [x,z,s,k] of parkTrees){
      if(!this.nearRoad(x,z,.63))add(x,z,s,k,true)
    }
    for(const [x,z,s,k] of [
      [591.447,-513.23,1.138,0],[605.945,-516.561,.925,4],[609.547,-511.328,1.063,1],
      [624.326,-517.53,1.04,2],[633.875,-523.671,1.09,0],[645.311,-528.144,.854,4],
      [651.901,-519.761,.912,3],[618.533,-498.004,.788,1],[614.87,-477.921,.846,4]
    ])add(x,z,s,k,true)
    for(const [x,z,s,k] of alongHouses)add(x,z,s,k,true)
    for(const [i,[x,z]] of streetTrees.entries())add(x,z,.831+.081*(i%4),i%3?0:2,true)
    for(const [i,[x,z]] of westGreen.entries())add(x,z,.917+.069*(i%4),i%5===2?2:0,true)
    for(const [i,[x,z]] of southTreeLine.entries())add(x,z,.759+.095*(i%4),i%3?0:2,true)
    for(const [i,[x,z]] of northTrees.entries())add(x,z,.934+.127*(i%4),i%3?0:2,true)
    for(const [x,z,s,k] of alleyTrees)add(x,z,s,k,true)
    for(const [i,[x,z]] of riversideTrees.entries())add(x,z,1.071+.125*sin(i*4.717),i%4?0:3,true)
    for(const [x,z,s,k] of clinicPlants)add(x,z,s,k,true)
    for(const [x,z,s,k] of fourthTrees)add(x,z,s,k,true)
    for(const [x,z,s,k] of fieldTrees)add(x,z,s,k,true)
    for(const {x,z,s,k} of mathGrove)add(x,z,s,k,true)
    // Camphor canopy frames the view from the arch. Keep the walkway and
    // cat by the north edge clear. The inner lawn itself is unobstructed.
    for(const sign of [-1,1])for(const [x,z,s] of [[11.249,-39.143,.893],[10.721,-48.319,.923],[10.497,-58.43,.962],[10.687,-65.484,.844]])
      add(sign*x,z+.682*sign,s,5,true)
    for(const [x,z,scale,kind] of copse){
      if(this.hit(x,z,1.219)||this.nearRoad(x,z,.65)||this.circles.at(x,z).some(v=>hypot(x-v.x,z-v.z)<3.69))continue
      const r=.144+.18*scale
      this.trees.push({x,z,kind,scale,rot:random()*TAU,r})
      this.post(x,z,r,5.073*scale,'实验楼庭荫')
    }
    for(const [x,z,s,k] of gateGroves)add(x,z,s,k,true)
    for(const [x,z,scale,kind] of sevenTrees)add(x,z,scale,kind,true)
    for(const [x,z,scale,kind] of poolTrees)add(x,z,scale,kind,true)
    for(const [x,z,scale,kind] of eastTrees){
      if(this.hit(x,z,1.082)||this.nearRoad(x,z,.176)||this.circles.at(x,z).some(t=>hypot(x-t.x,z-t.z)<3.267))continue
      const r=.294*scale
      this.trees.push({x,z,r,scale,kind,rot:x*1.361+z})
      this.post(x,z,r,(kind===6?15:5.476)*scale,kind===6?'水杉':'宿舍庭树')
    }
    for(const [u,d] of courtTrees){
      const {x,z}=court.spot(u,d),scale=(d>32&&u>32?.376:.466)+.05*Math.cos(4.765*u+d)
      const r=.243*scale
      this.trees.push({x,z,r,scale,kind:3,rot:x*1.735+z})
      this.post(x,z,r,5.432*scale,'智泉庭树')
    }
    for(const t of yGrove){
      this.trees.push(t)
      this.post(t.x,t.z,t.r,5.397*t.scale,'怡膳堂庭树')
    }
    for(const {x,z,scale,kind} of redTrees){
      const r=.346*scale
      this.trees.push({x,z,r,scale,kind,rot:z*.634})
      this.post(x,z,r,6.274*scale,'红楼庭树')
    }
    this.trees.push({...turfPine,kind:highPine})
    this.post(turfPine.x,turfPine.z,turfPine.r,5.37,'图书馆草坪斜松')
    for(const [x,z,s,k] of worksTrees)add(x,z,s,k,true,(x-z)*1.664)
    for(const [x,z,scale,kind] of officeTrees){
      if(this.hit(x,z,1.08)||this.nearRoad(x,z,.201))continue
      const r=.283*scale
      this.trees.push({x,z,r,scale,kind,rot:1.489*x})
      this.post(x,z,r,5.4*scale,'行政楼庭树')
    }
  }
}
