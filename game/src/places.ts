import {padY} from './grades'
import {flagStop} from './lawn'
import {collegeVisit} from './international'
import {newCoffee,townVisits} from './highStreet'
import {dormStops,dormIds,dormPitch} from './dormRoutes'
import {westDorms,D8,D32} from './westCourts'
import {oldCourts,D3,D4,D5,D6,D12} from './studentCourts'
import {cornerShops} from './yuguShops'
import {westLanding} from './west'
import {caoLanding,caoSides} from './cao'
import {southLanding,southernPlaces} from './south'
import {northOutside} from './xixi'
import {northView,northDirections} from './north'
import {villagePass} from './residence'
import {visitClinic,entryU,medical} from './clinic'
import {shopVisits,store,post} from './service'
import {stairView,labView} from './towerWalk'
import {soakPlace,leafyPlace,bridgeCentre} from './hollow'
import {gardenVisits} from './gardenLayout'
import data from './data/yuquan.json'
import {type Point,type V2,heading,boxOf,inPoly,segmentDistance,eachEdge,hypot} from './math'
import {fieldFences,sportsAdditions} from './sportSites'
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
  {name:'永谦活动中心',x:301,z:-310,yaw:1.991,zone:'永谦剧场'},
  {name:'一舍 · 大 U',x:366,z:-234,yaw:2.86,zone:'生活区'},
  {name:'靓园',x:426.84,z:-133.52,yaw:.039,zone:'树人路'},
  {name:'二食堂',x:486,z:-246,yaw:1.514,zone:'可入内 · 一楼配餐挑战'},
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
  {name:'第九教学楼',x:-310,z:-237,yaw:3.14,zone:'科创区'},
  {name:'邵逸夫科学馆',x:-254,z:-407,yaw:0,zone:'南区'},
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
  visit('swim',-.6,-15.3,'七舍东侧','游泳池'),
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
  {name:'第十一教学楼',x:6.42,z:-94.7,yaw:1.286,zone:'正门内北侧'},
  {name:'第十二教学楼',x:-8.417,z:-96.825,yaw:-1.55,zone:'正门内南侧'},
  {name:'智泉大楼',x:206.56,z:-457.3,yaw:-1.622,zone:'图书馆东北侧'},
  {name:'科工楼',x:134.1,z:-390.3,yaw:.152,zone:'智泉路'},
  gardenVisit(1),gardenVisit(2),gardenVisit(3),
  {name:'第八教学楼',x:-46.127,z:-607.6,yaw:-1.999,zone:'图书馆南侧'},
  {name:'四食堂',x:612.745,z:-293.724,yaw:3.375,zone:'食天一隅 · 校医院对面'},
  visitClinic,
  {name:'怡膳堂',x:485.78,z:-176.58,yaw:1.57,zone:'三食堂 · 小乐惠'},
  {name:'民族餐厅',x:527.72,z:-210.41,yaw:-.028,zone:'校园卡服务部旁'},
  {name:'浙大后勤集团',x:627.12,z:-221.04,yaw:3.179,zone:'产业办公楼'},
  newCoffee,
  {name:'乒乓球房',x:483.68,z:-9.81,yaw:1.631,zone:'新桥门足球场旁'},
  {name:'第十教学楼',x:-256.83,z:-290.71,yaw:-1.56,zone:'科创区'},
  {name:'第十八教学楼',x:-210.18,z:-378.59,yaw:3.169,zone:'工控楼北侧'},
  {name:'七舍',x:235.72,z:-36.56,yaw:.015,zone:'游泳池与田径场之间'},
  {name:'行政楼',x:155.41,z:-76.96,yaw:-1.595,zone:'教十三 · 七舍南侧'},
  {name:'外经贸楼',x:-128.32,z:-17.82,yaw:3.15,zone:'教十四 · 玉古路'},
  ...shopVisits,villagePass,...northDirections,...northOutside,...southernPlaces,...caoSides,...cornerShops,
  {name:'老和山休息坪',zone:'山脊小路 · 近似位置',x:447.45,z:-887.93,yaw:2.091},
  {name:'秦亭山观景台',zone:'秦亭旁 · 近似位置',x:239.152,z:-936.145,yaw:3.503},
  ...oldCourts,...townVisits,collegeVisit,flagStop,...westDorms,...dormStops,soakPlace,leafyPlace,stairView,labView
]
// Never use the centre of an artwork, pond or building as a spawn position.
const mappedPins:Partial<Record<number,SiteId>>={
  0:'gate',1:'eastLawn',8:'track',9:'theatreCourt',13:'xinqiao',14:'north',15:'south',22:'xiaoqiao',25:'zhu',26:'court',18:'hill',44:'ridge',57:'foodFour',59:'xiaolehui'
}
export const placeBuildings:Partial<Record<number,number>>={
  114:D8,115:D32,...dormIds,
  98:D3,99:D4,100:D5,101:D6,102:D12,
  2:HALLS[0],3:HALLS[1],4:LIBRARY,5:HALLS[2],6:HALLS[3],7:GYM,9:28728155,
  10:28537705,11:196957598,12:28907119,16:30411677,17:288874057,19:253573020,
  20:HALLS[4],21:HALLS[5],23:30411679,24:288874058,49:28728165,50:28728176,51:526831006,52:526831011,56:255607737,
  75:255607730,76:196954864,77:541829402,85:529020717,87:196954487,88:196957747,
  58:252081342,60:529027112,61:28907122,63:28907124,64:30411678,65:30411681,67:28728161,68:28728177
}
// A concave footprint's centroid may lie in a courtyard or the adjacent dorm.
// Place the label in occupied space, favouring a clear margin and the main entrance.
function insideBuilding(id:number,arrival:V2){
  const row=data.buildings.find(b=>b.id===id)!
  const poly=row.p as Point[],box=boxOf(poly)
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
  57:{x:609.22,z:-280.44},58:medical.spot(entryU,.61)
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
  {x:156,z:-169,yaw:Math.PI/2,w:6,len:9,h:1.6},
  {x:232,z:-189,yaw:-Math.PI/2,w:6,len:10,h:2.3},
  {x:94,z:-157,yaw:Math.PI,w:5,len:8,h:1.6},
  {x:542,z:-49,yaw:-Math.PI/2,w:8,len:12,h:3},
  {x:-41,z:-291,yaw:Math.PI,w:5,len:6,h:1.45},
  {x:446,z:-76,yaw:Math.PI,w:6,len:9,h:2},
  {x:-246,z:-543,yaw:Math.PI/2,w:8,len:12,h:3},
  {x:35.9,z:-607.7,yaw:Math.PI,w:9,len:17,h:5.5},
  {x:-11,z:-58,yaw:0,w:3.8,len:6,h:1.2}
]
export const JUMP_PADS:Point[]=[[19.911,-589.82],[-7,-415],[181,-197],[299,-221],[533,-33],[-236,-549],[461,-355],[-153,-248]]
export const SPORTS:Point[][]=[...pitches.map(k=>sites[k].p),...sportsAdditions]
export const PALMS:[number,number,number][]=[
  [323,-282,6.4],[315,-284,5.9],[322,-275,7.8],[329,-301,6.9],[332,-297,5.4],
  [329,-308,6.5],[316,-314,6.8],[312,-310,5.5],[328,-268,7.4],[339,-267,5.8]
]
export const FENCES:[number,number,number,number,number][]=[...fieldFences]
for(const sign of [-1,1]){
  for(let i=0;i<8;i++){
    const arc=(k:number):Point=>[194+sign*(44+51.72*Math.cos((k-4)*.121)),-178.6+51.72*Math.sin((k-4)*.121)]
    FENCES.push([...arc(i),...arc(i+1),3.64])
  }
  for(let i=0;i<13;i++){
    if(sign<0&&i<2)continue
    const x=194+sign*(i*4.7+12.4)
    FENCES.push([x,-128.4,x+sign*4.7,-128.4,2.6])
  }
}
export const POOL=sites.swim.p
// Views are separate from map pins. Negative pitch raises the line of sight.
export const approachPitch:Partial<Record<number,number>>={
  0:-.087,1:.036,2:-.143,3:-.143,4:-.218,5:-.148,6:-.148,7:-.17,8:.069,9:-.093,10:-.169,
  11:-.151,12:-.102,16:-.16,17:-.254,18:.104,19:-.136,20:-.143,21:-.143,23:-.127,24:-.156,
  25:.018,27:-.215,28:.043,29:-.184,30:-.277,31:-.073,32:-.031,33:.067,34:-.019,35:-.032,43:-.111,44:.24,45:-.07,47:-.179,48:.065,49:-.163,50:-.163,51:-.24,52:-.179,53:-.13,54:-.036,55:-.099,56:-.227,57:-.129,58:-.235,59:-.112,60:-.113,61:-.24,62:-.097,63:-.145,64:-.157,65:-.184,66:-.163,67:-.131,68:-.143,69:-.117,70:-.112,71:-.092,72:-.125,73:-.254,74:-.153,14:-.072,75:-.225,76:-.237,77:-.214,78:-.126,79:-.121,80:-.123,81:-.126,82:-.081,83:-.139,84:-.118,96:.057,97:.157,98:-.098,99:-.082,100:-.142,101:-.117,102:-.117,113:-.342,114:-.162,115:-.192,135:.083,136:-.089,137:-.313,138:-.162,...dormPitch
}
type Photograph=V2&{y:number,name:string,near:number,far:number,from:V2,night?:boolean,lens?:number}
function vista(index:number,y:number,near:number,far:number,from:V2=PLACES[index],name=PLACES[index].name):Photograph{
  const {x,z}=PINS[index]
  return {x,z,y,name,near,far,from}
}
export const PHOTOS:Photograph[]=[
  {name:'正门',x:0,y:6.2,z:4,near:9,far:58,from:{x:5.8,z:19.55}},
  {name:'大屋顶',x:52,y:15,z:-183,near:24,far:105,from:{x:-4,z:-179}},
  {name:'田径场',x:212,y:2,z:-178,near:8,far:105,from:PLACES[8]},
  {name:'图书馆',x:2,y:14,z:-504,near:19,far:145,from:{x:1,z:-425}},
  {name:'大 U',x:372,y:9,z:-210,near:15,far:82,from:PLACES[10]},
  {name:'永谦之夜',x:339.8,y:9.7,z:-292.68,near:25,far:124,from:PLACES[9],night:true},
  vista(27,9.66,15,125),vista(28,1.6,11,55),vista(25,2.45,7,40),
  vista(29,4.65,10,38),vista(30,6.52,10,38),vista(31,2.51,8,47),
  vista(32,3.28,9,52),vista(33,1.96,7,58,undefined,'西迁之路'),
  vista(34,2.21,7,44),vista(35,2.78,8,44),
  {name:'体育馆',x:258.4,y:8.44,z:-344,near:14,far:94,from:PLACES[7]},
  {name:'二食堂',x:495,y:5.41,z:-246,near:9,far:62,from:{x:479,z:-246}},
  vista(58,4.96,8,46),
  {name:'启园店与古茗',...store.spot(5.89,.894),y:2.616,near:6,far:36,from:store.spot(2.27,8.336)},
  {name:'菜鸟驿站',...post.spot(21.62,1.733),y:2.625,near:8,far:42,from:post.spot(22.568,12.41)},
  vista(113,7.923,9,41,{x:1.6,z:-142.32},'祖国万岁'),
  vista(14,2.627,11,49,{x:832.568,z:-409.94},'西溪路 · 北门'),
  vista(112,6.643,11,58,undefined,'国际教育大楼'),
  {...vista(135,1.47,12,51,undefined,'情人坡 · 一池倒影'),lens:40},
  {...vista(136,4.67,11,57,undefined,'情人坡 · 亭与石沟'),lens:34}
]
for(const v of PHOTOS)v.y+=padY(v.x,v.z)
export function shotView(index:number){
  const place=PHOTOS[index],v=place.from
  return {x:v.x,z:v.z,yaw:heading(v,place),pitch:-Math.min(.28,Math.atan2(place.y-padY(v.x,v.z)-1.5,Math.hypot(v.x-place.x,v.z-place.z)+5)*.7)}
}
export const TROPHY=['求是新生','玉泉熟客','校园红人','老和山车神','求是传说']
