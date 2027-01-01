import data from './zhijiang.json'
import {grove} from './grove'
import {staff,deskStop} from './gazette'

export type Point={x:number,z:number}
export const bounds={left:-596,right:504,top:-208,bottom:264} as const
export type Rect=Point & {w:number,d:number}
export type Place=Point & {id:string,name:string,view:number,note:string}
export const clamp=(v:number,min:number,max:number)=>Math.max(min,Math.min(max,v))
export const dist=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.z-b.z)
const place=(id:string,name:string,x:number,z:number,degrees:number,note:string):Place=>
  ({id,name,x,z,view:degrees*Math.PI/180,note})

export const pitch={x:-108,z:124,w:90,d:40,yaw:Math.atan2(75,67)}
export function onField(u:number,v:number){
  const c=Math.cos(pitch.yaw),s=Math.sin(pitch.yaw)
  return {x:pitch.x+u*c+v*s,z:pitch.z-u*s+v*c}
}
// U runs uphill across the diagonal complex, V spans its three columns.
export const lanes=[-13,0,13]
export const hoops=lanes.flatMap(v=>[-1,1].map(side=>({
  ...onField(-29+side*12.5,v),rim:onField(-29+side*11.2,v),side,v
})))
export const nets=lanes.flatMap(v=>[0,29].map(u=>({u,v})))
export const floods=[-43,-14,14,43].flatMap(u=>[-19.5,19.5].map(v=>onField(u,v)))
const court=onField(-24,0)

// Stable IDs belong to the journal. Keep this order for the statistics dictionary.
export const places=[
  place('clock','钟楼',82,93,180,'同怀堂落成于 1936 年。走到草坪一侧，找找门楼上的「经济学馆」四个字。'),
  place('gate','之江正门',-23,211,-23,'路侧的石牌保留了「之江学院」的旧题字。沿坡道右行，拾级穿过钟楼，就是中心草坪。'),
  place('main','慎思堂',82,66,0,'主楼旧称总讲堂。站在四根白柱之间回望，钟楼正好落在草坪中轴线上。'),
  place('science','科学馆',-16,126,0,'四号楼旧称裘德生科学馆。看过圆形楼号牌，绕到左侧门，进光华法学院图书馆外文馆找印版。'),
  place('east','东斋',101,91,63,'一号楼又名甘卜堂，最初是学生宿舍。绕到楼后，沿林间的路去看情人桥。'),
  place('chapel','小礼堂',120,-9,18,'都克堂又名育英堂。石墙、青瓦和一旁的方塔，和周围的红砖楼很不一样。'),
  place('library','之江图书馆',188,14,0,'校友募建的图书馆于 1932 年落成。高窗下挑出一座小阳台。这里是光华法学院图书馆中文馆。'),
  place('bridge','情人桥',291,55,90,'扶着木色栏杆往前看，树梢间露出的是六和塔。走到桥中央，朝两侧看看谷底的水面。'),
  place('villa','上红房',-12,-77,0,'上红房又称北太平洋楼。留意砖拱、外廊和两侧凸窗。'),
  place('north','北斋',252,-23,-42,'沿着图书馆后方的小路继续上山。越过山坳，另一条路会带你回到桥东。'),
  place('court','风雨操场',court.x,court.z,90-pitch.yaw*180/Math.PI,'临江一侧是三片篮球场。靠近任一球篮按互动键，可以挑战定点投篮。'),
  place('dorm','学生宿舍',-258,108,-49,'生活区依山势展开。沿路向下是食堂，再往前就是田径场。'),
  place('dining','之江食堂',-390,139,16,'食堂临近田径场和后门。沿着十六号楼旁的小路，可以找到李作权学生活动中心。'),
  place('track','田径场',-480,171,-21,'跟跑步的同学一起跑一圈。出弯道往东走，经过后门和食堂，就能沿山路回到主楼。'),
  place('back','后门',-412,214,10,'西侧的校门靠近生活区。进门后往左走是田径场，右手边是食堂。'),
  place('river','望江台',158,153,157,'看看远处的双层桥。钱塘江大桥上层走汽车，下层通火车，正桥共有十六孔。在望江台的操控桌前可以驾驶模型艇。'),
  place('west','西斋',66,88,-80,'二号楼又名惠德堂。早年住在西斋的学生穿过草坪，就能到对面的东斋。'),
  place('zeng','曾宪梓教学楼',-31,178,0,'教学楼于 2002 年落成。抬头看二层的拱廊，从院前向东走，就能找到通往钟楼的长阶。'),
  place('gym','健身房',-162,47,10,'从健身房前沿着山路走向东南，穿过林荫便是风雨操场。'),
  place('market','之江生活超市',-343,108,9,'李作权学生活动中心的一楼有超市。下到负一层，找一找邮递服务站的蓝色架号。'),
  place('visitor','访客中心',26,135,0,'科学馆与钟楼之间有一处访客中心。到负一层看看之江文创店，挑一张画片。'),
  place('lower','下红房',-54,-52,25,'下红房旧称帕斯顿楼。沿外廊看一圈，比较这里的直柱和上红房的连续砖拱。'),
  place('grey','灰房',33,-43,-20,'灰房旧称康沃斯楼。看两端的拱廊和中间的直柱，留意灰墙上的绿框。'),
  place('white','白房',-94,-63,-16,'白房又名卡特楼。墙面是清水青砖，门前一对柱子托着小小的双坡门廊。'),
  place('green','绿房',-194,54,18,'绿房又称维勒邦格楼。一层砌青灰砖，二层换成横向绿色木板，门窗也漆成了绿色。'),
  place('seminar','五号楼',209,55,0,'成排的红窗之间是五号楼入口。楼里有学术共享空间。带着四号楼配好的图版，来这里印一张之江藏书票。'),
  place('gallery','月轮桥廊',120,136,90,'沿三角形钢架穿过桥廊，出廊右转就是望江台。桥廊和模型艇活动为游戏创作。')
]
export const byId=(id:string)=>places.find(p=>p.id===id)!
export const times=['晴昼','黄昏','夜间']

export type Building=Rect & {name:string,levels:number,room?:string}
const block=(name:string,x:number,z:number,w:number,d:number,levels=3,room?:string):Building=>
  ({name,x,z,w,d,levels,room})
export const buildings=[
  block('慎思堂',82,32,43,15,3,'main'),
  block('图书馆',188,-20,38,20,2,'library'),
  block('都克堂',125,-44,18,29,1,'chapel'),
  block('西斋',32,84,21,45),block('东斋',136,77,19,48),
  block('科学馆',-16,92,23,31,3,'science'),block('十五号楼',218,112,46,15),
  block('三号楼',183,57,22,26),block('五号楼',209,30,27,14,2,'seminar'),
  block('曾宪梓教学楼',-31,151,34,16,2),block('学生服务部',-6,25,22,11,1),
  block('北斋',236,-57,17,33),block('上红房',-12,-101,21,13,2),
  block('下红房',-45,-78,22,14,2),block('灰房',26,-69,20,14,2),
  block('白房',-100,-91,30,13,2),block('校医院',-19,-4,31,17),
  block('七号楼',-112,15,33,13),block('八号楼',-150,-34,26,14),
  block('绿房',-187,26,22,12,2),block('十号楼',-207,58,21,14,4),
  block('九号楼',-234,89,18,11,2),block('健身房',-158,17,28,17,2),
  block('体育教研室',-40,88,11,18,2),block('体育馆',-105,60,28,16,2),
  block('学生活动中心',-340,84,28,16,3,'market'),block('洗衣房',-314,83,12,12,1),
  block('十一号楼',-274,83,30,14,5),block('十二号楼',-297,108,30,14,5),
  block('十三号楼',-316,134,31,14,5),block('之江食堂',-383,106,30,19,2,'dining'),
  block('十六号楼',-357,139,22,15,3),block('访客中心',26,113.5,15,9,2,'visitor'),
  block('安保办',-35,113,10,7,1),block('邮政代办点',-7,202,9,5,1),
  block('教师公寓',381,89,44,15,4),block('附小宿舍',388,123,44,15),
  block('门卫',-39,200,8,6,1),block('门卫',-401,205,7,5,1)
]
export const rooms=buildings.filter(b=>b.room)
// Keep pedestrians on continuous stretches of walkable ground.
export const walkers=[
  [[52,47],[52,109]],[[112,102],[112,48]],[[115,116],[152,116]],
  [[155,40],[176,16]],[[282,55],[350,55]],[[-411,193],[-356,175]],
  [[65,157],[-14,195]],[[-291,161],[-235,144]],[[-50,65],[-28,69]],
  [[73,6],[96,-11]],[[165,2],[200,2]]
].map(([[x,z],[u,v]])=>({a:{x,z},b:{x:u,z:v}}))
export const lowerStorey=4.1
export const serviceFloors:Record<string,[string,string]>={
  market:['之江生活超市','邮递服务站'],visitor:['访客大厅','之江文创店']
}
export const collection:Record<string,string>={library:'中文馆',science:'外文馆',seminar:'学术共享空间'}
// Room coordinates run right and outwards as seen on entering. No. 4
// has a side door. Its sightline, shelves and collision axes turn together.
export const entryYaw=(b:Building)=>b.room==='science'?Math.PI/2:0
export const roomDepth=(b:Building)=>b.room==='science'?b.w:b.d
export const roomPoint=(b:Building,u:number,v:number)=>
  b.room==='science'?{x:b.x-v,z:b.z+u}:{x:b.x+u,z:b.z+v}
export const door=(b:Building)=>roomPoint(b,0,roomDepth(b)/2)
// Fast travel stops are photographic viewpoints. Building navigation needs
// the playable approach outside each door, including the library stairs.
export type Destination=Point & {name?:string,cycleEnd?:Point & {name:string}}
export function entrance(id:string):Destination{
  const b=rooms.find(r=>r.room===id)!
  const cycleEnd=id==='library'?{x:b.x,z:2,name:'图书馆台阶 · 下车'}:undefined
  return {...roomPoint(b,0,roomDepth(b)/2+2.9),name:b.name+'入口',cycleEnd}
}
export const clock={x:82,z:127,w:55,d:12}
export const clockDial={height:21.38,offset:2.915,radius:1.435,roof:26.57}
export const clockPlaque={height:12.84,h:3.73,offset:.209}
// Keep the width of the open leaves common to the mesh, the camera, the
// route planner and any personal pins saved in the old six-metre opening.
export const portal={half:2,spring:3.45,rise:.66,clearance:3.15}
export const clockWalls=[-1,1].map(s=>({
  x:clock.x+s*(clock.w/2+portal.half)/2,z:clock.z,w:clock.w/2-portal.half,d:clock.d,height:6
}))
export const lawnBed={x:82,z:83,r:2.8,path:4.5}
export const clockTree={x:77.45,z:109.6,w:.62,d:.62,height:5.7}
export const lawnSign={x:72,z:109.6,w:.17,d:.17,height:2.49}
// The swept segment and flight broad phases use rectangles. Three nested
// bands keep the round kerb clear at the four diagonal joins of the path.
export const lawnKerb=[.44,.78,1].map((scale,i,all)=>({
  x:lawnBed.x,z:lawnBed.z,w:2*lawnBed.r*scale,d:2*lawnBed.r*all[all.length-1-i],height:.71
}))
export const bridge={x:316,z:55,w:68,d:4.4}
export const stairs={x:82,z:155,w:10,d:36,steps:72}
export const track={x:-484,z:137,w:107,d:61}
export const terrace={x:158,z:154,w:16,d:10}
export const gallery={x:137,z:136,w:24,d:4.2}
export const galleryRails=[-1,1].map(side=>({x:gallery.x,z:gallery.z+side*gallery.d/2,w:gallery.w+.24,d:.34}))
export const consoleDesk={x:161.3,z:156.5,w:2.14,d:1.04}
export const nearConsole=(p:Point)=>inBox(terrace,p.x,p.z)&&dist(p,consoleDesk)<5.7
export const librarySteps={x:188,z:-5,w:10,d:9,steps:18}
export const roads=data.roads.map(r=>r.points)
export const walks=[
  [[82,176],[82,137],[82,lawnBed.z+lawnBed.path]],[[82,lawnBed.z-lawnBed.path],[82,44]],
  [[52,83],[lawnBed.x-lawnBed.path,83]],[[lawnBed.x+lawnBed.path,83],[112,83]],
  Array.from({length:25},(_,i)=>[lawnBed.x+lawnBed.path*Math.cos(i*Math.PI/12),lawnBed.z+lawnBed.path*Math.sin(i*Math.PI/12)]),
  [[52,52],[112,52]],[[52,39],[52,76]],[[112,39],[112,77]],
  [[52,83],[45.65,83]],[[112,78],[123.35,78]],[[188,10],[188,-9]],
  [[125,-11],[125,-28]],[[276,55],[355,55]],[[125,-17],[168,-33]],
  [[-51,65],[-49,73],[-50,105],[-58,121]],[[-12,-77],[-12,-93]],[[-12,-77],[22,-112]],
  [[-391,195],[-397,139],[-383,139],[-383,117]],[[158,149],[158,158]],
  [[-16,129],[-16,110],[-28.97,110],[-28.97,92]],[[-31,181],[-31,156.9]],[[-159,43],[-158,27]],
  [[-340,93],[-340,108],[-348,115],[-357,128],[-374,123],[-383,123]],
  [[-280,106],[-281,96],[-312,95],[-340,100]],
  [[-158,43],[-109,44],[-87,52],[-87,67],[-68,74]],
  [[160,74],[183,77],[183,71]],[[189,87],[198,62],[209,39.85]],
  [[26,119],[26,135],[25,164.3]],[[-35,117],[-35,126]],
  [[-54,-52],[-45,-52],[-45,-68]],[[22,-14],[33,-43],[26,-48],[26,-59]],
  [[-75,-47],[-94,-63],[-100,-67],[-100,-81]],[[-197,104],[-191,77],[-194,54],[-187,51],[-187,35]],
  [[-187,51],[-183,47],[-159,43]],[[-45,-52],[-19,-61],[-12,-77],[4,-64],[26,-48]]
]
export const boundary=data.boundary.points
export const riverside=data.riverside.points
export function roadside(x:number){
  const idx=riverside.findIndex(([u])=>u>x)
  const i=idx<0?riverside.length-1:Math.max(1,idx)
  const [a,b]=riverside[i-1],[c,d]=riverside[i]
  return {z:b+(d-b)*(x-a)/(c-a),yaw:Math.atan2(b-d,c-a)}
}
export const riverBank=239
export function inside(x:number,z:number,polygon:number[][]){
  let yes=false
  for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){
    const [a,b]=polygon[j],[c,d]=polygon[i]
    if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)yes=!yes
  }
  return yes
}
export function inBox(b:Rect,x:number,z:number,r=0){
  return Math.abs(x-b.x)<b.w/2+r&&Math.abs(z-b.z)<b.d/2+r
}

const slope=(a:number,b:number,x:number)=>clamp((x-a)/(b-a),0,1)
export const lake=(x:number,z:number)=>Math.hypot((x-316)/28,(z-55)/48)
// Flat building pads and a continuous slope under the 72 visible treads.
// The ravine is cut into the terrain only. The bridge has its own deck.
function mountainside(x:number,z:number){
  const ridgePath=slope(-28,-82,z)
  const high=5*slope(-355,-200,x)+11*slope(-4-39*ridgePath,18.45+43.55*ridgePath,x)
  // The lower sports pitch is a level terrace with blended earth banks.
  const pitchBank=slope(-230,-158,x)*slope(-20,-70,x)
  const uphill=high*slope(173+35*pitchBank,137+36*pitchBank,z)
  const west=slope(20,-70,x)
  const upper=9*slope(14-7*west,-9-16*west,z)+6*slope(-58,-112,z)
  const ridge=(30+18*Math.sin(x*.019)+15*Math.cos(x*.035))*slope(-122,-191,z)+43*slope(-135,-248,z)
  const hollow=10*slope(1.2,.88,lake(x,z))
  // Blend both wings into the hill. The paving and the camera share this
  // level surface right up to the edge of the lookout.
  const base=uphill+upper+ridge-hollow
  if(z>137&&z<141&&x>122&&x<152){
    const pad=slope(15,12,Math.abs(x-gallery.x))*slope(141,138.3,z)
    return base+(16-base)*pad
  }
  if(x<141||x>175||z<140||z>174)return base
  const width=slope(17,9,Math.abs(x-terrace.x))
  const depth=slope(140,148,z)*slope(174,160,z)
  return base+(10.66-base)*width*depth
}
// Level each hillside building and its doorway, feathering the edge into
// the surrounding slope. Index pads by x so this stays cheap for the terrain
// mesh, camera, traffic and moving leaf particles.
const pads=new Map<number,Array<Building & {level:number}>>()
for(const b of buildings){
  const pad={...b,level:mountainside(b.x,b.z)}
  if([-1,1].every(u=>[-1,1].every(v=>
    mountainside(b.x+u*b.w/2,b.z+v*b.d/2)===pad.level)))continue
  for(let i=Math.floor((b.x-b.w/2-13)/16);i<=Math.floor((b.x+b.w/2+13)/16);i++){
    if(!pads.has(i))pads.set(i,[])
    pads.get(i)!.push(pad)
  }
}
export function terrain(x:number,z:number){
  let y=mountainside(x,z)
  for(const b of pads.get(Math.floor(x/16))??[]){
    const gap=Math.max(Math.abs(x-b.x)-b.w/2,Math.abs(z-b.z)-b.d/2)
    if(gap<=2.5)return b.level
    if(gap<12){
      const weight=slope(12,2.5,gap)
      y+=(b.level-y)*weight*weight*(3-2*weight)
    }
  }
  return y
}
export function ground(x:number,z:number){
  if(inBox(bridge,x,z))return 16.1
  if(inBox(librarySteps,x,z))return 16+(14.5+Math.ceil((-z-.5)*2)/2)*9/23
  if(inBox(stairs,x,z))return Math.ceil((173-z)*2)*16/stairs.steps
  return terrain(x,z)
}
// Main hall sentinels and the low stone figures on the lawn are separate.
export const sentinels=[-1,1].map(side=>({x:82+side*5.5,z:45.3,w:1.16,d:1.38,side}))
export const lawnFigures=[-1,1].map(side=>({x:82+side*7.2,z:66,w:1.12,d:1.85,side}))
export const gates=[{x:-23,z:202},{x:-412,z:205}]
// The central bays of the two former dormitories face one another across
// the lawn. The long facade is recessed behind the masonry at the entrance.
export const projectingBays=buildings.filter(b=>b.name==='东斋'||b.name==='西斋').flatMap(b=>{
  const sign=b.name==='东斋'?-1:1
  return [{x:b.x+sign*(b.w/2+.47),z:b.z,w:.94,d:13.6},
    {x:b.x+sign*(b.w/2+1.42),z:b.z,w:.96,d:4.85}]
})
// Two forward wings and a set-back link leave the centre of the forecourt
// open. The same three pieces define the roofline and the walkable edge.
export function zengWings(b:Building){
  const span=b.w/3
  return [-1,0,1].map(side=>{
    const cut=side?0:3.6
    return {...b,x:b.x+side*span,z:b.z-cut/2,w:span,d:b.d-cut}
  })
}
export const walls=buildings.flatMap(b=>b.name==='曾宪梓教学楼'?zengWings(b):[b])
const chapelTower={x:138,z:-36,w:8,d:9}
export const solids:Rect[]=[
  ...projectingBays,
  {x:-19,z:5.64,w:6,d:2.28},{x:209,z:37.86,w:4.78,d:1.74},
  ...walls,...sentinels,...lawnFigures,
  ...[-1,1].map(s=>({x:-383+s*4.96,z:116.54,w:1.65,d:.53})),
  chapelTower,
  ...clockWalls,
  ...gates.flatMap(g=>[-1,1].map(s=>({x:g.x+s*7,z:g.z,w:1.8,d:2}))),
  ...[-1,1].map(s=>({x:-23+s*7,z:208,w:1.2,d:12})),
  ...[-1,1].map(s=>({x:-23+s*5.7,z:201,w:2.25,d:.62})),
  ...[-1,1].map(s=>({x:82+s*5.3,z:155,w:.55,d:36})),
  ...[-1,1].map(s=>({x:188+s*5.26,z:-5,w:.5,d:9})),
  ...[-1,1].map(s=>({x:316,z:55+s*2.12,w:68,d:.2})),
  {x:terrace.x,z:terrace.z+terrace.d/2,w:terrace.w+.45,d:.43},
  ...[-1,1].map(s=>({x:terrace.x+s*terrace.w/2,z:157,w:.43,d:4})),
  ...lawnKerb,clockTree,lawnSign,
  ...hoops.map(p=>({...p,w:.4,d:.4})),...floods.map(p=>({...p,w:.32,d:.32}))
]
for(const b of buildings){
  if(b.name==='白房'||b.name==='绿房'){
    const bay=b.name==='白房'?2.26:1.69
    for(const s of [-1,1])solids.push({x:b.x+s*bay,z:b.z+b.d/2+1.94,w:.47,d:.47})
    continue
  }
  if(!['上红房','下红房','灰房'].includes(b.name))continue
  for(const s of [-1,1]){
    for(const u of [2,6])solids.push({x:b.x+s*u*b.w*.055,z:b.z+b.d/2+2.16,w:.8,d:.76})
    if(b.name!=='灰房')solids.push({x:b.x+s*(b.w*.5-.88),z:b.z+b.d/2+.59,w:2.41,d:1.38})
  }
}
for(const s of [-1,1])for(const gap of [2,5.5])solids.push({x:82+s*gap,z:42,w:.8,d:.8})
for(const s of [-1,1])for(const t of [-1,1])
  solids.push({x:track.x+s*29.4,z:track.z+t*3.66,w:.18,d:.18})
for(const {u,v} of nets)for(let k=-11;k<=11;k++)
  solids.push({...onField(u,v+k*.5),w:.38,d:.38})

export function pathGap(x:number,z:number,lines=roads){
  let min=Infinity
  for(const line of lines)for(let i=1;i<line.length;i++){
    const [a,b]=line[i-1],[c,d]=line[i]
    const u=c-a,v=d-b,t=clamp(((x-a)*u+(z-b)*v)/(u*u+v*v||1),0,1)
    min=Math.min(min,(x-a-u*t)**2+(z-b-v*t)**2)
  }
  return Math.sqrt(min)
}
export function random(seed:number){
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
}
export const rentals=[
  {x:-20,z:208},{x:85,z:94},{x:86,z:63},{x:184,z:9},{x:278,z:59},
  {x:-52,z:70},{x:-402,z:140},{x:-412,z:195},{x:-253,z:109},{x:163,z:148}
]
export const race=[
  [-23,204],[-23,199],[1,187],[36,171],[65,157],[68,147],[52,134],[52,115],
  [52,92],[52,76],[52,53],[52,35],[72,6],[95,-11],[126,-11],[162,2],[188,2]
].map(([x,z])=>({x,z}))

// Trunks, lanterns and street furniture use the same footprints in the renderer and simulator.
const rand=random(321)
export const trees: (Point & {size:number})[]=[]
export const lamps:Point[]=[]
export const benches:Point[]=[]
const furnishings:Rect[]=[]
function free(x:number,z:number,r:number){
  return lake(x,z)>1.12&&inside(x,z,boundary)&&
    !solids.some(b=>inBox(b,x,z,r))&&!furnishings.some(b=>inBox(b,x,z,r+1))&&
    ![...places,...rentals,...race].some(p=>dist(p,{x,z})<r+2)&&
    !inside(x,z,data.pitch.points)&&!inBox(track,x,z,r)&&pathGap(x,z,walks)>2+r
}
for(const line of roads){
  for(let i=1;i<line.length;i++){
    const [a,b]=line[i-1],[c,d]=line[i],len=Math.hypot(c-a,d-b)
    for(let j=7;j<len;j+=25){
      const x=a+((c-a)*j-(d-b)*5)/len,z=b+((d-b)*j+(c-a)*5)/len
      if(free(x,z,.6)&&pathGap(x,z)>4&&!(Math.abs(x-82)<9&&z<70)){
        lamps.push({x,z});furnishings.push({x,z,w:.28,d:.28})
      }
    }
  }
}
for(const x of [59,105])for(const z of [59,72,93,106]){
  benches.push({x,z});furnishings.push({x,z,w:2.3,d:.65})
}
for(const x of [62,102])for(const z of [62,75,93,104,119]){
  trees.push({x,z,size:1.25});furnishings.push({x,z,w:.75,d:.75})
}
for(let i=0;i<4400;i++){
  const x=rand()*1040-566,z=rand()*370-157
  if((Math.abs(x+16)<10&&z>108&&z<127)||(x>48&&x<116&&z>31&&z<178)||(Math.abs(x-158)<17&&z>156)||inBox({x:188,z:0,w:33,d:27},x,z)||
    !free(x,z,2.2)||pathGap(x,z)<5)continue
  trees.push({x,z,size:.64+rand()*.78});furnishings.push({x,z,w:.56,d:.56})
}
// Add two new stops after seeding the woods, so upgrading two trees
// doesn't reshuffle the other trunks, benches or clearances on old saves.
const trunks=grove.map(t=>({x:t.x,z:t.z,w:t.width,d:t.width}))
for(const t of grove){
  const i=trees.findIndex(p=>dist(p,t)<.01)
  if(i>=0){
    const {x,z}=trees.splice(i,1)[0]
    const j=furnishings.findIndex(b=>b.x===x&&b.z===z)
    if(j>=0)furnishings.splice(j,1)
  }
  const {x,z}=t.stop
  places.push({id:t.id,name:t.name,x,z,view:Math.atan2(t.x-x,z-t.z),note:t.note})
}
// The gallery crosses the existing clearing. Keep the original seeded
// tree positions elsewhere on the hill when adding this new footpath.
walks.push([[116,gallery.z],[159,gallery.z]],[[-35,126],[-36,137],[-29,137]])
// The three temporary stands use existing clearings. Register them after
// tree placement so they do not change the seeded woods or stop numbers.
for(const s of staff){
  places.push({id:s.id,name:s.name,...deskStop(s),view:s.face>0?0:Math.PI,note:s.note})
}
walks.push([[82,99.06],[91.5,99.06]],[[125,-23.36],[120,-23.36]],[[178.7,2],[178.7,-5.77]])
solids.push(...furnishings,...galleryRails,consoleDesk,...trunks,...staff)

// Spatial bins keep collision cost independent of the number of forest trees.
const bins=new Map<number,Rect[]>()
const key=(x:number,z:number)=>Math.floor(x/16)+128*Math.floor(z/16)
for(const b of solids){
  for(let i=Math.floor((b.x-b.w/2-2)/16);i<=Math.floor((b.x+b.w/2+2)/16);i++)
    for(let j=Math.floor((b.z-b.d/2-2)/16);j<=Math.floor((b.z+b.d/2+2)/16);j++){
      const k=i+128*j
      if(!bins.has(k))bins.set(k,[])
      bins.get(k)!.push(b)
    }
}
// Only opaque, tall obstacles draw the follow camera toward the player.
// Benches, low rails and the far side of the bridge should not cause a jump.
const tall=new Set<Rect>([...walls,...projectingBays,...clockWalls,clockTree,chapelTower,...galleryRails,...trunks,...staff,
  ...furnishings.filter(b=>b.w<=.75&&b.w>.35)])
export function obstructsCamera(x:number,z:number){
  return !!bins.get(key(x,z))?.some(b=>tall.has(b)&&inBox(b,x,z,.31))
}
export function passable(x:number,z:number,r=.37,bike=false){
  if(!inside(x,z,boundary)&&!gates.some(g=>dist(g,{x,z})<17))return false
  if(lake(x,z)<1.13+r/28&&!inBox(bridge,x,z,-r))return false
  if(bike&&(inBox(stairs,x,z,r)||inBox(librarySteps,x,z,r)))return false
  return !bins.get(key(x,z))?.some(b=>inBox(b,x,z,r))
}

// Test the whole swept segment, including a grazing corner that can fall
// between two samples. Split long joins at two metres so the midpoint bin
// (expanded by two metres) contains all candidate obstacles for each part.
function intersects(a:Point,b:Point,box:Rect,r:number){
  const dx=b.x-a.x,dz=b.z-a.z
  const w=box.w*.5+r,d=box.d*.5+r
  let lo=0,hi=1
  if(dx===0){
    if(Math.abs(a.x-box.x)>=w)return false
  }else{
    const l=(box.x-w-a.x)/dx,h=(box.x+w-a.x)/dx
    lo=Math.max(lo,Math.min(l,h));hi=Math.min(hi,Math.max(l,h))
    if(hi<=lo)return false
  }
  if(dz===0)return Math.abs(a.z-box.z)<d
  const l=(box.z-d-a.z)/dz,h=(box.z+d-a.z)/dz
  return Math.max(lo,Math.min(l,h))<Math.min(hi,Math.max(l,h))
}
export function corridor(a:Point,b:Point,bike:boolean){
  const r=bike?.57:.37
  if(bike&&(intersects(a,b,stairs,r)||intersects(a,b,librarySteps,r)))return false
  const parts=Math.max(1,Math.ceil(dist(a,b)/2))
  for(let i=0;i<parts;i++){
    const t=(i+.5)/parts
    const nearby=bins.get(key(a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t))
    if(nearby)for(const rect of nearby)if(intersects(a,b,rect,r))return false
  }
  return true
}
