import {sin,cos,abs,min,clamp,hypot,type Point,type V2,type V3} from '../../math'
import {padY} from '../grades'
import type {Campus} from '../campus'

// OSM 28728155, 529020724 and the diagonal fly tower on the orthophoto.
// u runs to audience right. d points from the rosette towards the stage.
export const TANG=28728155,TX=316.25,TZ=-300.69,axis=.717
export const baseY=padY(339,-329)
const c=cos(axis),s=sin(axis)
export const hallPt=(u:number,d:number):Point=>[TX+c*u+s*d,TZ+s*u-c*d]
export const hallPos=(u:number,d:number)=>{const [x,z]=hallPt(u,d);return {x,z}}
export const hallLocal=({x,z}:V2)=>({u:(x-TX)*c+(z-TZ)*s,d:(x-TX)*s-(z-TZ)*c})
export const arc=(a:number,r:number):Point=>[r*sin(a),r*cos(a)]
export const hallPoly=(p:Point[])=>p.map(([u,d])=>hallPt(u,d))
export const foyerY=.923,frontY=.42,stageY=1.5
export const balconyDoor=30.85,stageEdge=54.21,screenD=65.82
export const entry=23.02,porch=20.637,doorWidth=3.829,stepStart=17.7,stepRun=.412
export const stairBase=.032,stepRise=(foyerY-stairBase)/5
export const bowlStart=31.02,roomDepth=67.46
export const pitPitch=.971,pitStep=.118
export const rearY=frontY+18*pitStep
export const rearLevel=8.34,tierFront=42.23,tierPitch=1.035,tierStep=.224,tierY=rearLevel-8*tierStep
export const sideStairs=7.85,stageRun=.319
export const houseVisit={...hallPos(-3.116,-7.691),yaw:axis+.089}
export const spotlight={...hallPos(0,55.762),y:baseY+stageY,yaw:axis+Math.PI}
export const apron=(u:number)=>stageEdge+.01442*u*u
export const rankWidth=(d:number)=>14.73-clamp((d-31.2)/24)*3.938
export const entryPath:Point[]=[hallPt(0,-2.39),hallPt(0,5.63),hallPt(0,17.08)]
export const skyDeck:Point[]=[[-15.69,30.22],[15.69,30.22],[11.89,56.52],[-11.89,56.52]]
export const flyTower:Point[]=[[-11.89,56.52],[11.89,56.52],[11.89,70.36],[-11.89,70.36]]
export const eastWing:Point[]=[[18.29,28.4],[23.19,25.14],[32.15,36.35],[19.172,48.64],[13.13,45.1],[11.506,55.39],[21.89,63.97],[49.58,36.53],[37.34,24.31],[29.71,12.579],[19.61,10.36]]
export const westWing:Point[]=[[-19.74,10.925],[-47.07,38.964],[-18.83,71.18],[-11.878,70.36],[-11.878,56.32],[-18.08,51.44],[-29.97,38.28],[-18.21,26.92]]
export const between:Point[]=[[-19.14,26.21],[-31.98,38.28],[-11.91,58.71],[-14.734,35.4],[-16.597,34.2],[-16.597,28.6]]
export const annex:Point[]=[[11.73,70.36],[22.73,68.84],[21.45,62.61],[11.73,53.84]]
export const drumX=356.04,drumZ=-285.85
export const drum=(theta:number,r:number):Point=>[drumX+sin(theta)*r,drumZ+cos(theta)*r]
export const drumbase=Array.from({length:40},(_,i)=>drum(i*Math.PI/20,15.608))
export const stairU=7.47,landing=13.19,stairD=24.72,landingD=26.93,upperEnd=32.656
export const lobbyHalf=15.991
export const rise1=(rearLevel-foyerY)/40
export const lobbyWall=Array.from({length:25},(_,i)=>arc((i-12)*.065,entry))
export const entryStairs=16
export const hallway=(z:number)=>clamp(Math.ceil((z-26.32)/.243),0,entryStairs)
export const secondStair=(d:number)=>clamp(Math.ceil((d-landingD)/(upperEnd-landingD)*20),0,20)
export const firstStair=(u:number)=>clamp(Math.ceil((u-stairU)/(landing-stairU)*20),0,20)
export const orchestraStep=(d:number)=>{
  const v=52.321-d
  return clamp(Math.ceil((v-clamp(v-8*pitPitch,0,1.317))/pitPitch-1e-7),0,18)
}
export const galleryStep=(d:number)=>clamp(Math.floor((tierFront-d)/tierPitch),0,8)
export const galleryFloor=(d:number)=>tierY+galleryStep(d)*tierStep
export const pitFloor=(d:number)=>frontY+orchestraStep(d)*pitStep
export type SeatGroup={d:number,u:number,y:number,n:number,desk:boolean,upper:boolean,span:number}
export const seats:SeatGroup[]=[]
function rank(d:number,n:number,b:number,desk:boolean,upper:boolean){
  const y=upper?galleryFloor(d):pitFloor(d),pitch=desk?.693:.553
  seats.push({d,u:0,y,n,desk,upper,span:pitch*n})
  for(const side of [-1,1])seats.push({d,u:side*(6.941+b*.2765),y,n:b,desk:false,upper,span:b*.553})
}
for(let i=0;i<18;i++){
  const d=52.321-(i+.5)*pitPitch-(i>=8?1.317:0)
  rank(d,i<3?12:i<6?16:18,min(12,7+Math.floor(i*.347)),i<3,false)
}
for(let i=0;i<8;i++)rank(tierFront-(i+.51)*tierPitch,18,10+Math.floor(i/3),false,true)
export const seatCount=seats.reduce((a,r)=>a+r.n,0)

export function theatreArea(x:number,z:number){
  return x>294&&x<386&&z< -254&&z> -367
}
export function theatreClear(x:number,z:number){
  if(!theatreArea(x,z))return false
  const {u,d}=hallLocal({x,z})
  return abs(u)<18.3&&d> -9&&d<71
}
export function insideTheatre(p:V3,extra=0){
  if(!theatreArea(p.x,p.z)||p.y>baseY+15.85+extra)return false
  const {u,d}=hallLocal(p)
  if(d<bowlStart)return hypot(d,u)>entry-.04-extra&&abs(u)<lobbyHalf+extra&&d>16-extra
  return d<roomDepth+extra&&abs(u)<(d<35.21?lobbyHalf:rankWidth(d))+extra
}
export const inHouse=(p:V3)=>insideTheatre(p)&&hallLocal(p).d>bowlStart+.23
export const onBalcony=(p:V3)=>inHouse(p)&&hallLocal(p).d<tierFront&&p.y>baseY+tierY-.19
export const onStage=(p:V3)=>inHouse(p)&&hallLocal(p).d>=apron(hallLocal(p).u)-.1&&p.y>baseY+stageY-.24
export function theatreFloor(x:number,z:number,from:number){
  if(!theatreArea(x,z))return 0
  const l=hallLocal({x,z}),u=abs(l.u),d=l.d
  const pad=padY(x,z),height=from+pad-baseY
  if(u>lobbyHalf+.1||d<12||d>roomDepth+.12)return 0
  const fixed=(y:number)=>y+baseY-pad
  if(d<=bowlStart&&d<24.72){
    const r=hypot(u,d)
    if(r<stepStart||d<u*1.013)return 0
    return fixed(stairBase+stepRise*clamp(Math.ceil((r-stepStart)/stepRun),0,5))
  }
  if(u>=landing-.001&&d>=stairD&&d<=34.38)
    return fixed(foyerY+rise1*(20+secondStair(d)))
  if(d<bowlStart){
    if(u>stairU&&d>=stairD&&d<=landingD)return fixed(foyerY+rise1*firstStair(u))
    if(u>7.36&&d>landingD)return fixed(foyerY)
    return fixed(foyerY+(rearY-foyerY)*hallway(d)/entryStairs)
  }
  if(u>rankWidth(d)+.35)return 0
  if(d<tierFront+.06&&height>tierY-.39)return fixed(galleryFloor(d))
  if(d>=apron(u))return fixed(stageY)
  if(abs(u-sideStairs)<1.089&&d>=apron(sideStairs)-6*stageRun){
    return fixed(stageY-.18*clamp(Math.ceil((apron(sideStairs)-d)/stageRun),0,6))
  }
  return fixed(pitFloor(d))
}

export const doorU=5.977,doorHalf=1.181
export const stepsAcross=[0,1,2,3,4].map(i=>({r:stepStart+i*stepRun,y:stairBase+stepRise*(i+1)}))
export const panelSplit=.065
export const westJoin:Point[]=[[-20.62,11.78],[-16.41,15.94],[-16,31.68],[-22.26,31.68]]
export const eastJoin:Point[]=[[20.62,11.78],[16.41,15.94],[16,31.68],[23.317,31.68]]
export const wingBlocks=[{ring:westWing,h:12.81},{ring:between,h:10.512},{ring:eastWing,h:13.53},
  {ring:annex,h:13.53},{ring:westJoin,h:10.647},{ring:eastJoin,h:10.647}]
export const rails=[-1,1].flatMap(side=>[
  {l:side*7.47,r:side*13.21,a:24.57,b:24.72,from:foyerY+1.04,to:foyerY+1.04+rise1*20},
  {l:side*7.47,r:side*13.1,a:26.93,b:27.04,from:foyerY+1.04,to:foyerY+1.04+rise1*20},
  {l:side*13.081,r:side*13.212,a:27,b:32.642,from:foyerY+1.04+rise1*20,to:rearLevel+1.04}
])
export const stairHeight=(i:number)=>foyerY+rise1*i
export function theatreSolids(w:Campus){
  function fill(p:Point[],h:number,tag:string,base=-2,limit=0){
    w.solid(hallPoly(p),h,tag,base,limit,baseY)
  }
  function box(u0:number,u1:number,d0:number,d1:number,h:number,tag:string,base=-2,limit=0){
    fill([[u0,d0],[u1,d0],[u1,d1],[u0,d1]],h,tag,base,limit)
  }
  for(const wing of wingBlocks)fill(wing.ring,wing.h,'永谦活动中心')
  w.solid(drumbase,15.206,'永谦多功能厅',-1,0,baseY)
  w.solid(Array.from({length:44},(_,i)=>drum(Math.PI*i/22,20.29)),5.56,'多功能厅露台',4.788,0,baseY)
  fill(flyTower,23.84,'舞台吊杆层',15.8)
  fill(skyDeck,18.647,'永谦剧场屋面',15.8)
  box(-11.95,11.95,66.506,70.36,16.26,'后台')
  for(let i=-12;i<12;i++){
    const a=i*panelSplit,b=a+panelSplit
    fill([arc(a,porch),arc(a,entry+.409),arc(b,entry+.409),arc(b,porch)],5.387,'永谦外廊',4.91)
    const pane=[arc(a,entry),arc(a,entry+.184),arc(b,entry+.184),arc(b,entry)]
    if(i< -2||i>=2)fill(pane,10.937,'永谦大厅外窗')
    else fill(pane,10.937,'永谦正门',4.167)
  }
  fill([[-16.62,16.123],...lobbyWall,[16.62,16.123],[16.62,31.125],[-16.62,31.125]],11.52,'永谦大厅顶',10.52)
  box(-3.21,3.21,22.24,23.9,5.13,'剧场步行入口',-1,.366)
  for(const sign of [-1,1]){
    const rim=(l:number,r:number,a:number,b:number,h:number,tag:string,base=-1)=>box(sign*l,sign*r,a,b,h,tag,base)
    for(const i of [3,6,9]){
      const [u,d]=arc(i*panelSplit*sign,entry-.282)
      box(u-.232,u+.232,d-.232,d+.232,5.066,'大厅立柱')
    }
    rim(lobbyHalf,16.77,16.23,34.69,12.02,'永谦大厅')
    fill([[sign*rankWidth(34.6),34.6],[sign*rankWidth(55.21),55.21],[sign*15.21,55.21],[sign*16.78,34.58]],16.27,'吸音墙')
    rim(10.72,11.93,55,67.1,16.734,'剧场侧幕')
    rim(8.986,10.74,55.337,56.345,12.418,'舞台边框')
    rim(11.96,13.19,30.874,34.66,5.82,'观众厅侧墙')
    rim(14.345,lobbyHalf,34.432,34.737,12.637,'楼座端墙')
    rim(13.07,13.19,30.74,32.677,10.12,'楼座栏板',5.72)
    rim(7.331,13.19,26.94,31.06,4.941,'票厅侧墙')
    rim(7.261,7.395,26.931,31.06,6.738,'大厅楼梯栏杆')
    rim(doorU+doorHalf,13.21,30.84,31.111,6.711,'剧场后墙')
    rim(doorU+doorHalf,13.21,30.84,31.111,14.39,'楼座后墙',5.61)
    rim(doorU-doorHalf,doorU+doorHalf,30.84,31.111,14.37,'楼座观察窗',rearY+2.59)
  }
  box(doorHalf-doorU,doorU-doorHalf,30.84,31.12,14.37,'音控室')
  box(-14.874,14.874,31,42.245,tierY,'楼座前缘',tierY-.397)
  box(-13.43,13.43,42.07,42.27,tierY+.972,'楼座栏板',tierY-.42)
  box(-13,13,65.596,66.73,12.33,'舞台屏幕')
  for(let i=-8;i<8;i++){
    const a=6.77*i/8,b=6.77*(i+1)/8
    fill([[a,apron(a)],[b,apron(b)],[b,apron(b)+.14],[a,apron(a)+.14]],stageY,'台唇')
  }
  for(const g of seats){
    const t=g.upper?g.y-.32:-1
    box(g.u-g.span/2,g.u+g.span/2,g.d-.283,g.d+.281,g.y+1.041,'剧场座椅',t)
    if(g.desk)box(-4.316,4.316,g.d+.291,g.d+.69,g.y+.777,'剧场长桌')
  }
  for(const r of rails)box(r.l,r.r,r.a,r.b,r.to,'永谦楼梯扶手')
}

// The two stalls doors are offset from the plaza doors. Test the whole
// opening projected onto the inner wall, including the curved glass rebate.
export function theatreDoorVisible(p:V3){
  const {u,d}=hallLocal(p)
  if(d<31.41)return true
  if(d<tierFront&&p.y-baseY>tierY-.412)return false
  const k=clamp((d-30.989)/(d-entry-.126))
  const centre=abs(u)*(1-k),span=3.317*k+.213
  const lo=(p.y-baseY)*(1-k)+foyerY*k,hi=lo+3.286*k
  return centre+span>doorU-doorHalf&&centre-span<doorU+doorHalf&&hi>rearY-.073&&lo<5.284
}
