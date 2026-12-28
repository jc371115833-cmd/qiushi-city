import {perimeter} from './sports/fieldBoundary'
import {trackSpring,fieldAt} from './sports/athletics'
import {fourthVisit,at as fourthAt,westGate as fourthGate} from './dining/fourth'
import {ethnicVisit} from './dining/ethnic'
import {yVisit,yStairPhoto,centre as yishanGate} from './dining/yishan'
import {countdown,anniversaryVisit} from './scenery/anniversary'
import {dxy} from './dining/dining'
import {PING,pingGate,pingVisit,pingAt,hallPhoto} from './sports/pingHall'
import {hallPos,houseVisit} from './buildings/theatre'
import {westIndex,westLabs,westPins,westDoors,flow,polymer} from './buildings/westLabs'
import {redHouse} from './buildings/zhiquan'
import {cherryStop,trailAxis} from './scenery/cherryBank'
import {works,worksDoor,worksVisit} from './buildings/instrumentWorks'
import {civilTech,civilDoor,civilVisit} from './buildings/civilTech'
import {court,courtDoor,courtVisit} from './buildings/zhiCourt'
import {OFFICE,officeView,dormEntry,officePhoto} from './buildings/administration'
import {eleven,twelve} from './buildings/gateHalls'
import {control,engineering,ninth,tenth,eighteenth} from './buildings/researchCourt'
import {MATH_CENTRE,maths,mathArrival,mathGate} from './buildings/mathCentre'
import {BIO,bioArrival,bio} from './buildings/bme'
import {padY} from './grades'
import {flagStop} from './scenery/lawn'
import {collegeVisit} from './buildings/international'
import {newCoffee,townVisits} from './streets/highStreet'
import {dorms,dormStops,dormIds,dormPitch} from './buildings/dormRoutes'
import {westDorms,D8,D32} from './buildings/westCourts'
import {oldCourts,D3,D4,D5,D6,D12} from './buildings/studentCourts'
import {cornerShops} from './streets/yuguShops'
import {westLanding} from './streets/west'
import {caoLanding,caoSides} from './buildings/cao'
import {southLanding,southernPlaces} from './streets/south'
import {northOutside} from './streets/xixi'
import {northView,northDirections} from './streets/north'
import {villagePass} from './buildings/residence'
import {visitClinic,entryU,medical,wardVisit,wardDoor} from './buildings/clinic'
import {shopVisits,store,post} from './streets/service'
import {stairView,labView} from './buildings/towerWalk'
import {soakPlace,leafyPlace,bridgeCentre} from './scenery/hollow'
import {gardenVisits} from './scenery/gardenLayout'
import data from '../data/yuquan.json'
import {type Point,type V2,heading,boxOf,inPoly,segmentDistance,eachEdge,hypot} from '../math'
import {fieldFences,sportsAdditions} from './sports/sportSites'
import {sites,pitches,type SiteId} from './survey'
export const LIMIT={left:-535.5,right:939.5,back:-1048,front:106}
export const HALLS=[28728158,28728172,288873565,288873566,288873567,288873568]
export const PORTALS:Point[]=[[39,-180.5],[-45.1,-181.7],[56.5,-338.6],[-61.8,-337.1],[54.7,-449],[-49.2,-449]]
export const GATE=529027093, LIBRARY=255607738, STANDS=555050871
export const GYM=28728154
export const gymEdge:Point[]=[[281.7,-343.5],[234.8,-344.4]]
export const gymPos=(u:number,d:number):Point=>[258.25-.999816*u+.019186*d,-343.95-.019186*u-.999816*d]
export const gymFloor=(x:number,z:number)=>{
  if(x<238||x>278||z< -356||z> -343)return 0
  const d=.019186*(x-258.25)-.999816*(z+343.95)
  const u=-.999816*(x-258.25)-.019186*(z+343.95)
  return Math.abs(u)<15.78&&d>-.4?Math.max(0,Math.min(3.81,(11.34-d)*3.81/7.34)):0
}
function visit(site:SiteId,dx:number,dz:number,zone:string,name=sites[site].name){
  const p=sites[site],x=p.x+dx,z=p.z+dz
  return {name,x,z,zone,site,yaw:heading({x,z},p)}
}
function gardenVisit(index:number){
  const a=gardenVisits[index],location=a.site
  return {name:location.name,x:a.x,z:a.z,plot:location,yaw:heading(a,location)+a.offset,zone:location.area+' · 近似位置'}
}
export type Destination=V2 & {name:string,zone:string,yaw:number,site?:SiteId,plot?:V2,frontage?:V2}
export const PLACES:Destination[]=[
  {name:'正大门',x:0,z:16,yaw:0,zone:'浙大路 38 号'},
  {name:'求是大草坪',x:1,z:-149,yaw:0,zone:'求是路'},
  {name:'第一教学楼',x:31,z:-181,yaw:1.57,zone:'求是北路'},
  {name:'第二教学楼',x:-37,z:-182,yaw:-1.57,zone:'求是南路'},
  {name:'图书馆',x:1.9,z:-473.5,yaw:0,zone:'玉泉分馆'},
  {name:'第三教学楼',x:48,z:-338,yaw:1.57,zone:'求是北路'},
  {name:'第四教学楼',x:-53,z:-337,yaw:-1.57,zone:'求是南路'},
  {name:'邵逸夫体育馆',x:258,z:-365,yaw:3.16,zone:'智泉路'},
  {name:'田径场',x:124,z:-186,yaw:1.57,zone:'东区运动场'},
  {name:'永谦活动中心',...houseVisit,zone:'永谦剧场'},
  {name:'一舍 · 大 U',x:366,z:-234,yaw:2.86,zone:'生活区'},
  {name:'靓园',x:426.84,z:-133.52,yaw:.039,zone:'树人路'},
  {name:'二食堂',x:486,z:-246,yaw:1.514,zone:'一楼麦斯威 · 二楼自选餐厅'},
  visit('xinqiao',-.21,13,'玉古路 · 求是路口 · 双向车道'),
  northView,
  southLanding,
  caoLanding,
  {name:'第七教学楼',x:59.03,z:-581.48,yaw:1.61,zone:'老和山麓'},
  {name:'情人坡',x:-11,z:-634,yaw:3.073,zone:'图书馆后 · 老和山脚'},
  {name:'一食堂',x:337.04,z:-437.37,yaw:.011,zone:'可入内 · 节气菜单'},
  {name:'第五教学楼',x:47,z:-449,yaw:1.57,zone:'求是北路'},
  {name:'第六教学楼',x:-41,z:-449,yaw:-1.57,zone:'求是南路'},
  visit('xiaoqiao',-.527,9.431,'玉古路 · 东1门 · 步行骑行'),
  ninth.visit,
  {name:'邵逸夫科学馆',x:-251.51,z:-416.98,yaw:.013,zone:'南区'},
  visit('zhu',0,13.8,'图书馆前','竺可桢像'),
  {name:'灯光球场',x:174.4,z:-276.6,yaw:0,zone:'课后七球挑战'},
  visit('monument',0,23.8,'教一、教二西侧','毛主席像'),
  visit('fountain',0,15.2,'智泉路环岛'),
  visit('unity',.3,12.1,'图书馆北池','团结'),
  visit('ascent',0,12.3,'图书馆南池','向上'),
  visit('fei',-12.9,0,'第七教学楼前','费巩亭'),
  visit('qiushi',12,.7,'曹光彪楼前'),
  visit('westward',.4,11.9,'三舍、四舍之间'),
  visit('family',.2,9.5,'树人路','母与子'),
  visit('infinity',0,11.6,'科学馆东侧','无穷大'),
  westLanding,
  visit('swim',-.6,-16.222,'七舍东侧','游泳池'),
  visit('shuren',-18,0,'树人路东段'),
  visit('basketball',0,3,'五舍、六舍之间','西区篮球场'),
  {...visit('tennis',-11.9,-21.18,'新桥门北侧','网球中心'),yaw:1.36},
  visit('westPond',12.9,6.8,'电机工程楼旁','西侧小池'),
  visit('xishan',-15,1,'西门南侧','五人制足球场'),
  visit('trailHead',5.7,3.45,'教七后方 · 老和山门','求是小路'),
  {name:'毅行岔口',x:117.5,z:-995.8,yaw:2.998,zone:'老和山游步道'},
  visit('qin',-9.2,4.5,'秦亭山'),
  visit('yanqing',-14.6,1.3,'老和山游步道'),
  visit('cedar',6.8,.25,'东大门外 · BG 树','报告树'),
  gardenVisit(0),
  eleven.visit,twelve.visit,
  courtVisit,
  civilVisit,
  gardenVisit(1),gardenVisit(2),gardenVisit(3),
  {name:'第八教学楼',x:-46.127,z:-607.6,yaw:-1.999,zone:'图书馆南侧'},
  fourthVisit,
  visitClinic,
  yVisit,
  ethnicVisit,
  {name:'浙大后勤集团',x:627.12,z:-221.04,yaw:3.179,zone:'产业办公楼'},
  newCoffee,
  pingVisit,
  tenth.visit,
  eighteenth.visit,
  dorms[0].place,
  officeView,
  {name:'外经贸楼',x:-128.32,z:-17.82,yaw:3.15,zone:'教十四 · 玉古路'},
  ...shopVisits,villagePass,...northDirections,...northOutside,...southernPlaces,...caoSides,...cornerShops,
  {name:'老和山休息坪',zone:'山脊小路 · 近似位置',x:447.45,z:-887.93,yaw:2.091},
  {name:'秦亭山观景台',zone:'秦亭旁 · 近似位置',x:239.152,z:-936.145,yaw:3.503},
  ...oldCourts,...townVisits,collegeVisit,flagStop,...westDorms,...dormStops,soakPlace,leafyPlace,stairView,labView,bioArrival,control.visit,engineering.visit,mathArrival,...westLabs.map(b=>b.visit),anniversaryVisit,worksVisit,cherryStop,wardVisit
]
// Never use the centre of an artwork, pond or building as a spawn position.
const mappedPins:Partial<Record<number,SiteId>>={
  0:'gate',1:'eastLawn',8:'track',9:'theatreCourt',13:'xinqiao',14:'north',15:'south',22:'xiaoqiao',25:'zhu',26:'court',18:'hill',44:'ridge',57:'foodFour',59:'xiaolehui'
}
export const placeBuildings:Partial<Record<number,number>>={
  149:works.id,139:BIO,140:control.id,141:engineering.id,142:MATH_CENTRE,...westPins,114:D8,115:D32,...dormIds,
  98:D3,99:D4,100:D5,101:D6,102:D12,
  2:HALLS[0],3:HALLS[1],4:LIBRARY,5:HALLS[2],6:HALLS[3],7:GYM,9:28728155,
  10:28537705,11:196957598,12:28907119,16:30411677,17:288874057,19:253573020,
  20:HALLS[4],21:HALLS[5],23:30411679,24:288874058,49:eleven.id,50:twelve.id,51:court.id,52:civilTech.id,56:255607737,
  75:255607730,76:196954864,77:541829402,85:529020717,87:196954487,88:196957747,
  58:252081342,60:529027112,61:28907122,63:PING,64:30411678,65:30411681,67:OFFICE,68:28728177
}
// A concave footprint's centroid may lie in a courtyard or the adjacent dorm.
// Place the label in occupied space, favouring a clear margin and the main entrance.
function insideBuilding(id:number,arrival:V2){
  // Anchor in the four-storey tower, clear of the open entrance and the well.
  if(id===works.id)return works.spot(11.04,-8.17)
  if(id===court.id)return court.spot(-10.52,27.541)
  if(id===PING)return pingAt(0,22)
  if(id===flow.id)return flow.frame.spot(8.66,33.463)
  const row=data.buildings.find(b=>b.id===id)!
  const poly=westIndex.get(id)?.p??row.p as Point[],box=boxOf(poly)
  let best=-Infinity,point:V2=arrival
  for(let i=0;i<24;i++)for(let j=0;j<24;j++){
    const x=box.x1+(i+.5)*box.w/24,z=box.z1+(j+.5)*box.d/24
    if(!inPoly(x,z,poly)||row.courtyard&&inPoly(x,z,row.courtyard as Point[]))continue
    let margin=Infinity
    eachEdge(poly,(a,b)=>{margin=Math.min(margin,segmentDistance(x,z,a,b))},true)
    const value=Math.min(margin,8)-.088*hypot(x-box.x,z-box.z)-.14*hypot(x-arrival.x,z-arrival.z)
    if(value>best){point={x,z};best=value}
  }
  if(!Number.isFinite(best))throw new Error('No label position for '+row.id)
  return point
}
// Two viewing spots on the opposite verges of the same lane face each
// other. Use the thresholds as well, so a walk up a drive stays in its zone.
export const driveEntrances:Partial<Record<number,V2>>={
  49:eleven.side.door,50:twelve.side.door,51:courtDoor,52:civilDoor,67:dormEntry.door,149:worksDoor,
  59:yishanGate,63:pingGate,9:hallPos(0,22.99),23:ninth.door,64:tenth.door,65:eighteenth.door,140:control.door,141:engineering.door,142:mathGate,...westDoors,
  57:fourthAt(-.512,fourthGate.d),58:medical.spot(entryU,.61),151:wardDoor,139:bio.spot(26,-24.8)
}
export const PINS=PLACES.map((v,i)=>{
  if('plot' in v&&v.plot)return v.plot
  if('frontage' in v&&v.frontage)return v.frontage
  const building=placeBuildings[i]
  if(building)return insideBuilding(building,v)
  const key=v.site??mappedPins[i]
  return key?sites[key]:v
})
export const CATS=[{name:'选课',x:12,z:-56},{name:'橘长',x:363,z:-221},{name:'小蓝',x:-39,z:-432},{name:'高数',x:31.32,z:-200.57},{name:'多多',x:424,z:-169},{name:'可乐',x:103,z:-225},{name:'博后',x:-10,z:-488},{name:'小满',x:457,z:-92}]
export const SEALS:Point[]=[
  [-11,13],[4,-90],[-30,-171],[36,-206],[24,-360],[-48,-321],[-37,-452],[42,-429],
  [2,-497],bridgeCentre,[88,-513],[291,-318],[373,-228],[383.36,-259.45],[478,-231],[466,-59],
  [303,1],[196,-139],[207,-267],[-255,-253],[-343,-239],[-204,-400],[-129,-242],
  [427,-379],[613,-287],[755,-399],[450,-44],[535,-389],[165,-118],[117,-9]
]
export const RAMPS=[
  {x:-10,z:-197,yaw:0,w:6,len:10,h:2.3},
  {x:9,z:-322,yaw:Math.PI,w:6,len:10,h:2.3},
  {x:542,z:-49,yaw:-Math.PI/2,w:8,len:12,h:3},
  {x:-41,z:-291,yaw:Math.PI,w:5,len:6,h:1.45},
  {x:446,z:-76,yaw:Math.PI,w:6,len:9,h:2},
  {x:-246,z:-543,yaw:Math.PI/2,w:8,len:12,h:3},
  {x:35.9,z:-607.7,yaw:Math.PI,w:9,len:17,h:5.5},
  {x:-11,z:-58,yaw:0,w:3.8,len:6,h:1.2}
]
export const JUMP_PADS:Point[]=[[19.911,-589.82],[-7,-415],trackSpring,[299,-221],[533,-33],[-236,-549],[461,-355],[-153,-248]]
export const SPORTS:Point[][]=[...pitches.map(k=>sites[k].p),...sportsAdditions]
export const PALMS:[number,number,number][]=[
  [323,-282,6.4],[315,-284,5.9],[322,-275,7.8],[328,-268,7.4],[337.1,-266.9,5.8],
  [329.8,-297.1,6.9],[331.9,-292.1,5.4]
]
export const FENCES=[...fieldFences,...perimeter]
// Views are separate from map pins. Negative pitch raises the line of sight.
export const approachPitch:Partial<Record<number,number>>={
  0:-.087,1:.036,2:-.143,3:-.143,4:-.218,5:-.148,6:-.148,7:-.17,8:.069,9:-.093,10:-.169,
  11:-.151,12:-.102,16:-.16,17:-.254,18:.104,19:-.136,20:-.143,21:-.143,23:-.24,24:-.087,
  25:.018,27:-.215,28:.043,29:-.081,30:-.308,31:-.073,32:-.031,33:.067,34:-.019,35:-.032,43:-.111,44:.24,45:-.07,47:-.179,48:.065,49:-.163,50:-.163,51:-.24,52:-.179,53:-.13,54:-.036,55:-.099,56:-.227,57:-.129,58:-.235,59:-.112,60:-.113,61:-.24,62:-.097,63:-.145,64:-.278,65:-.135,66:-.163,67:-.211,68:-.143,69:-.117,70:-.112,71:-.092,72:-.125,73:-.254,74:-.153,14:-.072,75:-.225,76:-.237,77:-.214,78:-.126,79:-.121,80:-.123,81:-.126,82:-.081,83:-.139,84:-.118,96:.057,97:.157,98:-.098,99:-.082,100:-.142,101:-.117,102:-.117,113:-.342,114:-.162,115:-.192,135:.083,136:-.089,137:-.313,138:-.162,139:-.27,140:-.227,141:-.292,142:-.235,143:-.21,144:-.226,145:-.204,146:-.159,147:-.289,148:.038,149:-.214,150:-.198,...dormPitch
}
type Photograph=V2&{y:number,name:string,near:number,far:number,from:V2,night?:boolean,lens?:number,portraitLens?:number}
function vista(index:number,y:number,near:number,far:number,from:V2=PLACES[index],name=PLACES[index].name):Photograph{
  const {x,z}=PINS[index]
  return {x,z,y,name,near,far,from}
}
export const PHOTOS:Photograph[]=[
  {name:'正门',x:0,y:6.2,z:4,near:9,far:58,from:{x:5.8,z:19.55}},
  {name:'大屋顶',x:52,y:15,z:-183,near:24,far:105,from:{x:-4,z:-179}},
  {name:'田径场',...fieldAt(-73,-30.472),y:2.382,near:8,far:105,from:fieldAt(-36.951,-42.939),lens:52,portraitLens:70},
  {name:'图书馆',x:2,y:14,z:-504,near:19,far:145,from:{x:1,z:-425}},
  {name:'大 U',x:372,y:9,z:-210,near:15,far:82,from:PLACES[10]},
  {name:'永谦之夜',...hallPos(0,24.3),y:7.7,near:25,far:124,from:PLACES[9],night:true},
  vista(27,9.66,15,125),{...vista(28,2.982,10.6,55),lens:28.3,portraitLens:46.32},vista(25,2.45,7,40),
  {...vista(29,2.665,10,38),lens:32.4,portraitLens:48},
  {...vista(30,7.69,10,38),lens:61.8,portraitLens:68},vista(31,2.51,8,47),
  vista(32,3.28,9,52),vista(33,1.96,7,58,undefined,'西迁之路'),
  vista(34,2.21,7,44),vista(35,2.78,8,44),
  {name:'体育馆',x:258.4,y:8.44,z:-344,near:14,far:94,from:PLACES[7]},
  {name:'二食堂',...dxy(25.25,-1.029),y:3.682,near:9,far:62,from:dxy(13.491,-9.774),lens:51,portraitLens:79},
  vista(58,4.96,8,46),
  {name:'启园店与古茗',...store.spot(5.89,.894),y:2.616,near:6,far:36,from:store.spot(2.27,8.336)},
  {name:'菜鸟驿站',...post.spot(21.62,1.733),y:2.625,near:8,far:42,from:post.spot(22.568,12.41)},
  vista(113,7.923,9,41,{x:1.6,z:-142.32},'祖国万岁'),
  vista(14,2.627,11,49,{x:832.568,z:-409.94},'西溪路 · 北门'),
  vista(112,6.643,11,58,undefined,'国际教育大楼'),
  {...vista(135,1.47,12,51,undefined,'情人坡 · 一池倒影'),lens:40},
  {...vista(136,4.67,11,57,undefined,'情人坡 · 亭与石沟'),lens:34},
  {name:'邵科馆 · 玻璃转角',x:-255.42,y:7.435,z:-434.31,near:11,far:52,from:{x:-229.91,z:-415.736},lens:43},
  {name:'生仪楼 · 砖墙天窗',x:-224.409,y:12.413,z:-263.81,near:14,far:68,from:{x:-239.01,z:-234.53},lens:49,portraitLens:86},
  {name:'教十 · 届友纪念钟',...tenth.f.spot(tenth.m,.41),y:13.84,near:17,far:72,from:tenth.f.spot(tenth.m+4.563,28.19),lens:52,portraitLens:75},
  {name:'数学楼 · 光影格架',...maths.spot(19.93,-8.827),y:14.126,near:19,far:72,from:maths.spot(-4.24,27.071),lens:45,portraitLens:68},
  {name:'液压楼 · 老院长窗',...flow.axis,y:7.83,near:11,far:54,from:flow.pos(-5.3,22.26),lens:46,portraitLens:69},
  {name:'新高分子 · 砖与玻璃',...polymer.frame.spot(29.71,48.54),y:12.749,near:11,far:59,from:polymer.frame.spot(51.372,65.493),lens:56,portraitLens:78},
  {name:'新桥门 · 乒乓球房',...hallPhoto,near:8,far:29,from:pingVisit,lens:40,portraitLens:78},
  {name:'求是启真 · 校庆倒计时',x:countdown.x,z:countdown.z,y:1.109,near:2.2,far:27,from:anniversaryVisit,lens:35,portraitLens:54},
  {name:'怡膳堂 · 双梯',...yStairPhoto,near:6,far:45,from:yVisit,lens:65,portraitLens:94},
  {name:'教十三 · 行政楼窗格',...officePhoto},
  {name:'智泉 · 古樟与红楼',...redHouse.spot(33.226,1.314),y:4.292,near:6,far:29,from:redHouse.spot(46.716,9.111),lens:57,portraitLens:79},
  {name:'智泉 · 庭院回廊',...court.spot(41.261,.825),y:10.718,near:17,far:63,from:court.spot(41.876,49.814),lens:54,portraitLens:77},
  {name:'邵科馆 · 樱花坡',...trailAxis.spot(26.832,5.079),y:5.8,near:6,far:36,from:cherryStop,lens:54,portraitLens:74}
]
for(const v of PHOTOS)v.y+=padY(v.x,v.z)
export const blossomShot=PHOTOS.findIndex(v=>v.from===cherryStop)
export function shotView(index:number){
  const place=PHOTOS[index],v=place.from
  return {x:v.x,z:v.z,yaw:heading(v,place),pitch:-Math.min(.28,Math.atan2(place.y-padY(v.x,v.z)-1.5,Math.hypot(v.x-place.x,v.z-place.z)+5)*.7)}
}
export const TROPHY=['求是新生','玉泉熟客','校园红人','老和山车神','求是传说']
