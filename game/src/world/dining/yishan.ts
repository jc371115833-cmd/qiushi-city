import {abs,cos,sin,PI,clamp,type V2,type V3,type Point} from '../../math'
import type {Campus} from '../campus'
import {padY} from '../grades'

// The south entrance of the third canteen. In the renovation drawings
// the central axis is column 8 and the dining room spans 14 bays.
// u goes east along the entrance façade, d goes north into the building.
export const YISHAN=196957135
export const centre={x:502.1,z:-177.471},axis=PI*.5-.007043
export const yBase=padY(centre.x,centre.z),half=28,depth=42.51
const c=cos(axis),s=sin(axis)
export const yPoint=(u:number,d:number):Point=>[centre.x+u*c+d*s,centre.z+u*s-d*c]
export const yPos=(u:number,d:number)=>{const [x,z]=yPoint(u,d);return {x,z}}
export const yBlock=(a:number,b:number,d:number,e:number):Point[]=>[yPoint(a,d),yPoint(a,e),yPoint(b,e),yPoint(b,d)]
export function yLocal(p:V2){
  const x=p.x-centre.x,z=p.z-centre.z
  return {u:x*c+z*s,d:x*s-z*c}
}
export const yVisit={name:'怡膳堂',zone:'三食堂 · 门外双梯通二楼',...yPos(-.707,-16.31),yaw:axis+.038}
// The forecourt is one continuous surface. Keep the two paths crossing
// under the pergola in the walking graph, including the diagonal link.
function verge(sign:number){
  const pts=[yPoint(16.8*sign,-8.813)]
  for(let i=0;i<=8;i++){
    const a=PI*i/16
    pts.push(yPoint(sign*(7.99-4.155*sin(a)),-12.968+4.155*cos(a)))
  }
  pts.push(yPoint(4.93*sign,-25.16))
  return pts
}
export const yVerges=[verge(-1),verge(1)]
export const yApron=[
  yPoint(-16.8,.29),...yVerges[0],yPoint(-5.219,-30.942),yPoint(5.43,-30.942),
  ...yVerges[1].slice().reverse(),yPoint(16.8,.29),
]
export const yApproach:Point[]=[yPoint(-1.63,-28.31),yPoint(-.707,-16.31),yPoint(0,-6.42),yPoint(0,-.34)]
export const yDeck=4.86,top=10.713,peak=13.34,floor=.074
export const doorHalf=1.399,stairCount=15
export const front={start:8.167,end:13.148,outer:15.831,mid:-2.724,back:-.23,edge:-5.341,low:.048}
export const inner={start:22.951,end:27.839,outer:29.688,mid:25.971,edge:24.227,back:27.72}
export const outsideLanes=[(front.mid+front.back)/2,(front.mid+front.edge)/2]
export const insideLanes=[(inner.mid+inner.edge)/2,(inner.mid+inner.back)/2]
export const yStairPhoto={...yPos(0,-4.998),y:4.836}
export const yTrees=[
  {...yPos(-5.472,-6.842),r:.359,eastFork:false},
  {...yPos(5.472,-6.842),r:.43,eastFork:true},
]
// Tree species and groupings follow the renovation photographs. The
// planting distances are estimates, leaving both walkways unobstructed.
export const yGrove=[
  [-26.391,-11.655,1.034,2],[-23.706,-16.436,1.145,2],[-21.28,-12.042,.965,2],
  [-24.911,-21.126,.935,2],[-19.627,-22.968,1.231,2],[-16.372,-18.687,1.127,2],
  [-15.839,-10.527,.631,3],[-16.937,-14.519,.442,1],[-11.936,-16.472,.802,0],
  [-8.779,-19.986,.493,3],[-7.357,-22.259,.48,1],
  [10.951,-12.432,.436,3],[13.378,-10.823,.417,3],[16.347,-11.466,.704,1],
  [22.614,-10.993,.918,2],[24.816,-14.829,.962,2],[16.852,-17.713,.896,2],
  [13.473,-16.883,.778,0],[9.111,-20.016,.496,1],[22.337,-21.521,.72,1],
].map(([u,d,scale,kind])=>({
  ...yPos(u,d),rot:u*1.935+d*.571,r:scale*(kind===2?.262:kind===3?.224:.324),scale,kind
}))

// The three bikes face the street so the front wheel rolls away from
// the covered flight. Maintain gaps at the ends of the steps and screens.
export const yBikes=[
  {...yPos(9.158,-6.649),kind:'bike',paint:'#405560',yaw:axis-PI+.173},
  {...yPos(11.742,-6.548),kind:'scooter',paint:'#b44337',yaw:axis-PI-.116},
  {...yPos(13.356,-6.612),kind:'scooter',paint:'#a1d1d6',yaw:axis-PI+.097},
] as const

export const yHeights=(exterior:boolean)=>{
  const lo=exterior?front.low:0
  return {lo,mid:(lo+yDeck)/2,rise:(yDeck-lo)/(stairCount*2)}
}
export function insideYishan(p:V3,pad=0,porch=true){
  if(p.x<495-pad||p.x>546+pad||p.z< -207-pad||p.z> -148+pad||p.y>=yBase+top+pad)return false
  const {u,d}=yLocal(p)
  return d>=-pad&&d<depth+pad&&abs(u)<half+pad||porch&&d>=front.edge-pad&&d<0&&abs(u)<front.outer+pad&&p.y<yBase+8.24+pad
}
// The two lanes of each return stair share a landing. Both the tread
// meshes and this continuous foot support use the same half-flight run.
// On the upward return count the last tread from its leading edge.
// A 32 cm body otherwise meets the landing lip before its centre arrives.
const returning=(t:number)=>2-clamp((t*stairCount-.66)/(stairCount-.66))
export function yStairs(x:number,z:number,worldY=Infinity){
  if(x<496||x>534||z< -206||z> -149)return 0
  const p=yLocal({x,z}),u=abs(p.u),d=p.d
  let level=0
  if(d<0&&d>=front.edge&&d<=front.back&&u>=front.start&&u<=front.outer){
    const t=clamp((u-front.start)/(front.end-front.start))
    level=front.low+(yDeck-front.low)*.5*(d>front.mid?t:returning(t))
    // A second, walkable surface exists below the return flight. Never
    // snap a player entering the covered bike bay up onto the stairs.
    if(d<=front.mid&&worldY<yBase+level-.661)return 0
  }else if(d>=inner.start&&d<=inner.outer&&u>inner.edge&&u<inner.back){
    const t=clamp((d-inner.start)/(inner.end-inner.start))
    level=yDeck*.5*(u<inner.mid?t:returning(t))
  }
  return level?level+yBase-padY(x,z):0
}

export type MealSet={u:number,d:number,upper:boolean,across:boolean,style:'blue'|'oak'|'round'|'pair'}
export const seats:MealSet[]=[]
function rows(upper:boolean,us:number[],ds:number[],style:MealSet['style'],across=false){
  for(const u of us)for(const d of ds)seats.push({u,d,upper,style,across})
}
// Use the arrangement on the floor plans with larger gaps where the
// player needs to pass through with a trailing camera.
const groundRows=[-11.25,-8.99,-6.73,-4.47,4.47,6.73,8.99,11.25,13.51,15.77,18.03,20.29]
rows(false,groundRows,[5.713,8.615,10.432,11.902,13.763],'oak',true)
rows(false,groundRows,[16.675,19.194],'blue',true)
rows(false,[0],[5.71,8.534,11.166,13.861,16.677,19.194],'oak')
export const lightFrames=[-12.38,-7.86,-3.34,3.34,7.86,12.38,16.9,21.42]
export const lightRows=[7.175,15.215]
rows(false,[-26.98,-24.55,-22.12,-19.69,-17.26],[8.53,11.04,13.55],'blue')
rows(false,[-14.03,-11.77,-9.51,10.216,12.476,14.736,16.996,19.256,21.516],[1.85],'pair')
rows(false,[24.468,26.506],[5.149,7.81,10.47,13.13],'blue')
rows(true,[-25.46,-22.104],[6.17,9.32,12.47,15.62],'round')
rows(true,[-9.892,-7.566,-4.38,-2.02,2.02,4.38,7.583,9.923,12.263,14.603],
  [5.524,6.994,9.518,10.988,13.512,14.982,17.506,18.976],'oak',true)
rows(true,[-19.12,-16.813,-14.506,-12.199,19.337,21.635,23.933,26.231],
  [5.895,8.193,11.47,13.768,17.09,19.388],'oak')
rows(true,[-26.3,-24.111,-21.922,-19.733,-17.544,-15.355,-13.166,-10.977,
  10.977,13.166,15.355,17.544,19.733,21.922,24.111,26.3],[1.677],'pair',true)
// The two back corners have public seating. The aisles switch sides
// between floors. Each continues alongside the inner stairwell.
export const rearWest=-19.923,rearEast=16.183
export const rearWall=depth-.312,cornerPost=36.982
rows(false,[-26.556,-24.369,-22.182],[34.087,36.716,40.83],'pair',true)
rows(false,[-26.556,-24.369,-22.182],[38.194],'oak',true)
rows(true,[21.171,23.777,26.383],[31.374,33.503,38.992,41.092],'oak')
rows(true,[21.635,25.852],[36.169],'pair',true)
export const mealFootprint=(style:MealSet['style'])=>style==='round'?[1.166,1.166]:style==='pair'?[.491,.92]:[.79,.927]
export function mealSize(t:MealSet){
  const [w,l]=mealFootprint(t.style)
  return t.across?[l,w]:[w,l]
}
export const counters=[{left:-15.52,right:15.52,d:24.94},{left:-11.52,right:11.52,d:24.938}]
// Floor uses follow the logistics guide. Window order and the four
// queue bays are a playable arrangement, not a measured stall survey.
export const yStalls=[
  {u:-10,name:'小火锅',note:'一人一锅，正好能等到年糕变软。'},
  {u:-6,name:'风味小吃',note:'刚出锅的小吃还有点烫，慢慢吃。'},
  {u:-2,name:'特色刀削面',note:'面宽窄不一，碗底还卧着一颗蛋。'},
  {u:2,name:'轻食沙拉',note:'这碗菜的配色比今天的实验结果漂亮。'},
  {u:6,name:'地方风味',note:'再添一勺辣子，今天的困意就没了。'},
  {u:10,name:'面食',note:'汤喝到见底，刚好够爬回寝室。'},
  {u:-6,name:'玫瑰简餐',note:'选了热菜和米饭，窗边刚好有空位。',upper:true},
  {u:-2,name:'怡家馆',note:'一荤一素，吃出了家常味。',upper:true},
  {u:2,name:'怡家馆',note:'小碗饭一上桌，等的同学也到了。',upper:true},
  {u:6,name:'小乐惠',note:'川味很下饭。再去添半碗吧。',upper:true}
]
export const queueBays=[-6,-2,2,6]
export function yOrder(p:V3){
  if(!insideYishan(p,0,false))return -1
  const {u,d}=yLocal(p)
  if(d<21.117||d>24.463)return -1
  return yStalls.findIndex(t=>abs(u-t.u)<1.782&&abs(p.y-yBase-(t.upper?yDeck:0))<.267)
}
export const yColumn=[-24,-20,-16,-12,-8,-4,0,4,8,12,16,20]
export function yWalls(w:Campus){
  const solid=(l:number,r:number,a:number,b:number,h:number,tag:string,low=-1,limit=0)=>
    w.solid(yBlock(l,r,a,b),h,tag,low,limit,yBase)
  const {start,end,edge,mid,outer,back}=front
  const slab=(l:number,r:number,a:number,b:number)=>solid(l,r,a,b,yDeck,'怡膳堂楼板',yDeck-.327)
  solid(-half,half,0,depth,top,'怡膳堂屋面',top-.32)
  for(let j=-3;j<3;j++){
    const h=peak-(Math.abs(j+.5)-.5)*.851
    solid(-half,half,11.438+j*1.809,11.438+(j+1)*1.809,h,'怡膳堂屋脊',top-.43)
  }
  solid(rearWest,half,inner.outer,depth,yDeck,'一层后厨')
  solid(-half,rearEast,inner.outer,depth,top,'二层后厨',yDeck)
  solid(-half,rearWest,rearWall,depth,yDeck,'一楼后窗')
  solid(rearEast,half,rearWall,depth,top,'二楼后窗',yDeck)
  slab(-half,half,inner.outer,depth)
  for(const sign of [-1,1]){
    solid(sign*inner.edge,sign*inner.back,inner.outer-.033,inner.outer+.083,top,'梯间后墙')
  }
  for(const u of [19.989,23.986])solid(u-.269,u+.269,cornerPost-.27,cornerPost+.27,top,'后排方柱',yDeck)
  solid(22.287,inner.edge,24.517,inner.outer,top,'梯间设备间',yDeck)
  slab(-half,half,0,inner.start)
  slab(-inner.edge,inner.edge,inner.start,inner.outer)
  slab(-start,start,edge,0)
  solid(-doorHalf,doorHalf,0,.29,top,'入口上槛',yDeck+3.36)
  solid(-doorHalf,doorHalf,0,.29,yDeck,'入口上槛',3.38)
  solid(-doorHalf,doorHalf,0,.369,9.4,'食堂步行入口',-1,.366)
  solid(-outer,outer,edge-.04,.028,8.552,'玻璃雨棚',8.253)
  solid(-start,start,edge-.075,edge+.056,yDeck+1.22,'二楼栏板',yDeck-.17)
  for(const sign of [-1,1]){
    const side=(l:number,r:number,a:number,b:number,h:number,tag:string,low=-1,limit=0)=>
      solid(l*sign,r*sign,a,b,h,tag,low,limit)
    side(doorHalf,half,0,.287,top,'怡膳堂正墙')
    side(inner.back,half,.247,depth,top,'怡膳堂侧墙')
    // The lower flight is next to the front wall. Walk away from the
    // central lobby, turn at the outer landing, return above the sign.
    side(start-.098,end,mid-.091,mid+.074,yDeck+.949,'楼梯中墙')
    const {mid:landing,rise}=yHeights(true)
    const step=(end-start)/stairCount
    for(let j=0;j<stairCount;j++){
      const l=start+j*step,h=yDeck-(j+1)*rise
      side(l,l+step,edge-.142,edge+.036,yDeck+1.219,'外廊栏板',h-.327)
      side(l,l+step,edge,mid,h-.203,'回折梯底',h-.322)
    }
    side(end,outer,edge-.142,edge+.036,yDeck+1.219,'平台栏板',landing-.286)
    side(end,outer,edge,mid,landing-.185,'平台底',landing-.279)
    side(end-.096,outer,mid-.091,mid+.074,landing-.29,'梯下矮栏')
    side(outer-.096,outer+.13,edge,.036,yDeck+.88,'外梯端墙',landing-.291)
    side(outer-.096,outer+.13,mid,.036,landing-.29,'梯下侧墙')
    side(start,outer,edge-.131,edge+.021,landing-.32,'梯下步行区',-1,.366)
    side(outer-.096,outer+.13,edge,mid,landing-.32,'梯下步行区',-1,.366)
    side(start,outer,back,.008,yDeck+.82,'外梯靠墙扶手')
    side(5.373,start,edge,edge+.3,yDeck,'花格砖')
    side(5.373,5.678,edge,-2.759,yDeck,'花格砖')
    side(start-.19,start,edge,mid,yDeck,'踏步下方')
    side(start,start+.35,mid,back,yDeck,'台阶口',-1,.366)
    side(inner.edge-.204,inner.edge+.01,inner.start,inner.outer,top,'侧梯间')
    side(inner.mid-.069,inner.mid+.069,inner.start,inner.end,yDeck+1.072,'侧梯中栏')
    side(inner.mid,inner.back,inner.start-.117,inner.start,yDeck,'侧梯挡板')
    side(inner.edge,inner.mid,inner.start-.108,inner.start,yDeck+1.024,'楼梯护栏',yDeck-.26)
    side(5.45,6.11,-3.13,-2.624,yDeck+1.113,'雨棚立柱')
    const tree=yTrees[sign<0?0:1]
    w.post(tree.x,tree.z,tree.r,6.864,'食堂前香樟')
  }
  for(const [i,r] of counters.entries()){
    const low=i?yDeck:-.157,left=i?-inner.edge:rearWest,right=i?rearEast:inner.edge
    solid(left,right,r.d+.138,inner.outer,i?top:yDeck,'后厨墙面',low)
    solid(r.left,r.right,r.d-.989,r.d+.254,low+1.292,'取餐台',low)
    solid(left,r.left,24.518,25.14,i?top:yDeck,'回收区后墙',low)
    solid(r.right,right,24.518,25.14,i?top:yDeck,'回收区后墙',low)
  }
  for(const u of queueBays)for(const side of [-1,1]){
    const x=u+side*1.118
    solid(x-.063,x+.063,22.26,23.964,yDeck+1.027,'排队带',yDeck)
  }
  for(const u of yColumn)solid(u-.311,u+.311,22.779,23.404,top,'混凝土柱')
  for(const u of lightFrames)for(const d of lightRows)solid(u-.237,u+.237,d-.239,d+.239,yDeck,'矩形灯架')
  for(const t of seats){
    const [w,l]=mealSize(t),y=t.upper?yDeck:0
    solid(t.u-w,t.u+w,t.d-l,t.d+l,y+.964,'餐桌',y-.03)
  }
  solid(-27.713,-15.846,0,4.83,yDeck,'备餐间')
  solid(-15.9,-15.599,6.97,16.27,yDeck,'包间隔断')
  solid(-27.749,-18.768,16.13,16.491,yDeck,'校园主题墙')
  solid(23.24,inner.back,16.258,20.36,yDeck,'洗手间')
  // Rows of transparent doors in the two wings lead to staff areas.
  solid(rearWest,-14.92,22.926,26.126,yDeck,'备餐墙')
}
